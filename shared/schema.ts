import { z } from "zod";

export const playerSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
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
  votes: z.record(z.string(), z.string()),
  aiPlayerIds: z.array(z.string()),
  currentTurnIndex: z.number(),
  startTime: z.string().optional(),
  behaviorAnalytics: behaviorAnalyticsSchema.default({ 
    humanResponseTimes: [], 
    humanMessageLengths: [] 
  }),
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

export type Player = z.infer<typeof playerSchema>;
export type Message = z.infer<typeof messageSchema>;
export type Game = z.infer<typeof gameSchema>;
export type BehaviorAnalytics = z.infer<typeof behaviorAnalyticsSchema>;
export type Feedback = z.infer<typeof feedbackSchema>;
export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type InsertGame = z.infer<typeof insertGameSchema>;
export type InsertFeedback = z.infer<typeof insertFeedbackSchema>;
