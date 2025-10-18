import { type Game, type Player, type Message, type Feedback, type BetaTester, type Match, type AILearning, type PlayerAccount, type Waitlist, type CampaignState } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getGame(id: string): Game | undefined | Promise<Game | undefined>;
  getAllGames(): Game[] | Promise<Game[]>;
  createGame(game: Omit<Game, "id">): Game | Promise<Game>;
  updateGame(id: string, game: Partial<Game>): Game | undefined | Promise<Game | undefined>;
  deleteGame(id: string): boolean | Promise<boolean>;
  addPlayerToGame(gameId: string, player: Player): Game | undefined | Promise<Game | undefined>;
  removePlayerFromGame(gameId: string, playerId: string): Game | undefined | Promise<Game | undefined>;
  addMessageToGame(gameId: string, message: Message): Game | undefined | Promise<Game | undefined>;
  addVoteToGame(gameId: string, voterId: string, votedForIds: string[]): Game | undefined | Promise<Game | undefined>;
  addMeetIRLSelections(gameId: string, voterId: string, selectedPlayerIds: string[]): Game | undefined | Promise<Game | undefined>;
  createFeedback(feedback: Omit<Feedback, "id" | "timestamp">): Feedback | Promise<Feedback>;
  getAllFeedback(): Feedback[] | Promise<Feedback[]>;
  createBetaTester(betaTester: Omit<BetaTester, "id" | "createdAt">): BetaTester | Promise<BetaTester>;
  getAllBetaTesters(): BetaTester[] | Promise<BetaTester[]>;
  createMatch(match: Omit<Match, "id" | "createdAt" | "updatedAt">): Match | Promise<Match>;
  getMatch(id: string): Match | undefined | Promise<Match | undefined>;
  getMatchByPlayers(player1Id: string, player2Id: string): Match | undefined | Promise<Match | undefined>;
  updateMatch(id: string, match: Partial<Match>): Match | undefined | Promise<Match | undefined>;
  getMatchesForPlayer(playerId: string): Match[] | Promise<Match[]>;
  getAILearning(topic?: string): AILearning | undefined | Promise<AILearning | undefined>;
  createOrUpdateAILearning(data: Omit<AILearning, "id" | "createdAt" | "updatedAt">): AILearning | Promise<AILearning>;
  getPlayerAccount(identifier: string): PlayerAccount | undefined | Promise<PlayerAccount | undefined>;
  getAllPlayerAccounts(): PlayerAccount[] | Promise<PlayerAccount[]>;
  createPlayerAccount(account: Omit<PlayerAccount, "id" | "createdAt" | "updatedAt">): PlayerAccount | Promise<PlayerAccount>;
  updatePlayerAccount(identifier: string, updates: Partial<PlayerAccount>): PlayerAccount | undefined | Promise<PlayerAccount | undefined>;
  getOrCreatePlayerAccount(identifier: string): PlayerAccount | Promise<PlayerAccount>;
  addToWaitlist(email: string, name?: string): Waitlist | Promise<Waitlist>;
  getUnnotifiedWaitlist(): Waitlist[] | Promise<Waitlist[]>;
  markWaitlistNotified(emails: string[]): void | Promise<void>;
  clearWaitlist(): void | Promise<void>;
  getAllEmails(): string[] | Promise<string[]>;
  getCampaignState(): CampaignState | undefined | Promise<CampaignState | undefined>;
  updateCampaignState(updates: Partial<CampaignState>): CampaignState | undefined | Promise<CampaignState | undefined>;
  getOrCreateCampaignState(): CampaignState | Promise<CampaignState>;
}

export class MemStorage implements IStorage {
  private games: Map<string, Game>;
  private feedback: Map<string, Feedback>;
  private betaTesters: Map<string, BetaTester>;
  private matches: Map<string, Match>;
  private aiLearning: Map<string, AILearning>;
  private playerAccounts: Map<string, PlayerAccount>;
  private waitlist: Map<string, Waitlist>;

  constructor() {
    this.games = new Map();
    this.feedback = new Map();
    this.betaTesters = new Map();
    this.matches = new Map();
    this.aiLearning = new Map();
    this.playerAccounts = new Map();
    this.waitlist = new Map();
  }

  getGame(id: string): Game | undefined {
    return this.games.get(id);
  }

  getAllGames(): Game[] {
    return Array.from(this.games.values());
  }

  createGame(game: Omit<Game, "id">): Game {
    const id = randomUUID();
    const newGame: Game = { ...game, id };
    this.games.set(id, newGame);
    return newGame;
  }

  updateGame(id: string, updates: Partial<Game>): Game | undefined {
    const game = this.games.get(id);
    if (!game) return undefined;
    const updated = { ...game, ...updates };
    this.games.set(id, updated);
    return updated;
  }

  deleteGame(id: string): boolean {
    return this.games.delete(id);
  }

  addPlayerToGame(gameId: string, player: Player): Game | undefined {
    const game = this.games.get(gameId);
    if (!game) return undefined;
    const updated = { ...game, players: [...game.players, player] };
    this.games.set(gameId, updated);
    return updated;
  }

  removePlayerFromGame(gameId: string, playerId: string): Game | undefined {
    const game = this.games.get(gameId);
    if (!game) return undefined;
    const updated = { ...game, players: game.players.filter(p => p.id !== playerId) };
    this.games.set(gameId, updated);
    return updated;
  }

  addMessageToGame(gameId: string, message: Message): Game | undefined {
    const game = this.games.get(gameId);
    if (!game) return undefined;
    const updated = { ...game, messages: [...game.messages, message] };
    this.games.set(gameId, updated);
    return updated;
  }

  addVoteToGame(gameId: string, voterId: string, votedForIds: string[]): Game | undefined {
    const game = this.games.get(gameId);
    if (!game) return undefined;
    const updated = { ...game, votes: { ...game.votes, [voterId]: votedForIds } };
    this.games.set(gameId, updated);
    return updated;
  }

  addMeetIRLSelections(gameId: string, voterId: string, selectedPlayerIds: string[]): Game | undefined {
    const game = this.games.get(gameId);
    if (!game) return undefined;
    const updated = { ...game, meetIRLSelections: { ...game.meetIRLSelections, [voterId]: selectedPlayerIds } };
    this.games.set(gameId, updated);
    return updated;
  }

  createFeedback(feedbackData: Omit<Feedback, "id" | "timestamp">): Feedback {
    const id = randomUUID();
    const timestamp = new Date().toISOString();
    const newFeedback: Feedback = { ...feedbackData, id, timestamp };
    this.feedback.set(id, newFeedback);
    return newFeedback;
  }

  getAllFeedback(): Feedback[] {
    return Array.from(this.feedback.values()).sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  createBetaTester(betaTesterData: Omit<BetaTester, "id" | "createdAt">): BetaTester {
    const id = randomUUID();
    const createdAt = new Date().toISOString();
    const newBetaTester: BetaTester = { ...betaTesterData, id, createdAt };
    this.betaTesters.set(id, newBetaTester);
    return newBetaTester;
  }

  getAllBetaTesters(): BetaTester[] {
    return Array.from(this.betaTesters.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  createMatch(matchData: Omit<Match, "id" | "createdAt" | "updatedAt">): Match {
    const id = randomUUID();
    const now = new Date().toISOString();
    const newMatch: Match = { ...matchData, id, createdAt: now, updatedAt: now };
    this.matches.set(id, newMatch);
    return newMatch;
  }

  getMatch(id: string): Match | undefined {
    return this.matches.get(id);
  }

  getMatchByPlayers(player1Id: string, player2Id: string): Match | undefined {
    return Array.from(this.matches.values()).find(
      match => (match.player1Id === player1Id && match.player2Id === player2Id) ||
               (match.player1Id === player2Id && match.player2Id === player1Id)
    );
  }

  updateMatch(id: string, updates: Partial<Match>): Match | undefined {
    const match = this.matches.get(id);
    if (!match) return undefined;
    const updated = { ...match, ...updates, updatedAt: new Date().toISOString() };
    this.matches.set(id, updated);
    return updated;
  }

  getMatchesForPlayer(playerId: string): Match[] {
    return Array.from(this.matches.values()).filter(
      match => match.player1Id === playerId || match.player2Id === playerId
    );
  }

  getAILearning(topic?: string): AILearning | undefined {
    if (topic) {
      return Array.from(this.aiLearning.values()).find(
        learning => learning.topic === topic
      );
    }
    // Return general learning (null topic) if no specific topic requested
    return Array.from(this.aiLearning.values()).find(
      learning => learning.topic === null
    );
  }

  createOrUpdateAILearning(data: Omit<AILearning, "id" | "createdAt" | "updatedAt">): AILearning {
    const existing = this.getAILearning(data.topic || undefined);
    
    if (existing) {
      const updated: AILearning = {
        ...existing,
        ...data,
        updatedAt: new Date().toISOString(),
      };
      this.aiLearning.set(existing.id, updated);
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
    this.aiLearning.set(id, newLearning);
    return newLearning;
  }

  getPlayerAccount(identifier: string): PlayerAccount | undefined {
    return Array.from(this.playerAccounts.values()).find(
      account => account.identifier === identifier
    );
  }

  getAllPlayerAccounts(): PlayerAccount[] {
    return Array.from(this.playerAccounts.values());
  }

  createPlayerAccount(accountData: Omit<PlayerAccount, "id" | "createdAt" | "updatedAt">): PlayerAccount {
    const id = randomUUID();
    const now = new Date().toISOString();
    const newAccount: PlayerAccount = {
      ...accountData,
      id,
      createdAt: now,
      updatedAt: now,
    };
    this.playerAccounts.set(id, newAccount);
    return newAccount;
  }

  updatePlayerAccount(identifier: string, updates: Partial<PlayerAccount>): PlayerAccount | undefined {
    const account = this.getPlayerAccount(identifier);
    if (!account) return undefined;
    const updated: PlayerAccount = {
      ...account,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.playerAccounts.set(account.id, updated);
    return updated;
  }

  getOrCreatePlayerAccount(identifier: string): PlayerAccount {
    const existing = this.getPlayerAccount(identifier);
    if (existing) return existing;
    
    return this.createPlayerAccount({
      identifier,
      totalPoints: 0,
      gamesPlayed: 0,
      gamesWon: 0,
    });
  }

  addToWaitlist(email: string, name?: string): Waitlist {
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
    this.waitlist.set(email, waitlistEntry);
    return waitlistEntry;
  }

  getUnnotifiedWaitlist(): Waitlist[] {
    return Array.from(this.waitlist.values()).filter(entry => !entry.notified);
  }

  markWaitlistNotified(emails: string[]): void {
    emails.forEach(email => {
      const entry = this.waitlist.get(email);
      if (entry) {
        const updated = { ...entry, notified: true, updatedAt: new Date().toISOString() };
        this.waitlist.set(email, updated);
      }
    });
  }

  clearWaitlist(): void {
    this.waitlist.clear();
  }

  getAllEmails(): string[] {
    const emailSet = new Set<string>();
    
    // Collect from games (player emails)
    this.games.forEach(game => {
      game.players.forEach(player => {
        if (player.email) {
          emailSet.add(player.email.toLowerCase());
        }
      });
    });
    
    // Collect from beta testers
    this.betaTesters.forEach(tester => {
      emailSet.add(tester.email.toLowerCase());
    });
    
    // Collect from waitlist
    this.waitlist.forEach(entry => {
      emailSet.add(entry.email.toLowerCase());
    });
    
    return Array.from(emailSet);
  }

  getCampaignState(): CampaignState | undefined {
    return undefined;
  }

  updateCampaignState(updates: Partial<CampaignState>): CampaignState | undefined {
    return undefined;
  }

  getOrCreateCampaignState(): CampaignState {
    return {
      id: "default",
      currentTemplateKey: "template1",
      lastTemplateChangeAt: new Date().toISOString(),
      enabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
}

import { DbStorage } from "./db/db-storage";

export const storage = new DbStorage();
