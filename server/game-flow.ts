import { WebSocketServer } from "ws";
import type { Game, Message, Player } from "@shared/schema";
import { storage } from "./storage";
import { randomUUID } from "crypto";
import { generateAIResponse, createAIPlayers, PLAYER_COLORS } from "./ai-player";
import { handleFirstRoundMatches, handleSecondRoundResults } from "./match-orchestrator";
import { analyzeAndLearnFromGame } from "./ai-learning";
import { createReplayBots, runReplayBotTurn } from "./replay-bot";

export async function startGame(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game) return;

  const humanPlayerCount = game.players.length;
  let aiPlayers: Player[] = [];
  let replayBots: Player[] = [];
  let regularAICount: number;
  
  // Handle different player count scenarios
  if (humanPlayerCount <= 2) {
    // 1-2 human players: randomly add 1-3 regular AI + 2 replay bots (total 4-6 players)
    regularAICount = Math.floor(Math.random() * 3) + 1; // Random 1-3
    aiPlayers = createAIPlayers(regularAICount, game.players, PLAYER_COLORS, game.gameType);
    replayBots = createReplayBots(2, [...game.players, ...aiPlayers], PLAYER_COLORS);
    console.log(`Game ${gameId}: ${humanPlayerCount} human(s), adding ${regularAICount} AI + 2 replay bots`);
  } else {
    // 4+ human players: randomly add 1-3 AI (variable difficulty)
    regularAICount = Math.floor(Math.random() * 3) + 1; // Random 1-3
    aiPlayers = createAIPlayers(regularAICount, game.players, PLAYER_COLORS, game.gameType);
    console.log(`Game ${gameId}: ${humanPlayerCount} humans, adding ${regularAICount} AI`);
  }
  
  // Add all bots to the game
  let updatedGame = game;
  const allBots = [...aiPlayers, ...replayBots];
  for (const bot of allBots) {
    const result = await storage.addPlayerToGame(gameId, bot);
    if (result) updatedGame = result;
  }

  // Track only regular AI player IDs for voting (replay bots don't count as AI for voting)
  // Replay bots post authentic human messages, so they shouldn't be votable as AI
  const aiPlayerIds = aiPlayers.map(p => p.id);
  
  // Reset activity tracking for all players when chat starts
  const chatStartTime = new Date().toISOString();
  const resetPlayers = updatedGame.players.map(p => ({
    ...p,
    lastActivityTime: chatStartTime,
    messageCount: 0,
    inactivityWarningGiven: false,
    inactivityPenaltyApplied: false,
  }));
  
  const gameWithPhase = await storage.updateGame(gameId, {
    phase: "chat",
    aiPlayerIds,
    regularAICount,
    startTime: chatStartTime,
    players: resetPlayers,
  });
  
  if (gameWithPhase) updatedGame = gameWithPhase;

  const welcomeMessage: Message = {
    id: randomUUID(),
    playerName: "Host",
    playerColor: "#8b5cf6",
    content: `Welcome to COCKTAIL PARTY — today's topic: ${updatedGame.topic}`,
    timestamp: new Date().toISOString(),
    isHost: true
  };

  await storage.addMessageToGame(gameId, welcomeMessage);
  broadcastToGame(gameId, { type: 'game_updated', game: updatedGame }, wss);
  
  // Broadcast activity update (phase changed to chat)
  broadcastActivityUpdate(wss);

  setTimeout(() => runAITurn(gameId, wss), 3000);
  
  // Start monitoring player activity
  monitorPlayerActivity(gameId, wss);
}

const INACTIVITY_WARNING_THRESHOLD = 60000; // 60 seconds
const INACTIVITY_PENALTY_THRESHOLD = 90000; // 90 seconds (60s + 30s countdown)
const INACTIVITY_PENALTY_AMOUNT = 1; // 1 point, limited to once per game
const INACTIVITY_COUNTDOWN_DURATION = 30000; // 30 seconds countdown warning

export async function monitorPlayerActivity(gameId: string, wss: WebSocketServer) {
  let game = await storage.getGame(gameId);
  if (!game || game.phase !== "chat") return;

  const now = new Date().getTime();
  const humanPlayers = game.players.filter(p => !p.isAI && p.email); // Only monitor email players

  for (const player of humanPlayers) {
    if (!player.lastActivityTime) continue;
    
    const lastActivity = new Date(player.lastActivityTime).getTime();
    const inactiveTime = now - lastActivity;

    // Send initial warning if inactive for 60+ seconds and no warning sent yet
    if (inactiveTime >= INACTIVITY_WARNING_THRESHOLD && !player.inactivityWarningGiven) {
      const secondsRemaining = Math.ceil((INACTIVITY_PENALTY_THRESHOLD - inactiveTime) / 1000);
      
      broadcastToPlayer(player.id, {
        type: 'inactivity_warning',
        message: `You haven't chatted in a while! Send a message in the next ${secondsRemaining} seconds or you'll lose ${INACTIVITY_PENALTY_AMOUNT} point.`,
        secondsRemaining,
      }, wss);

      // Mark warning as given - refetch to avoid race condition
      game = await storage.getGame(gameId);
      if (game) {
        const updatedPlayers = game.players.map(p => 
          p.id === player.id ? { ...p, inactivityWarningGiven: true } : p
        );
        await storage.updateGame(gameId, { players: updatedPlayers });
      }
    }

    // Send countdown updates if in warning period (between 60s and 90s)
    if (inactiveTime >= INACTIVITY_WARNING_THRESHOLD && 
        inactiveTime < INACTIVITY_PENALTY_THRESHOLD && 
        player.inactivityWarningGiven &&
        !player.inactivityPenaltyApplied) {
      const secondsRemaining = Math.ceil((INACTIVITY_PENALTY_THRESHOLD - inactiveTime) / 1000);
      
      // Send countdown update
      broadcastToPlayer(player.id, {
        type: 'inactivity_countdown',
        secondsRemaining,
      }, wss);
    }

    // Deduct points if inactive for 90+ seconds and penalty not yet applied
    if (inactiveTime >= INACTIVITY_PENALTY_THRESHOLD && 
        player.email && 
        !player.inactivityPenaltyApplied) {
      const playerAccount = await storage.getOrCreatePlayerAccount(player.email);
      const newTotalPoints = Math.max(0, playerAccount.totalPoints - INACTIVITY_PENALTY_AMOUNT);
      
      await storage.updatePlayerAccount(player.email, {
        totalPoints: newTotalPoints,
      });

      broadcastToPlayer(player.id, {
        type: 'inactivity_penalty',
        message: `You lost ${INACTIVITY_PENALTY_AMOUNT} point for inactivity! (Total points: ${newTotalPoints})`,
        newBalance: newTotalPoints,
      }, wss);

      // Mark penalty as applied (only once per game) - refetch to avoid race condition
      game = await storage.getGame(gameId);
      if (game) {
        const updatedPlayers = game.players.map(p => 
          p.id === player.id ? { ...p, inactivityPenaltyApplied: true } : p
        );
        await storage.updateGame(gameId, { players: updatedPlayers });
      }
    }
  }

  // Continue monitoring during chat phase - refetch to check current phase
  const currentGame = await storage.getGame(gameId);
  if (currentGame && currentGame.phase === "chat") {
    setTimeout(() => monitorPlayerActivity(gameId, wss), 3000); // Check every 3 seconds for better countdown accuracy
  }
}

// Detect if the conversation is stagnating
function isChatStagnating(game: Game): boolean {
  // Need at least 5 messages before we can detect stagnation
  if (game.messages.length < 5) return false;
  
  // Get non-host messages (exclude welcome and moderator messages)
  const playerMessages = game.messages.filter(m => !m.isHost);
  if (playerMessages.length === 0) return false;
  
  // Check if last message was more than 20 seconds ago
  const lastMessage = playerMessages[playerMessages.length - 1];
  const timeSinceLastMessage = Date.now() - new Date(lastMessage.timestamp).getTime();
  const STAGNATION_THRESHOLD = 20000; // 20 seconds
  
  return timeSinceLastMessage > STAGNATION_THRESHOLD;
}

// Generate a follow-up question based on the topic
function generateModeratorQuestion(topic: string): string {
  const followUpTemplates = [
    `What makes you say that?`,
    `Interesting! Why do you think so?`,
    `Anyone disagree?`,
    `What's your reasoning?`,
    `Can you elaborate?`,
    `Hot take: what's the opposite view?`,
    `What would change your mind?`,
    `Anyone have a different take?`,
    `What's the most controversial opinion on this?`,
    `Play devil's advocate - what's the counter-argument?`,
  ];
  
  return followUpTemplates[Math.floor(Math.random() * followUpTemplates.length)];
}

export async function runAITurn(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game || game.phase !== "chat") return;

  // Check if chat is stagnating and inject moderator question
  if (isChatStagnating(game)) {
    console.log(`[Moderator] Chat stagnating in game ${gameId}, sending follow-up question`);
    const moderatorMessage: Message = {
      id: randomUUID(),
      playerName: "Host",
      playerColor: "#8b5cf6",
      content: generateModeratorQuestion(game.topic),
      timestamp: new Date().toISOString(),
      isHost: true
    };

    await storage.addMessageToGame(gameId, moderatorMessage);
    broadcastToGame(gameId, {
      type: 'new_message',
      message: moderatorMessage,
      game: await storage.getGame(gameId)
    }, wss);

    // Continue with normal AI turn after moderator message
    setTimeout(() => runAITurn(gameId, wss), 3000);
    return;
  }

  const aiPlayers = game.players.filter(p => p.isAI && p.status === "active");
  if (aiPlayers.length === 0) return;

  const randomAI = aiPlayers[Math.floor(Math.random() * aiPlayers.length)];
  const isReplayBot = randomAI.id.startsWith('replay-');

  const avgResponseTime = game.behaviorAnalytics.humanResponseTimes.length > 0
    ? game.behaviorAnalytics.humanResponseTimes.reduce((a, b) => a + b, 0) / game.behaviorAnalytics.humanResponseTimes.length
    : 8000;

  const avgMessageLength = game.behaviorAnalytics.humanMessageLengths.length > 0
    ? Math.round(game.behaviorAnalytics.humanMessageLengths.reduce((a, b) => a + b, 0) / game.behaviorAnalytics.humanMessageLengths.length)
    : 8;

  // Replay bots respond a bit faster since they're using pre-written messages
  const baseDelay = isReplayBot ? avgResponseTime * 1.0 : avgResponseTime * 1.5;
  const responseDelay = Math.max(6000, baseDelay + Math.random() * avgResponseTime * 0.8);

  // Broadcast AI typing indicator
  broadcastToGame(gameId, {
    type: 'ai_typing',
    playerName: randomAI.name,
    playerId: randomAI.id
  }, wss);

  setTimeout(async () => {
    try {
      // Use different logic for replay bots vs regular AI
      if (isReplayBot) {
        await runReplayBotTurn(gameId, randomAI, wss);
      } else {
        const content = await generateAIResponse(game, randomAI, avgMessageLength);
        
        const message: Message = {
          id: randomUUID(),
          playerId: randomAI.id,
          playerName: randomAI.name,
          playerColor: randomAI.color,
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
      }

      // Continue the conversation flow
      const currentGame = await storage.getGame(gameId);
      if (currentGame && currentGame.phase === "chat") {
        if (currentGame.messages.length < 20) {
          setTimeout(() => runAITurn(gameId, wss), 500);
        } else {
          setTimeout(() => startVotingPhase(gameId, wss), 5000);
        }
      }
    } catch (error) {
      console.error("Error in AI turn:", error);
      // Still try to continue the game even if one turn fails
      const currentGame = await storage.getGame(gameId);
      if (currentGame && currentGame.phase === "chat" && currentGame.messages.length < 20) {
        setTimeout(() => runAITurn(gameId, wss), 2000);
      }
    }
  }, responseDelay);
}

export async function startVotingPhase(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game) return;

  const voteMessage: Message = {
    id: randomUUID(),
    playerName: "Host",
    playerColor: "#8b5cf6",
    content: "Time to vote! Select who you think is AI.",
    timestamp: new Date().toISOString(),
    isHost: true
  };

  await storage.addMessageToGame(gameId, voteMessage);
  
  // Set voting deadline to 60 seconds from now
  const votingDeadline = new Date(Date.now() + 60000).toISOString();
  const updatedGame = await storage.updateGame(gameId, { 
    phase: "voting",
    votingDeadline 
  });
  
  if (updatedGame) {
    broadcastToGame(gameId, { type: 'game_updated', game: updatedGame }, wss);
    // Broadcast activity update (phase changed to voting)
    broadcastActivityUpdate(wss);
    
    setTimeout(() => generateAIVotes(gameId, wss), 3000);
    
    // Start timeout checker
    setTimeout(() => checkVotingTimeout(gameId, wss), 62000);
  }
}

async function generateAIVotes(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game) return;

  const aiPlayers = game.players.filter(p => p.isAI && p.status === "active");
  const allPlayers = game.players.filter(p => p.status === "active");

  for (const aiPlayer of aiPlayers) {
    const votableTargets = allPlayers.filter(p => p.id !== aiPlayer.id);
    if (votableTargets.length > 0) {
      const randomTarget = votableTargets[Math.floor(Math.random() * votableTargets.length)];
      await storage.addVoteToGame(gameId, aiPlayer.id, [randomTarget.id]);
    }
  }

  const updatedGame = await storage.getGame(gameId);
  if (updatedGame) {
    broadcastToGame(gameId, { type: 'game_updated', game: updatedGame }, wss);
    await checkVotingCompletion(gameId, wss);
  }
}

export async function checkVotingCompletion(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game || game.phase !== "voting") return;
  
  const activePlayers = game.players.filter(p => p.status === "active" && !p.isAI);
  const humanVotes = Object.keys(game.votes).filter(voterId => {
    const voter = game.players.find(p => p.id === voterId);
    return voter && !voter.isAI; // Check if voter is a real human, not a bot
  });
  
  if (humanVotes.length === activePlayers.length) {
    setTimeout(() => calculateResults(gameId, wss), 100);
  }
}

async function checkVotingTimeout(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game || game.phase !== "voting") return;
  
  const now = new Date();
  const deadline = game.votingDeadline ? new Date(game.votingDeadline) : null;
  
  if (deadline && now >= deadline) {
    console.log(`Voting timeout reached for game ${gameId}, proceeding to results`);
    setTimeout(() => calculateResults(gameId, wss), 100);
  }
}

export async function calculateResults(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game || game.phase !== "voting") return;

  // Calculate per-player stats before changing phase
  const playerStats: Record<string, any> = {};
  const aiPlayerIds = game.aiPlayerIds;
  const regularAICount = game.regularAICount || 2; // Fallback to 2 for old games
  const humanPlayers = game.players.filter(p => !p.isAI);
  
  for (const player of humanPlayers) {
    const playerVotes = game.votes[player.id] || [];
    const correctVotes = playerVotes.filter(votedId => aiPlayerIds.includes(votedId));
    const pointsEarned = correctVotes.length;
    
    playerStats[player.id] = {
      pointsEarned,
      correctVotes: correctVotes.length,
      totalAICount: regularAICount,
    };
  }

  const updatedGame = await storage.updateGame(gameId, { 
    phase: "results",
    playerStats
  });
  
  if (updatedGame) {
    // Calculate and distribute winnings for free games
    if (updatedGame.gameMode === "free") {
      await distributeWinnings(updatedGame);
    }

    broadcastToGame(gameId, { 
      type: 'game_results',
      game: updatedGame,
      aiPlayerIds: updatedGame.aiPlayerIds
    }, wss);
    
    // Broadcast activity update (phase changed to results)
    broadcastActivityUpdate(wss);

    // AI Learning: Analyze this game for patterns
    analyzeAndLearnFromGame(updatedGame).catch(err => 
      console.error("Error during AI learning:", err)
    );

    // Handle matching based on round type
    if (updatedGame.matchContext && updatedGame.matchContext.phase === 'second_round') {
      // This is a second round game - check for second match and request consent
      await handleSecondRoundResults(updatedGame, wss);
    } else {
      // This is a first round game - create matches and second round games
      await handleFirstRoundMatches(updatedGame, wss);
    }
  }
}

async function distributeWinnings(game: Game) {
  const aiPlayerIds = game.aiPlayerIds;
  const humanPlayers = game.players.filter(p => !p.isAI);
  const regularAICount = game.regularAICount || 2; // Fallback to 2 for old games
  
  // Award 1 point per correct AI vote (players can vote 0-2, earning 0-2+ points)
  for (const player of humanPlayers) {
    const playerVotes = game.votes[player.id] || [];
    const correctVotes = playerVotes.filter(votedId => aiPlayerIds.includes(votedId));
    const pointsEarned = correctVotes.length;
    
    // Only award points to players with email (persist points)
    if (player.email && pointsEarned > 0) {
      const account = await storage.getOrCreatePlayerAccount(player.email);
      const isPerfectGame = correctVotes.length === regularAICount;
      
      await storage.updatePlayerAccount(player.email, {
        totalPoints: account.totalPoints + pointsEarned,
        gamesWon: isPerfectGame ? account.gamesWon + 1 : account.gamesWon, // Count as win if caught all AIs
      });
      console.log(`Player ${player.name} (${player.email}) earned ${pointsEarned} points (${correctVotes.length}/${regularAICount} AIs caught)`);
    }
  }
  
  console.log(`Points distribution complete for game ${game.id}`);
}

export function broadcastToGame(gameId: string, message: any, wss: WebSocketServer) {
  wss.clients.forEach((client: any) => {
    if (client.gameId === gameId && client.readyState === 1) {
      client.send(JSON.stringify(message));
    }
  });
}

function broadcastToPlayer(playerId: string, message: any, wss: WebSocketServer) {
  wss.clients.forEach((client: any) => {
    if (client.playerId === playerId && client.readyState === 1) {
      client.send(JSON.stringify(message));
    }
  });
}

async function broadcastActivityUpdate(wss: WebSocketServer) {
  try {
    const allGames = await storage.getAllGames();
    
    const playersByPhase = {
      lobby: 0,
      chat: 0,
      voting: 0,
      results: 0,
    };
    
    let totalActivePlayers = 0;
    
    for (const game of allGames) {
      const playerCount = game.players.length;
      totalActivePlayers += playerCount;
      
      if (game.phase === "lobby") {
        playersByPhase.lobby += playerCount;
      } else if (game.phase === "chat") {
        playersByPhase.chat += playerCount;
      } else if (game.phase === "voting") {
        playersByPhase.voting += playerCount;
      } else if (game.phase === "results") {
        playersByPhase.results += playerCount;
      }
    }
    
    const activeConnections = wss.clients.size;
    
    const activityData = {
      totalActivePlayers,
      activeGames: allGames.length,
      activeConnections,
      playersByPhase,
    };
    
    // Broadcast to all connected clients
    wss.clients.forEach((client: any) => {
      if (client.readyState === 1) {
        client.send(JSON.stringify({
          type: 'activity:update',
          data: activityData
        }));
      }
    });
  } catch (error) {
    console.error('Error broadcasting activity update:', error);
  }
}
