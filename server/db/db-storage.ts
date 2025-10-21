import { type Game, type Player, type Message, type Feedback, type BetaTester, type Match, type AILearning, type PlayerAccount, type Waitlist, type CampaignState, games, feedback as feedbackTable, betaTesters as betaTestersTable, matches as matchesTable, aiLearning as aiLearningTable, playerAccounts as playerAccountsTable, waitlist as waitlistTable, campaignState as campaignStateTable } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./index";
import { eq, isNull, sql } from "drizzle-orm";
import type { IStorage } from "../storage";

export class DbStorage implements IStorage {
  async getGame(id: string): Promise<Game | undefined> {
    const result = await db.select().from(games).where(eq(games.id, id)).limit(1);
    if (result.length === 0) return undefined;
    return this.dbGameToGame(result[0]);
  }

  async getAllGames(): Promise<Game[]> {
    const result = await db.select().from(games);
    return result.map(g => this.dbGameToGame(g));
  }

  async createGame(game: Omit<Game, "id">): Promise<Game> {
    const id = randomUUID();
    const newGame: Game = { ...game, id };
    
    await db.insert(games).values({
      id: newGame.id,
      topic: newGame.topic,
      roundNumber: newGame.roundNumber,
      phase: newGame.phase,
      pot: newGame.pot,
      buyIn: newGame.buyIn,
      gameMode: newGame.gameMode,
      gameType: newGame.gameType,
      maxPlayers: newGame.maxPlayers,
      players: newGame.players as any,
      messages: newGame.messages as any,
      votes: newGame.votes as any,
      meetIRLSelections: newGame.meetIRLSelections as any,
      aiPlayerIds: newGame.aiPlayerIds as any,
      currentTurnIndex: newGame.currentTurnIndex,
      startTime: newGame.startTime ? new Date(newGame.startTime) : null,
      behaviorAnalytics: newGame.behaviorAnalytics as any,
      matchContext: newGame.matchContext as any,
    });
    
    return newGame;
  }

  async updateGame(id: string, updates: Partial<Game>): Promise<Game | undefined> {
    const existing = await this.getGame(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    
    await db.update(games)
      .set({
        topic: updated.topic,
        roundNumber: updated.roundNumber,
        phase: updated.phase,
        pot: updated.pot,
        buyIn: updated.buyIn,
        gameMode: updated.gameMode,
        gameType: updated.gameType,
        maxPlayers: updated.maxPlayers,
        players: updated.players as any,
        messages: updated.messages as any,
        votes: updated.votes as any,
        meetIRLSelections: updated.meetIRLSelections as any,
        aiPlayerIds: updated.aiPlayerIds as any,
        regularAICount: updated.regularAICount,
        playerStats: updated.playerStats as any,
        currentTurnIndex: updated.currentTurnIndex,
        startTime: updated.startTime ? new Date(updated.startTime) : null,
        votingDeadline: updated.votingDeadline ? new Date(updated.votingDeadline) : null,
        behaviorAnalytics: updated.behaviorAnalytics as any,
        matchContext: updated.matchContext as any,
        updatedAt: new Date(),
      })
      .where(eq(games.id, id));
    
    return updated;
  }

  async deleteGame(id: string): Promise<boolean> {
    const result = await db.delete(games).where(eq(games.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }

  async addPlayerToGame(gameId: string, player: Player): Promise<Game | undefined> {
    // Atomic player addition with retry logic for serialization conflicts
    const maxRetries = 3;
    let attempt = 0;
    
    while (attempt < maxRetries) {
      try {
        // Use a transaction with SERIALIZABLE isolation for safety
        return await db.transaction(async (tx) => {
          // First get the game to check maxPlayers
          const gameResult = await tx.select().from(games).where(eq(games.id, gameId)).limit(1);
          if (gameResult.length === 0) return undefined;
          
          const game = this.dbGameToGame(gameResult[0]);
          const maxPlayers = game.maxPlayers;
          
          // Atomically append player using JSONB concatenation with capacity guard
          const playerJson = JSON.stringify(player);
          const result = await tx
            .update(games)
            .set({
              players: sql`coalesce(players, '[]'::jsonb) || ${playerJson}::jsonb`,
              updatedAt: new Date(),
            })
            .where(sql`${games.id} = ${gameId} AND jsonb_array_length(coalesce(players, '[]'::jsonb)) < ${maxPlayers}`)
            .returning();
          
          // If no rows returned, the game was full or doesn't exist
          if (result.length === 0) return undefined;
          return this.dbGameToGame(result[0]);
        }, { isolationLevel: 'serializable' });
      } catch (error: any) {
        // Retry on serialization failures (PostgreSQL error code 40001)
        if (error.code === '40001' || error.message?.includes('could not serialize')) {
          attempt++;
          if (attempt >= maxRetries) {
            console.error(`Failed to add player after ${maxRetries} attempts:`, error);
            return undefined;
          }
          // Exponential backoff
          await new Promise(resolve => setTimeout(resolve, 10 * Math.pow(2, attempt)));
          continue;
        }
        // Non-serialization error, throw it
        throw error;
      }
    }
    
    return undefined;
  }

  async removePlayerFromGame(gameId: string, playerId: string): Promise<Game | undefined> {
    const game = await this.getGame(gameId);
    if (!game) return undefined;
    
    const updated = { ...game, players: game.players.filter(p => p.id !== playerId) };
    return this.updateGame(gameId, updated);
  }

  async addMessageToGame(gameId: string, message: Message): Promise<Game | undefined> {
    const game = await this.getGame(gameId);
    if (!game) return undefined;
    
    const updated = { ...game, messages: [...game.messages, message] };
    return this.updateGame(gameId, updated);
  }

  async addVoteToGame(gameId: string, voterId: string, votedForIds: string[]): Promise<Game | undefined> {
    const game = await this.getGame(gameId);
    if (!game) return undefined;
    
    const updated = { ...game, votes: { ...game.votes, [voterId]: votedForIds } };
    return this.updateGame(gameId, updated);
  }

  async addMeetIRLSelections(gameId: string, voterId: string, selectedPlayerIds: string[]): Promise<Game | undefined> {
    const game = await this.getGame(gameId);
    if (!game) return undefined;
    
    const updated = { ...game, meetIRLSelections: { ...game.meetIRLSelections, [voterId]: selectedPlayerIds } };
    return this.updateGame(gameId, updated);
  }

  async createFeedback(feedbackData: Omit<Feedback, "id" | "timestamp">): Promise<Feedback> {
    const id = randomUUID();
    const timestamp = new Date().toISOString();
    const newFeedback: Feedback = { ...feedbackData, id, timestamp };
    
    await db.insert(feedbackTable).values({
      id: newFeedback.id,
      gameId: newFeedback.gameId,
      playerName: newFeedback.playerName || null,
      content: newFeedback.content,
      rating: newFeedback.rating || null,
      timestamp: new Date(newFeedback.timestamp),
    });
    
    return newFeedback;
  }

  async getAllFeedback(): Promise<Feedback[]> {
    const result = await db.select().from(feedbackTable);
    return result.map(f => ({
      id: f.id,
      gameId: f.gameId,
      playerName: f.playerName || undefined,
      content: f.content,
      rating: f.rating || undefined,
      timestamp: f.timestamp.toISOString(),
    })).sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  async createBetaTester(betaTesterData: Omit<BetaTester, "id" | "createdAt">): Promise<BetaTester> {
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    const newBetaTester: BetaTester = { ...betaTesterData, id, createdAt };
    
    await db.insert(betaTestersTable).values({
      id: newBetaTester.id,
      email: newBetaTester.email,
      name: newBetaTester.name || null,
      createdAt: new Date(newBetaTester.createdAt),
    });
    
    return newBetaTester;
  }

  async getAllBetaTesters(): Promise<BetaTester[]> {
    const result = await db.select().from(betaTestersTable);
    return result.map(bt => ({
      id: bt.id,
      email: bt.email,
      name: bt.name || undefined,
      createdAt: bt.createdAt.toISOString(),
    })).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createMatch(matchData: Omit<Match, "id" | "createdAt" | "updatedAt">): Promise<Match> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const newMatch: Match = { ...matchData, id, createdAt: now, updatedAt: now };
    
    await db.insert(matchesTable).values({
      id: newMatch.id,
      player1Id: newMatch.player1Id,
      player2Id: newMatch.player2Id,
      player1Name: newMatch.player1Name,
      player2Name: newMatch.player2Name,
      player1Email: newMatch.player1Email || null,
      player2Email: newMatch.player2Email || null,
      firstGameId: newMatch.firstGameId,
      secondGameId: newMatch.secondGameId || null,
      matchStatus: newMatch.matchStatus,
      consentPlayer1: newMatch.consentPlayer1 || null,
      consentPlayer2: newMatch.consentPlayer2 || null,
      createdAt: new Date(newMatch.createdAt),
      updatedAt: new Date(newMatch.updatedAt),
    });
    
    return newMatch;
  }

  async getMatch(id: string): Promise<Match | undefined> {
    const result = await db.select().from(matchesTable).where(eq(matchesTable.id, id)).limit(1);
    if (result.length === 0) return undefined;
    return this.dbMatchToMatch(result[0]);
  }

  async getMatchByPlayers(player1Id: string, player2Id: string): Promise<Match | undefined> {
    const result = await db.select().from(matchesTable);
    const match = result.find(m => 
      (m.player1Id === player1Id && m.player2Id === player2Id) ||
      (m.player1Id === player2Id && m.player2Id === player1Id)
    );
    return match ? this.dbMatchToMatch(match) : undefined;
  }

  async updateMatch(id: string, updates: Partial<Match>): Promise<Match | undefined> {
    const existing = await this.getMatch(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    
    await db.update(matchesTable)
      .set({
        player1Id: updated.player1Id,
        player2Id: updated.player2Id,
        player1Name: updated.player1Name,
        player2Name: updated.player2Name,
        player1Email: updated.player1Email || null,
        player2Email: updated.player2Email || null,
        firstGameId: updated.firstGameId,
        secondGameId: updated.secondGameId || null,
        matchStatus: updated.matchStatus,
        consentPlayer1: updated.consentPlayer1 || null,
        consentPlayer2: updated.consentPlayer2 || null,
        updatedAt: new Date(updated.updatedAt),
      })
      .where(eq(matchesTable.id, id));
    
    return updated;
  }

  async getMatchesForPlayer(playerId: string): Promise<Match[]> {
    const result = await db.select().from(matchesTable);
    return result
      .filter(m => m.player1Id === playerId || m.player2Id === playerId)
      .map(m => this.dbMatchToMatch(m));
  }

  private dbGameToGame(dbGame: any): Game {
    return {
      id: dbGame.id,
      topic: dbGame.topic,
      roundNumber: dbGame.roundNumber,
      phase: dbGame.phase,
      pot: dbGame.pot,
      buyIn: dbGame.buyIn,
      gameMode: dbGame.gameMode,
      gameType: dbGame.gameType || "full",
      maxPlayers: dbGame.maxPlayers,
      players: dbGame.players as Player[],
      messages: dbGame.messages as Message[],
      votes: dbGame.votes as Record<string, string[]>,
      meetIRLSelections: dbGame.meetIRLSelections as Record<string, string[]>,
      aiPlayerIds: dbGame.aiPlayerIds as string[],
      regularAICount: dbGame.regularAICount || 2,
      playerStats: dbGame.playerStats || {},
      currentTurnIndex: dbGame.currentTurnIndex,
      startTime: dbGame.startTime ? dbGame.startTime.toISOString() : undefined,
      votingDeadline: dbGame.votingDeadline ? dbGame.votingDeadline.toISOString() : undefined,
      behaviorAnalytics: dbGame.behaviorAnalytics,
      matchContext: dbGame.matchContext,
      createdAt: dbGame.createdAt ? dbGame.createdAt.toISOString() : undefined,
      updatedAt: dbGame.updatedAt ? dbGame.updatedAt.toISOString() : undefined,
    };
  }

  private dbMatchToMatch(dbMatch: any): Match {
    return {
      id: dbMatch.id,
      player1Id: dbMatch.player1Id,
      player2Id: dbMatch.player2Id,
      player1SecondRoundId: dbMatch.player1SecondRoundId || undefined,
      player2SecondRoundId: dbMatch.player2SecondRoundId || undefined,
      player1Name: dbMatch.player1Name,
      player2Name: dbMatch.player2Name,
      player1Email: dbMatch.player1Email || undefined,
      player2Email: dbMatch.player2Email || undefined,
      firstGameId: dbMatch.firstGameId,
      secondGameId: dbMatch.secondGameId || undefined,
      matchStatus: dbMatch.matchStatus,
      consentPlayer1: dbMatch.consentPlayer1 || undefined,
      consentPlayer2: dbMatch.consentPlayer2 || undefined,
      createdAt: dbMatch.createdAt.toISOString(),
      updatedAt: dbMatch.updatedAt.toISOString(),
    };
  }

  async getAILearning(topic?: string): Promise<AILearning | undefined> {
    if (topic) {
      const result = await db.select().from(aiLearningTable).where(eq(aiLearningTable.topic, topic)).limit(1);
      if (result.length === 0) return undefined;
      return this.dbAILearningToAILearning(result[0]);
    }
    // Return general learning (null topic) if no specific topic requested
    const result = await db.select().from(aiLearningTable).where(isNull(aiLearningTable.topic)).limit(1);
    if (result.length === 0) return undefined;
    return this.dbAILearningToAILearning(result[0]);
  }

  async createOrUpdateAILearning(data: Omit<AILearning, "id" | "createdAt" | "updatedAt">): Promise<AILearning> {
    const existing = await this.getAILearning(data.topic || undefined);
    
    if (existing) {
      const updated: AILearning = {
        ...existing,
        ...data,
        updatedAt: new Date().toISOString(),
      };
      
      await db.update(aiLearningTable)
        .set({
          successfulPatterns: updated.successfulPatterns as any,
          messageExamples: updated.messageExamples as any,
          styleCharacteristics: updated.styleCharacteristics as any,
          gamesAnalyzed: updated.gamesAnalyzed,
          updatedAt: new Date(updated.updatedAt),
        })
        .where(eq(aiLearningTable.id, existing.id));
      
      return updated;
    }
    
    const id = randomUUID();
    const now = new Date().toISOString();
    const newLearning: AILearning = {
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    };
    
    await db.insert(aiLearningTable).values({
      id: newLearning.id,
      topic: newLearning.topic || null,
      successfulPatterns: newLearning.successfulPatterns as any,
      messageExamples: newLearning.messageExamples as any,
      styleCharacteristics: newLearning.styleCharacteristics as any,
      gamesAnalyzed: newLearning.gamesAnalyzed,
      createdAt: new Date(newLearning.createdAt),
      updatedAt: new Date(newLearning.updatedAt),
    });
    
    return newLearning;
  }

  private dbAILearningToAILearning(dbLearning: any): AILearning {
    return {
      id: dbLearning.id,
      topic: dbLearning.topic || null,
      successfulPatterns: dbLearning.successfulPatterns,
      messageExamples: dbLearning.messageExamples,
      styleCharacteristics: dbLearning.styleCharacteristics,
      gamesAnalyzed: dbLearning.gamesAnalyzed,
      createdAt: dbLearning.createdAt.toISOString(),
      updatedAt: dbLearning.updatedAt.toISOString(),
    };
  }

  async getPlayerAccount(identifier: string): Promise<PlayerAccount | undefined> {
    const result = await db.select().from(playerAccountsTable).where(eq(playerAccountsTable.identifier, identifier)).limit(1);
    if (result.length === 0) return undefined;
    return this.dbPlayerAccountToPlayerAccount(result[0]);
  }

  async getAllPlayerAccounts(): Promise<PlayerAccount[]> {
    const result = await db.select().from(playerAccountsTable);
    return result.map(dbAccount => this.dbPlayerAccountToPlayerAccount(dbAccount));
  }

  async createPlayerAccount(accountData: Omit<PlayerAccount, "id" | "createdAt" | "updatedAt">): Promise<PlayerAccount> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const newAccount: PlayerAccount = {
      ...accountData,
      id,
      createdAt: now,
      updatedAt: now,
    };
    
    await db.insert(playerAccountsTable).values({
      id: newAccount.id,
      identifier: newAccount.identifier,
      totalPoints: newAccount.totalPoints,
      gamesPlayed: newAccount.gamesPlayed,
      gamesWon: newAccount.gamesWon,
      createdAt: new Date(newAccount.createdAt),
      updatedAt: new Date(newAccount.updatedAt),
    });
    
    return newAccount;
  }

  async updatePlayerAccount(identifier: string, updates: Partial<PlayerAccount>): Promise<PlayerAccount | undefined> {
    const existing = await this.getPlayerAccount(identifier);
    if (!existing) return undefined;
    
    const updated: PlayerAccount = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    await db.update(playerAccountsTable)
      .set({
        totalPoints: updated.totalPoints,
        gamesPlayed: updated.gamesPlayed,
        gamesWon: updated.gamesWon,
        updatedAt: new Date(updated.updatedAt),
      })
      .where(eq(playerAccountsTable.identifier, identifier));
    
    return updated;
  }

  async getOrCreatePlayerAccount(identifier: string): Promise<PlayerAccount> {
    const existing = await this.getPlayerAccount(identifier);
    if (existing) return existing;
    
    return this.createPlayerAccount({
      identifier,
      totalPoints: 0,
      gamesPlayed: 0,
      gamesWon: 0,
    });
  }

  private dbPlayerAccountToPlayerAccount(dbAccount: any): PlayerAccount {
    return {
      id: dbAccount.id,
      identifier: dbAccount.identifier,
      totalPoints: dbAccount.totalPoints,
      gamesPlayed: dbAccount.gamesPlayed,
      gamesWon: dbAccount.gamesWon,
      createdAt: dbAccount.createdAt.toISOString(),
      updatedAt: dbAccount.updatedAt.toISOString(),
    };
  }

  async addToWaitlist(email: string, name?: string): Promise<Waitlist> {
    const id = randomUUID();
    const now = new Date().toISOString();
    const waitlistEntry: Waitlist = {
      id,
      email,
      name,
      notified: false,
      createdAt: now,
      updatedAt: now,
    };
    
    await db.insert(waitlistTable).values({
      id: waitlistEntry.id,
      email: waitlistEntry.email,
      name: waitlistEntry.name,
      notified: waitlistEntry.notified,
      createdAt: new Date(waitlistEntry.createdAt),
      updatedAt: new Date(waitlistEntry.updatedAt),
    }).onConflictDoNothing();
    
    return waitlistEntry;
  }

  async getUnnotifiedWaitlist(): Promise<Waitlist[]> {
    const result = await db.select().from(waitlistTable).where(eq(waitlistTable.notified, false));
    return result.map(dbWaitlist => this.dbWaitlistToWaitlist(dbWaitlist));
  }

  async markWaitlistNotified(emails: string[]): Promise<void> {
    for (const email of emails) {
      await db.update(waitlistTable)
        .set({ 
          notified: true,
          updatedAt: new Date(),
        })
        .where(eq(waitlistTable.email, email));
    }
  }

  async clearWaitlist(): Promise<void> {
    await db.delete(waitlistTable);
  }

  private dbWaitlistToWaitlist(dbWaitlist: any): Waitlist {
    return {
      id: dbWaitlist.id,
      email: dbWaitlist.email,
      name: dbWaitlist.name,
      notified: dbWaitlist.notified,
      createdAt: dbWaitlist.createdAt.toISOString(),
      updatedAt: dbWaitlist.updatedAt.toISOString(),
    };
  }

  async getAllEmails(): Promise<string[]> {
    const emailSet = new Set<string>();
    
    // Collect from games (player emails in JSONB)
    const allGames = await db.select().from(games);
    allGames.forEach(game => {
      const players = game.players as any[];
      players.forEach((player: any) => {
        if (player.email) {
          emailSet.add(player.email.toLowerCase());
        }
      });
    });
    
    // Collect from beta testers
    const betaTesters = await db.select().from(betaTestersTable);
    betaTesters.forEach(tester => {
      emailSet.add(tester.email.toLowerCase());
    });
    
    // Collect from waitlist
    const waitlist = await db.select().from(waitlistTable);
    waitlist.forEach(entry => {
      emailSet.add(entry.email.toLowerCase());
    });
    
    return Array.from(emailSet);
  }

  async getCampaignState(): Promise<CampaignState | undefined> {
    const result = await db.select().from(campaignStateTable).limit(1);
    if (result.length === 0) return undefined;
    return this.dbCampaignStateToCampaignState(result[0]);
  }

  async updateCampaignState(updates: Partial<CampaignState>): Promise<CampaignState | undefined> {
    const existing = await this.getCampaignState();
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    
    await db.update(campaignStateTable)
      .set({
        currentTemplateKey: updated.currentTemplateKey,
        lastSentAt: updated.lastSentAt ? new Date(updated.lastSentAt) : null,
        lastTemplateChangeAt: new Date(updated.lastTemplateChangeAt),
        enabled: updated.enabled,
        updatedAt: new Date(),
      })
      .where(eq(campaignStateTable.id, existing.id));
    
    return updated;
  }

  async getOrCreateCampaignState(): Promise<CampaignState> {
    const existing = await this.getCampaignState();
    if (existing) return existing;
    
    // Create default campaign state
    const id = "default";
    const now = new Date();
    const nowISO = now.toISOString();
    
    await db.insert(campaignStateTable).values({
      id,
      currentTemplateKey: "template1",
      lastTemplateChangeAt: now,
      enabled: true,
      createdAt: now,
      updatedAt: now,
    }).onConflictDoNothing();
    
    return {
      id,
      currentTemplateKey: "template1",
      lastTemplateChangeAt: nowISO,
      enabled: true,
      createdAt: nowISO,
      updatedAt: nowISO,
    };
  }

  private dbCampaignStateToCampaignState(dbState: any): CampaignState {
    return {
      id: dbState.id,
      currentTemplateKey: dbState.currentTemplateKey,
      lastSentAt: dbState.lastSentAt?.toISOString(),
      lastTemplateChangeAt: dbState.lastTemplateChangeAt.toISOString(),
      enabled: dbState.enabled,
      createdAt: dbState.createdAt.toISOString(),
      updatedAt: dbState.updatedAt.toISOString(),
    };
  }
}
