import { WebSocketServer } from "ws";
import type { Player, Message } from "@shared/schema";
import { storage } from "./storage";
import { randomUUID } from "crypto";
import { generateRandomName, PLAYER_COLORS } from "./ai-player";
import { broadcastToGame } from "./game-flow";

interface ReplayMessage {
  content: string;
  timestamp: string;
}

// Cache for past human messages to avoid repeated database queries
const messageCache: Map<string, ReplayMessage[]> = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
let lastCacheUpdate = 0;

/**
 * Retrieve actual human messages from past completed games
 */
export async function getPastHumanMessages(limit: number = 100): Promise<ReplayMessage[]> {
  // Use cache if fresh
  const now = Date.now();
  if (messageCache.size > 0 && now - lastCacheUpdate < CACHE_DURATION) {
    const allMessages = Array.from(messageCache.values()).flat();
    return allMessages.slice(0, limit);
  }

  try {
    // Get all games that reached voting or results phase
    const allGames = await storage.getAllGames();
    const completedGames = allGames.filter(g => 
      g.phase === "voting" || g.phase === "results"
    );

    const humanMessages: ReplayMessage[] = [];
    
    for (const game of completedGames) {
      // Extract messages from human players (not AI, not Host)
      const gameHumanMessages = game.messages
        .filter(m => {
          if (m.isHost) return false;
          const player = game.players.find(p => p.name === m.playerName);
          return player && !player.isAI;
        })
        .map(m => ({
          content: m.content,
          timestamp: m.timestamp
        }));
      
      humanMessages.push(...gameHumanMessages);
    }

    // Update cache
    messageCache.set('all', humanMessages);
    lastCacheUpdate = now;

    return humanMessages.slice(0, limit);
  } catch (error) {
    console.error("[Replay Bot] Error fetching past messages:", error);
    return [];
  }
}

/**
 * Create replay bot players that will post real human messages
 */
export function createReplayBots(
  count: number,
  existingPlayers: Player[],
  colors: string[]
): Player[] {
  const replayBots: Player[] = [];
  const usedNames = new Set(existingPlayers.map(p => p.name));
  const startingPlayerNumber = existingPlayers.length + 1;

  for (let i = 0; i < count; i++) {
    let name = generateRandomName();
    let attempts = 0;
    while (usedNames.has(name) && attempts < 50) {
      name = generateRandomName();
      attempts++;
    }
    usedNames.add(name);

    const colorIndex = (existingPlayers.length + replayBots.length) % colors.length;
    const color = colors[colorIndex];

    // Create a replay bot - marked as AI but will use real human messages
    replayBots.push({
      id: `replay-${Date.now()}-${i}`,
      name,
      playerNumber: startingPlayerNumber + i,
      color,
      isAI: true, // Still marked as AI for voting purposes
      status: "active",
      messageCount: 0,
      inactivityWarningGiven: false,
      inactivityPenaltyApplied: false,
      // Use a specific personality marker to identify replay bots
      aiPersonality: "neutral" as const
    });
  }

  return replayBots;
}

/**
 * Get a pool of messages for a specific replay bot
 */
async function getMessagesForBot(botId: string): Promise<string[]> {
  const allMessages = await getPastHumanMessages(200);
  
  // Shuffle and assign a random subset to this bot
  const shuffled = allMessages
    .map(m => m.content)
    .sort(() => Math.random() - 0.5);
  
  // Give each bot 15-25 messages to choose from
  const messageCount = 15 + Math.floor(Math.random() * 10);
  return shuffled.slice(0, messageCount);
}

// Track which messages each bot has used and their message pool
const botMessagePools: Map<string, string[]> = new Map();
const botUsedMessages: Map<string, Set<string>> = new Map();

/**
 * Get the next message for a replay bot
 */
async function getNextReplayMessage(botId: string): Promise<string> {
  // Initialize bot's message pool if needed
  if (!botMessagePools.has(botId)) {
    const messages = await getMessagesForBot(botId);
    botMessagePools.set(botId, messages);
    botUsedMessages.set(botId, new Set());
  }

  const pool = botMessagePools.get(botId)!;
  const used = botUsedMessages.get(botId)!;

  // Find unused messages
  const unused = pool.filter(m => !used.has(m));
  
  if (unused.length === 0) {
    // Reset if we've used all messages
    used.clear();
    botUsedMessages.set(botId, new Set());
  }

  // Pick a random unused message
  const availableMessages = unused.length > 0 ? unused : pool;
  if (availableMessages.length === 0) {
    // Fallback if no messages available
    return "yeah that makes sense";
  }

  const selectedMessage = availableMessages[Math.floor(Math.random() * availableMessages.length)];
  used.add(selectedMessage);
  
  return selectedMessage;
}

/**
 * Run a replay bot's turn - post a real human message
 */
export async function runReplayBotTurn(
  gameId: string,
  replayBot: Player,
  wss: WebSocketServer
): Promise<void> {
  try {
    const game = await storage.getGame(gameId);
    if (!game || game.phase !== "chat") return;

    // Get a message from the bot's pool
    const content = await getNextReplayMessage(replayBot.id);

    const message: Message = {
      id: randomUUID(),
      playerId: replayBot.id,
      playerName: replayBot.name,
      playerColor: replayBot.color,
      content,
      timestamp: new Date().toISOString(),
      isHost: false
    };

    const updatedGame = await storage.addMessageToGame(gameId, message);
    if (updatedGame) {
      await storage.updateGame(gameId, {
        behaviorAnalytics: {
          ...updatedGame.behaviorAnalytics,
          lastMessageTime: new Date().toISOString()
        }
      });

      broadcastToGame(gameId, {
        type: 'new_message',
        message,
        game: updatedGame
      }, wss);
    }
  } catch (error) {
    console.error("[Replay Bot] Error in replay bot turn:", error);
  }
}

/**
 * Clear the cache (useful for testing or periodic refreshes)
 */
export function clearReplayCache(): void {
  messageCache.clear();
  lastCacheUpdate = 0;
  botMessagePools.clear();
  botUsedMessages.clear();
}
