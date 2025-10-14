import { WebSocketServer } from "ws";
import type { Game, Message, Player } from "@shared/schema";
import { storage } from "./storage";
import { randomUUID } from "crypto";
import { generateAIResponse, createAIPlayers } from "./ai-player";
import { handleFirstRoundMatches, handleSecondRoundResults } from "./match-orchestrator";
import { analyzeAndLearnFromGame } from "./ai-learning";

const PLAYER_COLORS = [
  "#8b5cf6", "#06b6d4", "#f59e0b", "#ef4444", 
  "#10b981", "#f43f5e", "#a855f7", "#14b8a6",
  "#f97316", "#ec4899"
];

export async function startGame(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game) return;

  const humanPlayerCount = game.players.length;
  // Target 6 total players with 1-2 AI players
  // If 4 humans: add 2 AI (4+2=6), if 5 humans: add 1 AI (5+1=6)
  const aiCount = 6 - humanPlayerCount;
  
  const aiPlayers = createAIPlayers(aiCount, game.players, PLAYER_COLORS, game.gameType);
  
  let updatedGame = game;
  for (const aiPlayer of aiPlayers) {
    const result = await storage.addPlayerToGame(gameId, aiPlayer);
    if (result) updatedGame = result;
  }

  const aiPlayerIds = aiPlayers.map(p => p.id);
  
  // Reset activity tracking for all players when chat starts
  const chatStartTime = new Date().toISOString();
  const resetPlayers = updatedGame.players.map(p => ({
    ...p,
    lastActivityTime: chatStartTime,
    messageCount: 0,
    inactivityWarningGiven: false,
  }));
  
  const gameWithPhase = await storage.updateGame(gameId, {
    phase: "chat",
    aiPlayerIds,
    startTime: chatStartTime,
    players: resetPlayers,
  });
  
  if (gameWithPhase) updatedGame = gameWithPhase;

  const welcomeMessage: Message = {
    id: randomUUID(),
    playerName: "Host",
    playerColor: "#8b5cf6",
    content: `Welcome to COCKTAIL PARTY — today's theme is ${updatedGame.topic}. Everyone get started, introduce yourself.`,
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

const INACTIVITY_WARNING_THRESHOLD = 45000; // 45 seconds
const INACTIVITY_PENALTY_THRESHOLD = 75000; // 75 seconds
const INACTIVITY_PENALTY_AMOUNT = 50; // points

export async function monitorPlayerActivity(gameId: string, wss: WebSocketServer) {
  let game = await storage.getGame(gameId);
  if (!game || game.phase !== "chat") return;

  const now = new Date().getTime();
  const humanPlayers = game.players.filter(p => !p.isAI && p.email); // Only monitor email players

  for (const player of humanPlayers) {
    if (!player.lastActivityTime) continue;
    
    const lastActivity = new Date(player.lastActivityTime).getTime();
    const inactiveTime = now - lastActivity;

    // Send warning if inactive for 45+ seconds and no warning sent yet
    if (inactiveTime >= INACTIVITY_WARNING_THRESHOLD && !player.inactivityWarningGiven) {
      broadcastToPlayer(player.id, {
        type: 'inactivity_warning',
        message: 'You haven\'t chatted in a while! Send a message or you\'ll lose 50 points.',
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

    // Deduct points if inactive for 75+ seconds
    if (inactiveTime >= INACTIVITY_PENALTY_THRESHOLD && player.email) {
      const playerAccount = await storage.getOrCreatePlayerAccount(player.email);
      const newBalance = Math.max(0, playerAccount.balance - INACTIVITY_PENALTY_AMOUNT);
      
      await storage.updatePlayerAccount(player.email, {
        balance: newBalance,
      });

      broadcastToPlayer(player.id, {
        type: 'inactivity_penalty',
        message: `You lost ${INACTIVITY_PENALTY_AMOUNT} points for inactivity! (New balance: ${newBalance} pts)`,
        newBalance,
      }, wss);

      // Reset warning flag after penalty - refetch to avoid race condition
      game = await storage.getGame(gameId);
      if (game) {
        const updatedPlayers = game.players.map(p => 
          p.id === player.id ? { ...p, inactivityWarningGiven: false, lastActivityTime: new Date().toISOString() } : p
        );
        await storage.updateGame(gameId, { players: updatedPlayers });
      }
    }
  }

  // Continue monitoring during chat phase - refetch to check current phase
  const currentGame = await storage.getGame(gameId);
  if (currentGame && currentGame.phase === "chat") {
    setTimeout(() => monitorPlayerActivity(gameId, wss), 10000); // Check every 10 seconds
  }
}

export async function runAITurn(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game || game.phase !== "chat") return;

  const aiPlayers = game.players.filter(p => p.isAI && p.status === "active");
  if (aiPlayers.length === 0) return;

  const randomAI = aiPlayers[Math.floor(Math.random() * aiPlayers.length)];

  const avgResponseTime = game.behaviorAnalytics.humanResponseTimes.length > 0
    ? game.behaviorAnalytics.humanResponseTimes.reduce((a, b) => a + b, 0) / game.behaviorAnalytics.humanResponseTimes.length
    : 8000;

  const avgMessageLength = game.behaviorAnalytics.humanMessageLengths.length > 0
    ? Math.round(game.behaviorAnalytics.humanMessageLengths.reduce((a, b) => a + b, 0) / game.behaviorAnalytics.humanMessageLengths.length)
    : 8;

  const responseDelay = Math.max(6000, avgResponseTime * 1.5 + Math.random() * avgResponseTime * 0.8);

  // Broadcast AI typing indicator
  broadcastToGame(gameId, {
    type: 'ai_typing',
    playerName: randomAI.name,
    playerId: randomAI.id
  }, wss);

  setTimeout(async () => {
    try {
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

        if (updatedGame.messages.length < 20) {
          setTimeout(() => runAITurn(gameId, wss), 500);
        } else {
          setTimeout(() => startVotingPhase(gameId, wss), 5000);
        }
      }
    } catch (error) {
      console.error("Error in AI turn:", error);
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
  
  // Set voting deadline to 90 seconds from now
  const votingDeadline = new Date(Date.now() + 90000).toISOString();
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
    setTimeout(() => checkVotingTimeout(gameId, wss), 92000);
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
  const humanVotes = Object.keys(game.votes).filter(voterId => 
    !game.aiPlayerIds.includes(voterId)
  );
  
  if (humanVotes.length === activePlayers.length) {
    setTimeout(() => calculateResults(gameId, wss), 2000);
  }
}

async function checkVotingTimeout(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game || game.phase !== "voting") return;
  
  const now = new Date();
  const deadline = game.votingDeadline ? new Date(game.votingDeadline) : null;
  
  if (deadline && now >= deadline) {
    console.log(`Voting timeout reached for game ${gameId}, proceeding to results`);
    setTimeout(() => calculateResults(gameId, wss), 1000);
  }
}

export async function calculateResults(gameId: string, wss: WebSocketServer) {
  const game = await storage.getGame(gameId);
  if (!game) return;

  const updatedGame = await storage.updateGame(gameId, { phase: "results" });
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
  
  // Categorize players by voting accuracy
  const perfectVoters: Player[] = [];
  const nearPerfectVoters: Player[] = [];
  
  for (const player of humanPlayers) {
    const playerVotes = game.votes[player.id] || [];
    const correctVotes = playerVotes.filter(votedId => aiPlayerIds.includes(votedId));
    const incorrectVotes = playerVotes.filter(votedId => !aiPlayerIds.includes(votedId));
    
    // Perfect: identified ALL AIs and no humans
    if (correctVotes.length === aiPlayerIds.length && incorrectVotes.length === 0) {
      perfectVoters.push(player);
    }
    // Near-perfect: identified all but one AI
    else if (correctVotes.length === aiPlayerIds.length - 1 && incorrectVotes.length === 0) {
      nearPerfectVoters.push(player);
    }
  }
  
  const pot = game.pot;
  const perfectShare = pot * 0.7;
  const nearPerfectShare = pot * 0.3;
  
  // Filter to only email users (only they keep points)
  const perfectVotersWithEmail = perfectVoters.filter(p => p.email);
  const nearPerfectVotersWithEmail = nearPerfectVoters.filter(p => p.email);
  
  // Distribute to perfect voters
  if (perfectVotersWithEmail.length > 0) {
    const winningsPerPerfect = Math.floor(perfectShare / perfectVotersWithEmail.length);
    for (const player of perfectVotersWithEmail) {
      const account = await storage.getOrCreatePlayerAccount(player.email!);
      await storage.updatePlayerAccount(player.email!, {
        balance: account.balance + winningsPerPerfect,
        gamesWon: account.gamesWon + 1,
      });
    }
  }
  
  // Distribute to near-perfect voters
  if (nearPerfectVotersWithEmail.length > 0) {
    const winningsPerNearPerfect = Math.floor(nearPerfectShare / nearPerfectVotersWithEmail.length);
    for (const player of nearPerfectVotersWithEmail) {
      const account = await storage.getOrCreatePlayerAccount(player.email!);
      await storage.updatePlayerAccount(player.email!, {
        balance: account.balance + winningsPerNearPerfect,
        gamesWon: account.gamesWon + 1,
      });
    }
  }
  
  console.log(`Distributed winnings: ${perfectVoters.length} perfect voters, ${nearPerfectVoters.length} near-perfect voters`);
}

function broadcastToGame(gameId: string, message: any, wss: WebSocketServer) {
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
