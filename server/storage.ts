import { type Game, type Player, type Message, type Feedback } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getGame(id: string): Game | undefined;
  getAllGames(): Game[];
  createGame(game: Omit<Game, "id">): Game;
  updateGame(id: string, game: Partial<Game>): Game | undefined;
  deleteGame(id: string): boolean;
  addPlayerToGame(gameId: string, player: Player): Game | undefined;
  removePlayerFromGame(gameId: string, playerId: string): Game | undefined;
  addMessageToGame(gameId: string, message: Message): Game | undefined;
  addVoteToGame(gameId: string, voterId: string, votedForId: string): Game | undefined;
  createFeedback(feedback: Omit<Feedback, "id" | "timestamp">): Feedback;
  getAllFeedback(): Feedback[];
}

export class MemStorage implements IStorage {
  private games: Map<string, Game>;
  private feedback: Map<string, Feedback>;

  constructor() {
    this.games = new Map();
    this.feedback = new Map();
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

  addVoteToGame(gameId: string, voterId: string, votedForId: string): Game | undefined {
    const game = this.games.get(gameId);
    if (!game) return undefined;
    const updated = { ...game, votes: { ...game.votes, [voterId]: votedForId } };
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
}

export const storage = new MemStorage();
