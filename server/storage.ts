import { type Game, type Player, type Message, type Feedback, type BetaTester, type Match, type AILearning, type PlayerAccount, type Waitlist, type CampaignState } from "@shared/schema";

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

import { DbStorage } from "./db/db-storage";

export const storage = new DbStorage();
