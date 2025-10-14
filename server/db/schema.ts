import { pgTable, text, jsonb, integer, timestamp, varchar } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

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
  aiPlayerIds: jsonb("ai_player_ids").notNull().default(sql`'[]'::jsonb`),
  currentTurnIndex: integer("current_turn_index").notNull().default(0),
  startTime: timestamp("start_time"),
  votingDeadline: timestamp("voting_deadline"),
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
