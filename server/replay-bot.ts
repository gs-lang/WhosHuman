import { WebSocketServer } from "ws";
import type { Player, Message } from "@shared/schema";
import { storage } from "./storage";
import { randomUUID } from "crypto";
import { generateRandomName, PLAYER_COLORS } from "./ai-player";
import { broadcastToGame } from "./game-flow";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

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
 * Use AI to select the most contextually relevant message from the pool,
 * or generate a new one if none fit well
 */
async function getContextualReplayMessage(
  botId: string,
  topic: string,
  recentMessages: Message[]
): Promise<string> {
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
  const availableMessages = unused.length > 0 ? unused : pool;
  
  if (availableMessages.length === 0) {
    // Fallback if no messages available
    return "yeah that makes sense";
  }

  try {
    // Build conversation context from recent messages (even if empty at start)
    const conversationContext = recentMessages.length > 0
      ? recentMessages
          .slice(-5) // Last 5 messages
          .map(m => `${m.playerName}: ${m.content}`)
          .join('\n')
      : "No messages yet - this is the start of the conversation.";

    // Ask OpenAI to either select a relevant message or generate a new one
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You're helping select or generate a natural chat message for a casual conversation game.

Topic: ${topic}

Recent conversation:
${conversationContext}

You have these pre-written messages to choose from:
${availableMessages.slice(0, 10).map((msg, i) => `${i + 1}. ${msg}`).join('\n')}

If one of these messages (1-${Math.min(10, availableMessages.length)}) fits the conversation naturally and stays on topic, respond with JUST the number.

If none fit well, generate a SHORT (5-15 words), casual, human-like response that:
- Relates to the topic or recent conversation
- Sounds natural and authentic
- Has minor imperfections (casual language, maybe a typo)
- Doesn't repeat what was just said

Respond with either a number (1-${Math.min(10, availableMessages.length)}) OR your generated message (nothing else).`
        }
      ],
      temperature: 1.0,
      max_tokens: 60,
    });

    const aiResponse = response.choices[0]?.message?.content?.trim() || "";
    
    // Check if AI selected a message by number
    const selectedNumber = parseInt(aiResponse);
    if (!isNaN(selectedNumber) && selectedNumber >= 1 && selectedNumber <= availableMessages.length) {
      const selectedMessage = availableMessages[selectedNumber - 1];
      used.add(selectedMessage);
      return selectedMessage;
    }
    
    // AI generated a new contextual message
    if (aiResponse.length > 0 && aiResponse.length < 200) {
      return aiResponse;
    }

    // Fallback to random selection
    const fallbackMessage = availableMessages[Math.floor(Math.random() * availableMessages.length)];
    used.add(fallbackMessage);
    return fallbackMessage;

  } catch (error) {
    console.error("[Replay Bot] Error getting contextual message:", error);
    // Fallback to random selection on error
    const fallbackMessage = availableMessages[Math.floor(Math.random() * availableMessages.length)];
    used.add(fallbackMessage);
    return fallbackMessage;
  }
}

/**
 * Check if a message is too similar to existing messages in the game
 */
function isDuplicateMessage(content: string, existingMessages: Message[]): boolean {
  const normalizedContent = content.toLowerCase().trim();
  
  for (const msg of existingMessages) {
    const normalizedExisting = msg.content.toLowerCase().trim();
    
    // Exact match
    if (normalizedContent === normalizedExisting) {
      return true;
    }
    
    // Very similar (>90% of words match)
    const contentWords = new Set(normalizedContent.split(/\s+/));
    const existingWords = new Set(normalizedExisting.split(/\s+/));
    const intersection = new Set(Array.from(contentWords).filter(x => existingWords.has(x)));
    const similarity = intersection.size / Math.max(contentWords.size, existingWords.size);
    
    if (similarity > 0.9) {
      return true;
    }
  }
  
  return false;
}

/**
 * Run a replay bot's turn - post a contextually relevant message
 */
export async function runReplayBotTurn(
  gameId: string,
  replayBot: Player,
  wss: WebSocketServer
): Promise<void> {
  try {
    const game = await storage.getGame(gameId);
    if (!game || game.phase !== "chat") return;

    // Get a contextually relevant message, with retry if duplicate
    let content: string;
    let attempts = 0;
    const maxAttempts = 3;
    
    do {
      content = await getContextualReplayMessage(
        replayBot.id,
        game.topic,
        game.messages
      );
      attempts++;
      
      // Check if this message is a duplicate
      if (!isDuplicateMessage(content, game.messages)) {
        break; // Unique message found
      }
      
      console.log(`[Replay Bot] Duplicate detected (attempt ${attempts}), retrying...`);
      
      // If we've tried multiple times and still getting duplicates,
      // generate a fresh response
      if (attempts >= maxAttempts) {
        console.log("[Replay Bot] Max attempts reached, forcing new generation");
        // Generate a simple contextual response as fallback
        const lastMsg = game.messages[game.messages.length - 1];
        if (lastMsg && !lastMsg.isHost) {
          content = "yeah I get that";
        } else {
          content = "interesting topic";
        }
      }
    } while (attempts < maxAttempts);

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
