import { type Game, type Player, type Message, type Feedback, type BetaTester } from "@shared/schema";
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
}

export class MemStorage implements IStorage {
  private games: Map<string, Game>;
  private feedback: Map<string, Feedback>;
  private betaTesters: Map<string, BetaTester>;

  constructor() {
    this.games = new Map();
    this.feedback = new Map();
    this.betaTesters = new Map();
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
}

import { DbStorage } from "./db/db-storage";

export const storage = new DbStorage();
