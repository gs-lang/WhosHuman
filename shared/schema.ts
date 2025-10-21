import { z } from "zod";
import { pgTable, text, jsonb, integer, timestamp, varchar, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const playerSchema = z.object({
  id: z.string(),
  name: z.string(),
  playerNumber: z.number().optional(),
  color: z.string(),
  picture: z.string().optional(),
  city: z.string().optional(),
  email: z.string().email().optional(),
  age: z.number().optional(),
  gender: z.string().optional(),
  isAI: z.boolean(),
  status: z.enum(["active", "eliminated", "voted"]),
  socketId: z.string().optional(),
  messageCount: z.number().default(0),
  lastActivityTime: z.string().optional(),
  inactivityWarningGiven: z.boolean().default(false),
  inactivityPenaltyApplied: z.boolean().default(false),
  aiPersonality: z.enum(["casual", "enthusiastic", "analytical", "sarcastic", "neutral", "professional"]).optional(),
});

export const messageSchema = z.object({
  id: z.string(),
  playerId: z.string().optional(),
  playerName: z.string(),
  playerColor: z.string(),
  content: z.string(),
  timestamp: z.string(),
  isHost: z.boolean(),
});

export const behaviorAnalyticsSchema = z.object({
  humanResponseTimes: z.array(z.number()).default([]),
  humanMessageLengths: z.array(z.number()).default([]),
  lastMessageTime: z.string().optional(),
});

export const playerGameStatsSchema = z.object({
  pointsEarned: z.number().default(0),
  correctVotes: z.number().default(0),
  totalAICount: z.number().default(0),
});

export const matchContextSchema = z.object({
  matchId: z.string(),
  phase: z.enum(["second_round"]),
}).optional();

export const gameSchema = z.object({
  id: z.string(),
  topic: z.string(),
  roundNumber: z.number(),
  phase: z.enum(["lobby", "chat", "voting", "results"]),
  pot: z.number(),
  buyIn: z.number(),
  gameMode: z.enum(["free", "paid"]),
  gameType: z.enum(["full", "anonymous", "singles"]).default("full"),
  maxPlayers: z.number(),
  players: z.array(playerSchema),
  messages: z.array(messageSchema),
  votes: z.record(z.string(), z.array(z.string())),
  meetIRLSelections: z.record(z.string(), z.array(z.string())).default({}),
  aiPlayerIds: z.array(z.string()),
  regularAICount: z.number().default(2),
  playerStats: z.record(z.string(), playerGameStatsSchema).default({}),
  currentTurnIndex: z.number(),
  startTime: z.string().optional(),
  votingDeadline: z.string().optional(),
  behaviorAnalytics: behaviorAnalyticsSchema.default({ 
    humanResponseTimes: [], 
    humanMessageLengths: [] 
  }),
  matchContext: matchContextSchema,
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export const insertPlayerSchema = playerSchema.omit({ id: true, status: true });
export const insertMessageSchema = messageSchema.omit({ id: true, timestamp: true });
export const insertGameSchema = gameSchema.omit({ 
  id: true, 
  players: true, 
  messages: true, 
  votes: true, 
  phase: true,
  currentTurnIndex: true,
});

export const feedbackSchema = z.object({
  id: z.string(),
  gameId: z.string(),
  playerName: z.string().optional(),
  content: z.string(),
  rating: z.number().min(1).max(5).optional(),
  timestamp: z.string(),
});

export const insertFeedbackSchema = feedbackSchema.omit({ id: true, timestamp: true });

export const betaTesterSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().optional(),
  createdAt: z.string(),
});

export const insertBetaTesterSchema = betaTesterSchema.omit({ id: true, createdAt: true });

export const matchSchema = z.object({
  id: z.string(),
  player1Id: z.string(),
  player2Id: z.string(),
  player1SecondRoundId: z.string().optional(),
  player2SecondRoundId: z.string().optional(),
  player1Name: z.string(),
  player2Name: z.string(),
  player1Email: z.string().email().optional(),
  player2Email: z.string().email().optional(),
  firstGameId: z.string(),
  secondGameId: z.string().optional(),
  matchStatus: z.enum(["first_match", "second_round_pending", "second_match", "consent_pending", "connected"]),
  consentPlayer1: z.enum(["yes", "no"]).nullable().optional(),
  consentPlayer2: z.enum(["yes", "no"]).nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const insertMatchSchema = matchSchema.omit({ id: true, createdAt: true, updatedAt: true });

export const aiLearningSchema = z.object({
  id: z.string(),
  topic: z.string().nullable(),
  successfulPatterns: z.object({
    phrases: z.array(z.string()),
    styles: z.array(z.string()),
    commonWords: z.array(z.string()),
  }),
  messageExamples: z.array(z.string()),
  styleCharacteristics: z.object({
    casualness: z.array(z.number()),
    typoRate: z.array(z.number()),
    avgLength: z.array(z.number()),
    punctuationStyle: z.array(z.string()),
  }),
  gamesAnalyzed: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const insertAILearningSchema = aiLearningSchema.omit({ id: true, createdAt: true, updatedAt: true });

export const playerAccountSchema = z.object({
  id: z.string(),
  identifier: z.string(),
  totalPoints: z.number(),
  gamesPlayed: z.number(),
  gamesWon: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const insertPlayerAccountSchema = playerAccountSchema.omit({ id: true, createdAt: true, updatedAt: true });

export const waitlistSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().optional(),
  notified: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const insertWaitlistSchema = waitlistSchema.omit({ id: true, createdAt: true, updatedAt: true, notified: true });

export const campaignStateSchema = z.object({
  id: z.string(),
  currentTemplateKey: z.string(),
  lastSentAt: z.string().optional(),
  lastTemplateChangeAt: z.string(),
  enabled: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const insertCampaignStateSchema = campaignStateSchema.omit({ id: true, createdAt: true, updatedAt: true });

export const activitySnapshotSchema = z.object({
  totalActivePlayers: z.number(),
  activeGames: z.number(),
  activeConnections: z.number(),
  playersByPhase: z.object({
    lobby: z.number(),
    chat: z.number(),
    voting: z.number(),
    results: z.number(),
  }),
});

export type Player = z.infer<typeof playerSchema>;
export type Message = z.infer<typeof messageSchema>;
export type Game = z.infer<typeof gameSchema>;
export type BehaviorAnalytics = z.infer<typeof behaviorAnalyticsSchema>;
export type PlayerGameStats = z.infer<typeof playerGameStatsSchema>;
export type Feedback = z.infer<typeof feedbackSchema>;
export type BetaTester = z.infer<typeof betaTesterSchema>;
export type Match = z.infer<typeof matchSchema>;
export type AILearning = z.infer<typeof aiLearningSchema>;
export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type InsertGame = z.infer<typeof insertGameSchema>;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type InsertBetaTester = z.infer<typeof insertBetaTesterSchema>;
export type InsertMatch = z.infer<typeof insertMatchSchema>;
export type InsertAILearning = z.infer<typeof insertAILearningSchema>;
export type PlayerAccount = z.infer<typeof playerAccountSchema>;
export type InsertPlayerAccount = z.infer<typeof insertPlayerAccountSchema>;
export type Waitlist = z.infer<typeof waitlistSchema>;
export type InsertWaitlist = z.infer<typeof insertWaitlistSchema>;
export type CampaignState = z.infer<typeof campaignStateSchema>;
export type InsertCampaignState = z.infer<typeof insertCampaignStateSchema>;
export type ActivitySnapshot = z.infer<typeof activitySnapshotSchema>;

export const games = pgTable("games", {
  id: varchar("id").primaryKey(),
  topic: text("topic").notNull(),
  roundNumber: integer("round_number").notNull(),
  phase: varchar("phase").notNull().$type<"lobby" | "chat" | "voting" | "results">(),
  pot: integer("pot").notNull(),
  buyIn: integer("buy_in").notNull(),
  gameMode: varchar("game_mode").notNull().$type<"free" | "paid">(),
  gameType: varchar("game_type").notNull().default("full").$type<"full" | "anonymous" | "singles">(),
  maxPlayers: integer("max_players").notNull(),
  players: jsonb("players").notNull().default(sql`'[]'::jsonb`),
  messages: jsonb("messages").notNull().default(sql`'[]'::jsonb`),
  votes: jsonb("votes").notNull().default(sql`'{}'::jsonb`),
  meetIRLSelections: jsonb("meet_irl_selections").notNull().default(sql`'{}'::jsonb`),
  aiPlayerIds: jsonb("ai_player_ids").notNull().default(sql`'[]'::jsonb`),
  regularAICount: integer("regular_ai_count").notNull().default(2),
  playerStats: jsonb("player_stats").notNull().default(sql`'{}'::jsonb`),
  currentTurnIndex: integer("current_turn_index").notNull().default(0),
  startTime: timestamp("start_time"),
  votingDeadline: timestamp("voting_deadline"),
  behaviorAnalytics: jsonb("behavior_analytics").notNull().default(sql`'{"humanResponseTimes":[],"humanMessageLengths":[]}'::jsonb`),
  matchContext: jsonb("match_context"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const feedback = pgTable("feedback", {
  id: varchar("id").primaryKey(),
  gameId: varchar("game_id").notNull(),
  playerName: text("player_name"),
  content: text("content").notNull(),
  rating: integer("rating"),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
});

export const betaTesters = pgTable("beta_testers", {
  id: varchar("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const matches = pgTable("matches", {
  id: varchar("id").primaryKey(),
  player1Id: varchar("player1_id").notNull(),
  player2Id: varchar("player2_id").notNull(),
  player1SecondRoundId: varchar("player1_second_round_id"),
  player2SecondRoundId: varchar("player2_second_round_id"),
  player1Name: text("player1_name").notNull(),
  player2Name: text("player2_name").notNull(),
  player1Email: text("player1_email"),
  player2Email: text("player2_email"),
  firstGameId: varchar("first_game_id").notNull(),
  secondGameId: varchar("second_game_id"),
  matchStatus: varchar("match_status").notNull().$type<"first_match" | "second_round_pending" | "second_match" | "consent_pending" | "connected">(),
  consentPlayer1: varchar("consent_player1").$type<"yes" | "no" | null>(),
  consentPlayer2: varchar("consent_player2").$type<"yes" | "no" | null>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const aiLearning = pgTable("ai_learning", {
  id: varchar("id").primaryKey(),
  topic: text("topic"),
  successfulPatterns: jsonb("successful_patterns").notNull().default(sql`'{"phrases":[],"styles":[],"commonWords":[]}'::jsonb`),
  messageExamples: jsonb("message_examples").notNull().default(sql`'[]'::jsonb`),
  styleCharacteristics: jsonb("style_characteristics").notNull().default(sql`'{"casualness":[],"typoRate":[],"avgLength":[],"punctuationStyle":[]}'::jsonb`),
  gamesAnalyzed: integer("games_analyzed").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const playerAccounts = pgTable("player_accounts", {
  id: varchar("id").primaryKey(),
  identifier: text("identifier").notNull().unique(),
  totalPoints: integer("total_points").notNull().default(0),
  gamesPlayed: integer("games_played").notNull().default(0),
  gamesWon: integer("games_won").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const waitlist = pgTable("waitlist", {
  id: varchar("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  notified: boolean("notified").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const campaignState = pgTable("campaign_state", {
  id: varchar("id").primaryKey(),
  currentTemplateKey: varchar("current_template_key").notNull().default("template1"),
  lastSentAt: timestamp("last_sent_at"),
  lastTemplateChangeAt: timestamp("last_template_change_at").notNull().defaultNow(),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
