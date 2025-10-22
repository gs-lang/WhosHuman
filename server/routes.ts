import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { randomUUID } from "crypto";
import type { Game, Player, Message, PlayerAccount, ActivitySnapshot } from "@shared/schema";
import { startGame, runAITurn, calculateResults, checkVotingCompletion } from "./game-flow";
import { insertFeedbackSchema, insertBetaTesterSchema, insertWaitlistSchema } from "@shared/schema";
import { sendBetaTesterWelcomeEmail, sendWaitlistNotification, sendFeedbackEmail } from "./email";
import { createAIPlayers, generateSpecificTopics, PLAYER_COLORS, getPlayerColor } from "./ai-player";
import { handleConsentResponse as processConsent } from "./match-orchestrator";
import { checkPlayWindow, formatPlayWindowMessage } from "@shared/timeUtils";
import { BUILD_VERSION } from "./version";
import { triggerBroadcastNow, getSchedulerStatus } from "./scheduler";

interface WSClient extends WebSocket {
  playerId?: string;
  gameId?: string;
  playerName?: string;
}

// Track games that are pending auto-start to prevent duplicate starts
const pendingAutoStarts = new Set<string>();

// Cache for web-sourced topics
let cachedTopics: string[] = [];
let topicsCacheTimestamp: number = 0;
const TOPICS_CACHE_DURATION = 60 * 60 * 1000; // 1 hour

async function getTopics(): Promise<string[]> {
  // Check if cache is still valid
  if (cachedTopics.length > 0 && Date.now() - topicsCacheTimestamp < TOPICS_CACHE_DURATION) {
    console.log("[Topics] Using cached topics");
    return cachedTopics;
  }

  // Generate fresh topics from web
  console.log("[Topics] Cache expired or empty, fetching fresh topics from web...");
  try {
    cachedTopics = await generateSpecificTopics();
    topicsCacheTimestamp = Date.now();
    return cachedTopics;
  } catch (error) {
    console.error("[Topics] Failed to generate topics:", error);
    // If we have any cached topics (even expired), use them rather than failing
    if (cachedTopics.length > 0) {
      console.log("[Topics] Using expired cache as fallback due to generation failure");
      return cachedTopics;
    }
    // No cache available, propagate error
    throw new Error("Topic generation failed and no cached topics available");
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/version", async (req, res) => {
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0'
    });
    res.json({ version: BUILD_VERSION });
  });

  app.get("/api/play-window", async (req, res) => {
    const windowInfo = checkPlayWindow();
    res.json(windowInfo);
  });

  // Debug endpoint to test Tavily integration
  app.get("/api/debug/topics", async (req, res) => {
    try {
      const hasKey = !!process.env.TAVILY_API_KEY;
      const forceRefresh = req.query.refresh === 'true';
      
      // Allow forcing a cache refresh
      if (forceRefresh) {
        cachedTopics = [];
        topicsCacheTimestamp = 0;
        // Also generate fresh topics with force refresh flag
        cachedTopics = await generateSpecificTopics(true);
        topicsCacheTimestamp = Date.now();
      }
      
      const topics = await getTopics();
      res.json({ 
        hasTavilyKey: hasKey,
        topicsCount: topics.length,
        sampleTopics: topics.slice(0, 5),
        allTopics: topics,
        cacheAge: Date.now() - topicsCacheTimestamp
      });
    } catch (error) {
      console.error("[Debug Topics] Error:", error);
      res.status(503).json({ 
        error: "Topic generation failed",
        message: error instanceof Error ? error.message : "Unknown error",
        hasTavilyKey: !!process.env.TAVILY_API_KEY
      });
    }
  });

  app.get("/api/games", async (req, res) => {
    const games = await storage.getAllGames();
    const lobbyGames = games.filter(g => g.phase === "lobby");
    res.json(lobbyGames);
  });

  app.post("/api/feedback", async (req, res) => {
    try {
      const validatedData = insertFeedbackSchema.parse(req.body);
      const feedback = await storage.createFeedback(validatedData);
      res.status(201).json(feedback);
    } catch (error) {
      console.error("Error creating feedback:", error);
      res.status(400).json({ error: "Invalid feedback data" });
    }
  });

  app.get("/api/feedback", async (req, res) => {
    const feedback = await storage.getAllFeedback();
    res.json(feedback);
  });

  app.post("/api/beta-testers", async (req, res) => {
    try {
      const validatedData = insertBetaTesterSchema.parse(req.body);
      const betaTester = await storage.createBetaTester(validatedData);
      
      sendBetaTesterWelcomeEmail(betaTester.email, betaTester.name || undefined).catch(err => {
        console.error("Failed to send welcome email, but signup was successful:", err);
      });
      
      res.status(201).json(betaTester);
    } catch (error: any) {
      console.error("Error creating beta tester:", error);
      if (error.code === '23505' || error.message?.toLowerCase().includes('unique') || error.message?.toLowerCase().includes('duplicate')) {
        res.status(409).json({ error: "This email is already registered" });
      } else if (error.name === 'ZodError') {
        res.status(400).json({ error: "Invalid email format" });
      } else {
        res.status(400).json({ error: "Unable to register. Please try again." });
      }
    }
  });

  app.get("/api/beta-testers", async (req, res) => {
    const betaTesters = await storage.getAllBetaTesters();
    res.json(betaTesters);
  });

  app.post("/api/beta-feedback", async (req, res) => {
    try {
      const { feedback, email, name } = req.body;
      
      if (!feedback || typeof feedback !== 'string' || feedback.trim().length === 0) {
        return res.status(400).json({ error: "Feedback is required" });
      }

      if (feedback.length > 5000) {
        return res.status(400).json({ error: "Feedback is too long (max 5000 characters)" });
      }

      const result = await sendFeedbackEmail(
        feedback.trim(),
        email && typeof email === 'string' ? email.trim() : undefined,
        name && typeof name === 'string' ? name.trim() : undefined
      );

      if (result.success) {
        res.status(200).json({ message: "Feedback sent successfully" });
      } else {
        res.status(500).json({ error: "Failed to send feedback" });
      }
    } catch (error) {
      console.error("Error sending beta feedback:", error);
      res.status(500).json({ error: "Failed to send feedback" });
    }
  });

  app.post("/api/waitlist", async (req, res) => {
    try {
      const validatedData = insertWaitlistSchema.parse(req.body);
      const waitlistEntry = await storage.addToWaitlist(validatedData.email, validatedData.name);
      res.status(201).json(waitlistEntry);
    } catch (error: any) {
      console.error("Error adding to waitlist:", error);
      if (error.code === '23505' || error.message?.toLowerCase().includes('unique') || error.message?.toLowerCase().includes('duplicate')) {
        res.status(409).json({ error: "This email is already on the waitlist" });
      } else if (error.name === 'ZodError') {
        res.status(400).json({ error: "Invalid email format" });
      } else {
        res.status(400).json({ error: "Unable to join waitlist. Please try again." });
      }
    }
  });

  app.get("/api/waitlist", async (req, res) => {
    const waitlist = await storage.getUnnotifiedWaitlist();
    res.json(waitlist);
  });

  // Email broadcast endpoints
  app.post("/api/broadcast/trigger", async (req, res) => {
    try {
      console.log("🎯 Manual broadcast triggered via API");
      const result = await triggerBroadcastNow();
      res.json({
        success: result.success,
        message: result.success 
          ? `Successfully sent ${result.successfulSends} emails` 
          : `Broadcast failed: ${result.errors.join(", ")}`,
        details: result,
      });
    } catch (error: any) {
      console.error("Error triggering broadcast:", error);
      res.status(500).json({ 
        success: false,
        error: error.message || "Failed to trigger broadcast" 
      });
    }
  });

  app.get("/api/broadcast/status", async (req, res) => {
    try {
      const schedulerStatus = getSchedulerStatus();
      const campaignState = await storage.getCampaignState();
      const allEmails = await storage.getAllEmails();
      
      res.json({
        scheduler: schedulerStatus,
        campaign: campaignState || { enabled: false, message: "No campaign state found" },
        emailCount: allEmails.length,
        sampleEmails: allEmails.slice(0, 5), // Show first 5 for verification
      });
    } catch (error: any) {
      console.error("Error getting broadcast status:", error);
      res.status(500).json({ 
        error: error.message || "Failed to get broadcast status" 
      });
    }
  });

  app.get("/api/player-balance/:identifier", async (req, res) => {
    try {
      const { identifier } = req.params;
      
      // Only valid email users can have persistent balances
      if (!identifier || !isValidEmail(identifier)) {
        res.status(400).json({ error: "Valid email required for persistent balance" });
        return;
      }
      
      const account = await storage.getOrCreatePlayerAccount(identifier);
      res.json(account);
    } catch (error) {
      console.error("Error fetching player balance:", error);
      res.status(500).json({ error: "Failed to fetch balance" });
    }
  });

  app.get("/api/leaderboard", async (req, res) => {
    try {
      const allAccounts = await storage.getAllPlayerAccounts();
      
      // Calculate win rate and filter players with at least 1 game
      const leaderboard = allAccounts
        .filter((account: PlayerAccount) => account.gamesPlayed > 0)
        .map((account: PlayerAccount) => ({
          identifier: account.identifier,
          gamesPlayed: account.gamesPlayed,
          gamesWon: account.gamesWon,
          winRate: account.gamesPlayed > 0 ? (account.gamesWon / account.gamesPlayed) * 100 : 0,
          totalPoints: account.totalPoints
        }))
        .sort((a: any, b: any) => {
          // Sort by total points first, then by win rate as tiebreaker
          if (b.totalPoints !== a.totalPoints) {
            return b.totalPoints - a.totalPoints;
          }
          return b.winRate - a.winRate;
        })
        .slice(0, 50); // Top 50 players
      
      res.json(leaderboard);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
  });

  app.get("/api/player-stats/:identifier", async (req, res) => {
    try {
      const { identifier } = req.params;
      
      if (!identifier || !isValidEmail(identifier)) {
        res.status(400).json({ error: "Valid email required" });
        return;
      }
      
      const account = await storage.getOrCreatePlayerAccount(identifier);
      const winRate = account.gamesPlayed > 0 ? (account.gamesWon / account.gamesPlayed) * 100 : 0;
      
      res.json({
        identifier: account.identifier,
        gamesPlayed: account.gamesPlayed,
        gamesWon: account.gamesWon,
        gamesLost: account.gamesPlayed - account.gamesWon,
        winRate: Math.round(winRate * 10) / 10, // Round to 1 decimal
        totalPoints: account.totalPoints
      });
    } catch (error) {
      console.error("Error fetching player stats:", error);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  });

  app.post("/api/test-email", async (req, res) => {
    try {
      const { email, name } = req.body;
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }
      
      const result = await sendBetaTesterWelcomeEmail(email, name);
      
      if (!result.success) {
        return res.status(500).json({ 
          success: false, 
          error: result.error,
          message: "Failed to send email" 
        });
      }
      
      res.json({ 
        success: true, 
        message: `Test email sent to ${email}`,
        data: result.data 
      });
    } catch (error: any) {
      res.status(500).json({ 
        success: false, 
        error: error.message || "Failed to send test email",
        stack: error.stack 
      });
    }
  });

  app.post("/api/send-welcome-emails-to-existing", async (req, res) => {
    try {
      console.log('Starting to send welcome emails to existing beta testers...');
      const betaTesters = await storage.getAllBetaTesters();
      console.log(`Found ${betaTesters.length} beta testers`);
      
      const results = {
        total: betaTesters.length,
        sent: 0,
        failed: 0,
        errors: [] as any[]
      };

      for (const tester of betaTesters) {
        console.log(`Sending email to ${tester.email}...`);
        try {
          const result = await sendBetaTesterWelcomeEmail(tester.email, tester.name || undefined);
          if (result.success) {
            results.sent++;
            console.log(`✓ Successfully sent email to ${tester.email}`);
          } else {
            results.failed++;
            results.errors.push({ email: tester.email, error: result.error });
            console.log(`✗ Failed to send email to ${tester.email}:`, result.error);
          }
        } catch (error: any) {
          results.failed++;
          results.errors.push({ email: tester.email, error: error.message });
          console.log(`✗ Error sending email to ${tester.email}:`, error.message);
        }
        
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      console.log(`Email sending complete: ${results.sent} sent, ${results.failed} failed`);
      res.json({
        success: true,
        message: `Sent ${results.sent} emails, ${results.failed} failed`,
        results
      });
    } catch (error: any) {
      console.error('Error in send-welcome-emails-to-existing:', error);
      res.status(500).json({
        success: false,
        error: error.message || "Failed to send welcome emails"
      });
    }
  });

  // Email broadcast endpoints
  app.post("/api/broadcast/trigger", async (req, res) => {
    try {
      const { triggerBroadcastNow } = await import("./scheduler");
      console.log("📧 Manual broadcast triggered via API");
      const result = await triggerBroadcastNow();
      res.json(result);
    } catch (error: any) {
      console.error("Error triggering broadcast:", error);
      res.status(500).json({ 
        success: false, 
        error: error.message || "Failed to trigger broadcast" 
      });
    }
  });

  app.get("/api/broadcast/status", async (req, res) => {
    try {
      const { getSchedulerStatus } = await import("./scheduler");
      const status = getSchedulerStatus();
      res.json(status);
    } catch (error: any) {
      console.error("Error getting scheduler status:", error);
      res.status(500).json({ 
        error: error.message || "Failed to get scheduler status" 
      });
    }
  });

  const httpServer = createServer(app);

  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Activity endpoint - needs access to wss for connection count
  app.get("/api/activity", async (req, res) => {
    try {
      const allGames = await storage.getAllGames();
      
      // Count players by phase (all phases are considered "active")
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
      
      res.json({
        totalActivePlayers,
        activeGames: allGames.length,
        activeConnections: wss.clients.size,
        playersByPhase,
      });
    } catch (error) {
      console.error("Error fetching activity snapshot:", error);
      res.status(500).json({ error: "Failed to fetch activity data" });
    }
  });

  wss.on('connection', (ws: WSClient) => {
    console.log('New WebSocket connection');

    ws.on('message', (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());
        handleMessage(ws, message, wss);
      } catch (error) {
        console.error('Error parsing message:', error);
        ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
      if (ws.playerId && ws.gameId) {
        handlePlayerDisconnect(ws.playerId, ws.gameId, wss);
      }
    });

    ws.send(JSON.stringify({ type: 'connected', message: 'Connected to game server' }));
  });

  function handleMessage(ws: WSClient, message: any, wss: WebSocketServer) {
    switch (message.type) {
      case 'create_game':
        handleCreateGame(ws, message, wss);
        break;
      case 'join_game':
        handleJoinGame(ws, message, wss);
        break;
      case 'send_message':
        handleSendMessage(ws, message, wss);
        break;
      case 'vote':
        handleVote(ws, message, wss);
        break;
      case 'leave_game':
        handleLeaveGame(ws, message, wss);
        break;
      case 'start_game':
        handleStartGame(ws, message, wss);
        break;
      case 'rejoin_game':
        handleRejoinGame(ws, message, wss);
        break;
      case 'consent_response':
        handleConsentResponse(ws, message, wss);
        break;
      default:
        ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
    }
  }

  function generateAvatarUrl(name: string, color: string): string {
    const colorHex = color.replace('#', '');
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${colorHex}&color=fff&size=128`;
  }

  function isValidEmail(email: string): boolean {
    // Robust email validation using regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  async function handleCreateGame(ws: WSClient, message: any, wss: WebSocketServer) {
    const { buyIn, playerName, gameMode, city, email: rawEmail, gameType, age, gender } = message;
    
    // Normalize and validate email
    const trimmedEmail = rawEmail?.trim() || "";
    const email = isValidEmail(trimmedEmail) ? trimmedEmail : "";
    
    const actualGameType = gameType || "full";
    
    // Check for existing lobby game of the same type with matching buyIn
    const allGames = await storage.getAllGames();
    const existingLobbyGame = allGames.find(g => 
      g.phase === "lobby" && 
      g.gameType === actualGameType && 
      g.gameMode === gameMode &&
      g.buyIn === buyIn &&
      g.players.length < g.maxPlayers
    );
    
    // If there's an existing lobby game, try to join it instead of creating a new one
    if (existingLobbyGame) {
      console.log(`Found existing ${actualGameType} lobby game ${existingLobbyGame.id} with buyIn ${buyIn}, attempting to join`);
      
      // Try to join the existing game
      const joinSuccess = await handleJoinGame(ws, {
        gameId: existingLobbyGame.id,
        playerName,
        city,
        email: rawEmail,
        age,
        gender
      }, wss);
      
      // If join was successful, we're done
      if (joinSuccess) {
        console.log(`Successfully joined existing ${actualGameType} lobby game ${existingLobbyGame.id}`);
        return;
      } else {
        console.log(`Failed to join game ${existingLobbyGame.id} (likely filled), creating new game`);
        // Fall through to create a new game
      }
    }
    
    // No existing lobby game found or failed to join existing game, create a new one
    console.log(`Creating new ${actualGameType} lobby game with buyIn ${buyIn}`);
    
    // Track game played for email users (no balance deduction in new system)
    if (email) {
      const playerAccount = await storage.getOrCreatePlayerAccount(email);
      await storage.updatePlayerAccount(email, {
        gamesPlayed: playerAccount.gamesPlayed + 1,
      });
    }
    
    // Get topics from web or cache
    const availableTopics = await getTopics();
    const topic = availableTopics[Math.floor(Math.random() * availableTopics.length)];
    const playerId = randomUUID();
    const color = getPlayerColor(actualGameType, gender, 0);

    const player: Player = {
      id: playerId,
      name: playerName,
      playerNumber: 1, // First player creating the game
      color,
      picture: generateAvatarUrl(playerName, color),
      city: city || "",
      email: email,
      age: age,
      gender: gender,
      isAI: false,
      status: "active",
      socketId: playerId,
      messageCount: 0,
      lastActivityTime: new Date().toISOString(),
      inactivityWarningGiven: false,
      inactivityPenaltyApplied: false,
    };

    // Pot logic: paid games always add buyIn, free games only add if player has email
    const initialPot = (gameMode === "paid" || email) ? buyIn : 0;
    
    const game = await storage.createGame({
      topic,
      roundNumber: 1,
      phase: "lobby",
      pot: initialPot,
      buyIn,
      gameMode: gameMode || "paid",
      gameType: gameType || "full",
      maxPlayers: 5,
      players: [player],
      messages: [],
      votes: {},
      meetIRLSelections: {},
      aiPlayerIds: [],
      regularAICount: 0,
      playerStats: {},
      currentTurnIndex: 0,
      behaviorAnalytics: {
        humanResponseTimes: [],
        humanMessageLengths: [],
      }
    });

    ws.playerId = playerId;
    ws.gameId = game.id;
    ws.playerName = playerName;

    connectedPlayers.add(playerId);

    ws.send(JSON.stringify({ 
      type: 'game_created', 
      game,
      playerId 
    }));

    broadcastToGame(game.id, { type: 'game_updated', game }, wss);
    
    // Broadcast activity update
    broadcastActivityUpdate(wss);

    // Notify waitlist users about the new game (async, don't block)
    (async () => {
      try {
        const waitlistEntries = await storage.getUnnotifiedWaitlist();
        if (waitlistEntries.length > 0) {
          const domain = process.env.REPLIT_DOMAINS?.split(',')[0] || 'cocktailparty.live';
          const gameUrl = `https://${domain}/game/${game.id}`;
          const emailsToNotify: string[] = [];
          
          for (const entry of waitlistEntries) {
            await sendWaitlistNotification(entry.email, entry.name, gameUrl);
            emailsToNotify.push(entry.email);
          }
          
          if (emailsToNotify.length > 0) {
            await storage.markWaitlistNotified(emailsToNotify);
            console.log(`Notified ${emailsToNotify.length} waitlist users about game ${game.id}`);
          }
        }
      } catch (error) {
        console.error('Error notifying waitlist users:', error);
      }
    })();

    // Auto-start game for solo player (1 player) or 2 players
    // 1-2 players: start after 15 seconds (giving time for more to join)
    const gameId = game.id;
    const playerCount = game.players.length; // Should be 1 for createGame
    const shouldAutoStart = game.phase === 'lobby' && 
                           (playerCount >= 1 && playerCount <= 2) &&
                           !pendingAutoStarts.has(gameId);
    
    if (shouldAutoStart) {
      pendingAutoStarts.add(gameId);
      const delay = 15000; // 15 seconds for 1-2 players
      console.log(`Auto-starting game ${gameId} with ${playerCount} player(s) after ${delay}ms`);
      
      setTimeout(async () => {
        try {
          const currentGame = await storage.getGame(gameId);
          // Only start if still in lobby
          if (currentGame && currentGame.phase === 'lobby') {
            await startGame(gameId, wss);
          }
        } finally {
          pendingAutoStarts.delete(gameId);
        }
      }, delay);
    }
  }

  async function handleJoinGame(ws: WSClient, message: any, wss: WebSocketServer): Promise<boolean> {
    const { gameId, playerName, city, email: rawEmail, originalPlayerId, age, gender } = message;
    
    // Normalize and validate email
    const trimmedEmail = rawEmail?.trim() || "";
    const email = isValidEmail(trimmedEmail) ? trimmedEmail : "";
    
    const game = await storage.getGame(gameId);

    if (!game) {
      ws.send(JSON.stringify({ type: 'error', message: 'Game not found' }));
      return false;
    }

    if (game.players.length >= game.maxPlayers) {
      ws.send(JSON.stringify({ type: 'error', message: 'Game is full' }));
      return false;
    }

    // Track game played for email users (no balance deduction in new system)
    if (email) {
      const playerAccount = await storage.getOrCreatePlayerAccount(email);
      await storage.updatePlayerAccount(email, {
        gamesPlayed: playerAccount.gamesPlayed + 1,
      });
    }

    const playerId = randomUUID();
    // For Singles games with gender, count players of same gender to determine color index
    let colorIndex = game.players.length;
    if (game.gameType === "singles" && gender) {
      const sameGenderCount = game.players.filter(p => p.gender?.toLowerCase() === gender.toLowerCase()).length;
      colorIndex = sameGenderCount;
    }
    const color = getPlayerColor(game.gameType, gender, colorIndex);
    const playerNumber = game.players.length + 1; // Assign player number based on join order

    const player: Player = {
      id: playerId,
      name: playerName,
      playerNumber,
      color,
      picture: generateAvatarUrl(playerName, color),
      city: city || "",
      email: email,
      age: age,
      gender: gender,
      isAI: false,
      status: "active",
      socketId: playerId,
      messageCount: 0,
      lastActivityTime: new Date().toISOString(),
      inactivityWarningGiven: false,
      inactivityPenaltyApplied: false,
    };

    const updatedGame = await storage.addPlayerToGame(gameId, player);
    if (!updatedGame) {
      ws.send(JSON.stringify({ type: 'error', message: 'Failed to join game' }));
      return false;
    }

    // Pot logic: paid games always add buyIn, free games only add if player has email
    const potIncrease = (game.gameMode === "paid" || email) ? updatedGame.buyIn : 0;
    const updatedWithPot = await storage.updateGame(gameId, { 
      pot: updatedGame.pot + potIncrease 
    });
    
    // If this is a second-round game, update the match record with the new player ID
    if (game.matchContext && game.matchContext.matchId && originalPlayerId) {
      const match = await storage.getMatch(game.matchContext.matchId);
      if (match) {
        // Check which original player this is and update their second-round ID
        if (match.player1Id === originalPlayerId) {
          await storage.updateMatch(match.id, { player1SecondRoundId: playerId });
          console.log(`Updated match ${match.id}: player1 second-round ID set to ${playerId}`);
        } else if (match.player2Id === originalPlayerId) {
          await storage.updateMatch(match.id, { player2SecondRoundId: playerId });
          console.log(`Updated match ${match.id}: player2 second-round ID set to ${playerId}`);
        }
        
        // If both players have joined, add AI players to fill the game
        const updatedMatch = await storage.getMatch(match.id);
        if (updatedMatch?.player1SecondRoundId && updatedMatch?.player2SecondRoundId) {
          const currentGame = await storage.getGame(gameId);
          if (currentGame) {
            const humanPlayers = currentGame.players.filter(p => !p.isAI);
            const numAIPlayers = Math.max(2, currentGame.maxPlayers - 2);
            const aiPlayers = createAIPlayers(numAIPlayers, humanPlayers, PLAYER_COLORS, currentGame.gameType);
            
            for (const aiPlayer of aiPlayers) {
              await storage.addPlayerToGame(gameId, aiPlayer);
            }
            
            console.log(`Added ${numAIPlayers} AI players to second-round game ${gameId}`);
            
            // Get updated game and broadcast
            const gameWithAI = await storage.getGame(gameId);
            if (gameWithAI) {
              broadcastToGame(gameId, { type: 'game_updated', game: gameWithAI }, wss);
            }
          }
        }
      }
    }

    ws.playerId = playerId;
    ws.gameId = gameId;
    ws.playerName = playerName;

    connectedPlayers.add(playerId);

    ws.send(JSON.stringify({ 
      type: 'joined_game', 
      game: updatedWithPot,
      playerId 
    }));

    broadcastToGame(gameId, { type: 'game_updated', game: updatedWithPot }, wss);
    
    // Broadcast activity update to all clients
    broadcastActivityUpdate(wss);
    
    // Auto-start game with varying delays based on player count
    // 1-2 players: start after 15 seconds (giving time for more to join)
    // 4+ players: start after 1 second (original behavior)
    const playerCount = updatedWithPot?.players.length || 0;
    const shouldAutoStart = updatedWithPot && 
                           updatedWithPot.phase === 'lobby' && 
                           (playerCount >= 1 && playerCount <= 2 || playerCount >= 4) &&
                           !pendingAutoStarts.has(gameId);
    
    if (shouldAutoStart) {
      pendingAutoStarts.add(gameId);
      const delay = (playerCount <= 2) ? 15000 : 1000; // 15 seconds for 1-2 players, 1 second for 4+
      console.log(`Auto-starting game ${gameId} with ${playerCount} player(s) after ${delay}ms`);
      
      setTimeout(async () => {
        try {
          const currentGame = await storage.getGame(gameId);
          // Only start if still in lobby and player count hasn't changed dramatically
          if (currentGame && currentGame.phase === 'lobby') {
            await startGame(gameId, wss);
          }
        } finally {
          pendingAutoStarts.delete(gameId);
        }
      }, delay);
    }
    
    return true; // Successfully joined the game
  }

  async function handleSendMessage(ws: WSClient, message: any, wss: WebSocketServer) {
    const { content, gameId } = message;
    
    if (!ws.playerId || !ws.playerName) {
      ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
      return;
    }

    const game = await storage.getGame(gameId);
    if (!game) {
      ws.send(JSON.stringify({ type: 'error', message: 'Game not found' }));
      return;
    }

    const player = game.players.find(p => p.id === ws.playerId);
    if (!player) {
      ws.send(JSON.stringify({ type: 'error', message: 'Player not in game' }));
      return;
    }

    if (!player.isAI && game.phase === 'chat') {
      const currentTime = Date.now();
      const messageLength = content.trim().split(/\s+/).length;
      
      if (game.behaviorAnalytics.lastMessageTime) {
        const lastMessageTime = new Date(game.behaviorAnalytics.lastMessageTime).getTime();
        const responseTime = currentTime - lastMessageTime;
        
        await storage.updateGame(gameId, {
          behaviorAnalytics: {
            ...game.behaviorAnalytics,
            humanResponseTimes: [...game.behaviorAnalytics.humanResponseTimes, responseTime],
            humanMessageLengths: [...game.behaviorAnalytics.humanMessageLengths, messageLength],
            lastMessageTime: new Date().toISOString()
          }
        });
      } else {
        await storage.updateGame(gameId, {
          behaviorAnalytics: {
            ...game.behaviorAnalytics,
            humanMessageLengths: [...game.behaviorAnalytics.humanMessageLengths, messageLength],
            lastMessageTime: new Date().toISOString()
          }
        });
      }
    }

    const chatMessage: Message = {
      id: randomUUID(),
      playerId: player.id,
      playerName: player.name,
      playerColor: player.color,
      content,
      timestamp: new Date().toISOString(),
      isHost: false
    };

    let updatedGame = await storage.addMessageToGame(gameId, chatMessage);
    
    // Update player activity tracking
    if (updatedGame && !player.isAI) {
      const updatedPlayers = updatedGame.players.map(p => 
        p.id === player.id 
          ? { ...p, messageCount: (p.messageCount || 0) + 1, lastActivityTime: new Date().toISOString(), inactivityWarningGiven: false } 
          : p
      );
      updatedGame = await storage.updateGame(gameId, { players: updatedPlayers }) || updatedGame;
    }
    
    if (updatedGame) {
      broadcastToGame(gameId, { 
        type: 'new_message', 
        message: chatMessage,
        game: updatedGame 
      }, wss);
    }
  }

  async function handleVote(ws: WSClient, message: any, wss: WebSocketServer) {
    const { gameId, votedForIds, meetIRLSelections } = message;
    
    console.log(`Vote received from playerId: ${ws.playerId}, gameId: ${gameId}, votedForIds:`, votedForIds);
    
    if (!ws.playerId) {
      console.log('Vote rejected: player not authenticated');
      ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
      return;
    }

    // Allow 0, 1, or 2 votes per player
    if (!Array.isArray(votedForIds) || votedForIds.length > 2) {
      console.log(`Vote rejected: must vote for 0-2 players, received ${votedForIds?.length || 0}`);
      ws.send(JSON.stringify({ type: 'error', message: 'You can vote for up to 2 players' }));
      return;
    }

    let updatedGame = await storage.addVoteToGame(gameId, ws.playerId, votedForIds);
    console.log(`Vote added to game. Updated votes:`, updatedGame?.votes);
    
    if (updatedGame && meetIRLSelections && Array.isArray(meetIRLSelections)) {
      updatedGame = await storage.addMeetIRLSelections(gameId, ws.playerId, meetIRLSelections);
    }
    
    if (updatedGame) {
      broadcastToGame(gameId, { type: 'game_updated', game: updatedGame }, wss);
      
      const humanPlayers = updatedGame.players.filter(p => p.status === "active" && !p.isAI);
      const humanVotes = Object.keys(updatedGame.votes).filter(voterId => {
        const voter = updatedGame.players.find(p => p.id === voterId);
        return voter && !voter.isAI; // Check if voter is a real human, not a bot
      });
      
      console.log(`Human votes: ${humanVotes.length} / ${humanPlayers.length}`);
      
      await checkVotingCompletion(gameId, wss);
    } else {
      console.log('Vote failed: updatedGame is undefined');
    }
  }

  async function handleConsentResponse(ws: WSClient, message: any, wss: WebSocketServer) {
    const { matchId, consent } = message;
    
    if (!ws.playerId) {
      ws.send(JSON.stringify({ type: 'error', message: 'Not authenticated' }));
      return;
    }

    await processConsent(matchId, ws.playerId, consent);
  }

  async function handleLeaveGame(ws: WSClient, message: any, wss: WebSocketServer) {
    const { gameId } = message;
    if (ws.playerId) {
      connectedPlayers.delete(ws.playerId);
      const game = await storage.getGame(gameId);
      if (game) {
        const updatedGame = await storage.removePlayerFromGame(gameId, ws.playerId);
        if (updatedGame) {
          if (updatedGame.players.length === 0) {
            await storage.deleteGame(gameId);
          } else {
            broadcastToGame(gameId, { type: 'game_updated', game: updatedGame }, wss);
          }
          // Broadcast activity update
          broadcastActivityUpdate(wss);
        }
      }
    }
  }

  const connectedPlayers = new Set<string>();

  async function handlePlayerDisconnect(playerId: string, gameId: string, wss: WebSocketServer) {
    const game = await storage.getGame(gameId);
    if (!game) return;

    const player = game.players.find(p => p.id === playerId);
    if (!player || player.isAI) return;

    connectedPlayers.delete(playerId);

    if (game.phase === "lobby") {
      const updatedGame = await storage.removePlayerFromGame(gameId, playerId);
      if (updatedGame) {
        if (updatedGame.players.length === 0) {
          await storage.deleteGame(gameId);
        } else {
          broadcastToGame(gameId, { type: 'game_updated', game: updatedGame }, wss);
        }
        // Broadcast activity update
        broadcastActivityUpdate(wss);
      }
    }
  }

  async function handleStartGame(ws: WSClient, message: any, wss: WebSocketServer) {
    const { gameId } = message;
    const game = await storage.getGame(gameId);
    
    if (!game) {
      ws.send(JSON.stringify({ type: 'error', message: 'Game not found' }));
      return;
    }

    if (game.players.length < 4) {
      ws.send(JSON.stringify({ type: 'error', message: 'Need at least 4 players to start' }));
      return;
    }

    startGame(gameId, wss);
  }

  async function handleRejoinGame(ws: WSClient, message: any, wss: WebSocketServer) {
    const { gameId, playerId } = message;
    const game = await storage.getGame(gameId);

    if (!game) {
      ws.send(JSON.stringify({ type: 'error', message: 'Game not found' }));
      return;
    }

    const player = game.players.find(p => p.id === playerId);
    if (!player) {
      ws.send(JSON.stringify({ type: 'error', message: 'Player not found in game' }));
      return;
    }

    connectedPlayers.add(playerId);

    ws.playerId = playerId;
    ws.gameId = gameId;
    ws.playerName = player.name;

    ws.send(JSON.stringify({ 
      type: 'rejoined_game', 
      game,
      playerId 
    }));

    broadcastToGame(gameId, { type: 'game_updated', game }, wss);

    console.log(`Player ${player.name} rejoined game ${gameId}`);
  }

  function broadcastToGame(gameId: string, message: any, wss: WebSocketServer) {
    wss.clients.forEach((client) => {
      const wsClient = client as WSClient;
      if (wsClient.gameId === gameId && wsClient.readyState === WebSocket.OPEN) {
        wsClient.send(JSON.stringify(message));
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
      wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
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

  return httpServer;
}
