import { z } from "zod";
import { pgTable, text, jsonb, integer, timestamp, varchar } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const playerSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  picture: z.string().optional(),
  city: z.string().optional(),
  email: z.string().email().optional(),
  isAI: z.boolean(),
  status: z.enum(["active", "eliminated", "voted"]),
  socketId: z.string().optional(),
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

export const gameSchema = z.object({
  id: z.string(),
  topic: z.string(),
  roundNumber: z.number(),
  phase: z.enum(["lobby", "chat", "voting", "results"]),
  pot: z.number(),
  buyIn: z.number(),
  gameMode: z.enum(["free", "paid"]),
  maxPlayers: z.number(),
  players: z.array(playerSchema),
  messages: z.array(messageSchema),
  votes: z.record(z.string(), z.array(z.string())),
  meetIRLSelections: z.record(z.string(), z.array(z.string())).default({}),
  aiPlayerIds: z.array(z.string()),
  currentTurnIndex: z.number(),
  startTime: z.string().optional(),
  behaviorAnalytics: behaviorAnalyticsSchema.default({ 
    humanResponseTimes: [], 
    humanMessageLengths: [] 
  }),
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

export type Player = z.infer<typeof playerSchema>;
export type Message = z.infer<typeof messageSchema>;
export type Game = z.infer<typeof gameSchema>;
export type BehaviorAnalytics = z.infer<typeof behaviorAnalyticsSchema>;
export type Feedback = z.infer<typeof feedbackSchema>;
export type BetaTester = z.infer<typeof betaTesterSchema>;
export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type InsertGame = z.infer<typeof insertGameSchema>;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
export type InsertBetaTester = z.infer<typeof insertBetaTesterSchema>;

export const games = pgTable("games", {
  id: varchar("id").primaryKey(),
  topic: text("topic").notNull(),
  roundNumber: integer("round_number").notNull(),
  phase: varchar("phase").notNull().$type<"lobby" | "chat" | "voting" | "results">(),
  pot: integer("pot").notNull(),
  buyIn: integer("buy_in").notNull(),
  gameMode: varchar("game_mode").notNull().$type<"free" | "paid">(),
  maxPlayers: integer("max_players").notNull(),
  players: jsonb("players").notNull().default(sql`'[]'::jsonb`),
  messages: jsonb("messages").notNull().default(sql`'[]'::jsonb`),
  votes: jsonb("votes").notNull().default(sql`'{}'::jsonb`),
  meetIRLSelections: jsonb("meet_irl_selections").notNull().default(sql`'{}'::jsonb`),
  aiPlayerIds: jsonb("ai_player_ids").notNull().default(sql`'[]'::jsonb`),
  currentTurnIndex: integer("current_turn_index").notNull().default(0),
  startTime: timestamp("start_time"),
  behaviorAnalytics: jsonb("behavior_analytics").notNull().default(sql`'{"humanResponseTimes":[],"humanMessageLengths":[]}'::jsonb`),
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
