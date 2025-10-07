import { type Game, type Player, type Message, type Feedback, type BetaTester, games, feedback as feedbackTable, betaTesters as betaTestersTable } from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./index";
import { eq } from "drizzle-orm";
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
      maxPlayers: newGame.maxPlayers,
      players: newGame.players as any,
      messages: newGame.messages as any,
      votes: newGame.votes as any,
      meetIRLSelections: newGame.meetIRLSelections as any,
      aiPlayerIds: newGame.aiPlayerIds as any,
      currentTurnIndex: newGame.currentTurnIndex,
      startTime: newGame.startTime ? new Date(newGame.startTime) : null,
      behaviorAnalytics: newGame.behaviorAnalytics as any,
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
        maxPlayers: updated.maxPlayers,
        players: updated.players as any,
        messages: updated.messages as any,
        votes: updated.votes as any,
        meetIRLSelections: updated.meetIRLSelections as any,
        aiPlayerIds: updated.aiPlayerIds as any,
        currentTurnIndex: updated.currentTurnIndex,
        startTime: updated.startTime ? new Date(updated.startTime) : null,
        behaviorAnalytics: updated.behaviorAnalytics as any,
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
    const game = await this.getGame(gameId);
    if (!game) return undefined;
    
    const updated = { ...game, players: [...game.players, player] };
    return this.updateGame(gameId, updated);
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

  private dbGameToGame(dbGame: any): Game {
    return {
      id: dbGame.id,
      topic: dbGame.topic,
      roundNumber: dbGame.roundNumber,
      phase: dbGame.phase,
      pot: dbGame.pot,
      buyIn: dbGame.buyIn,
      gameMode: dbGame.gameMode,
      maxPlayers: dbGame.maxPlayers,
      players: dbGame.players as Player[],
      messages: dbGame.messages as Message[],
      votes: dbGame.votes as Record<string, string[]>,
      meetIRLSelections: dbGame.meetIRLSelections as Record<string, string[]>,
      aiPlayerIds: dbGame.aiPlayerIds as string[],
      currentTurnIndex: dbGame.currentTurnIndex,
      startTime: dbGame.startTime ? dbGame.startTime.toISOString() : undefined,
      behaviorAnalytics: dbGame.behaviorAnalytics,
      createdAt: dbGame.createdAt ? dbGame.createdAt.toISOString() : undefined,
      updatedAt: dbGame.updatedAt ? dbGame.updatedAt.toISOString() : undefined,
    };
  }
}
