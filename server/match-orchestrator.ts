import { storage } from './storage';
import type { Game, Player } from '@shared/schema';
import { randomUUID } from 'crypto';
import { createAIPlayers } from './ai-player';
import type { WebSocketServer } from 'ws';

const PLAYER_COLORS = [
  "#FF6B6B", "#4ECDC4", "#45B7D1", "#FFA07A", "#98D8C8",
  "#F7DC6F", "#BB8FCE", "#85C1E2", "#F8B739", "#52BE80"
];

export async function handleFirstRoundMatches(game: Game, wss: WebSocketServer): Promise<void> {
  const mutualMatches = detectMutualMatches(game);
  
  for (const [player1, player2] of mutualMatches) {
    console.log(`First round match found: ${player1.name} and ${player2.name}`);
    
    // Check if match already exists
    const existingMatch = await storage.getMatchByPlayers(player1.id, player2.id);
    if (existingMatch) {
      console.log(`Match already exists for ${player1.name} and ${player2.name}`);
      continue;
    }
    
    // Create match record
    const match = await storage.createMatch({
      player1Id: player1.id,
      player2Id: player2.id,
      player1Name: player1.name,
      player2Name: player2.name,
      player1Email: player1.email,
      player2Email: player2.email,
      firstGameId: game.id,
      matchStatus: 'first_match',
    });
    
    // Create second round game
    await createSecondRoundGame(match, game, player1, player2, wss);
  }
}

export async function handleSecondRoundResults(game: Game, wss: WebSocketServer): Promise<void> {
  if (!game.matchContext || game.matchContext.phase !== 'second_round') {
    return;
  }
  
  const match = await storage.getMatch(game.matchContext.matchId);
  if (!match) return;
  
  // Check if they matched again
  const player1 = game.players.find(p => p.id === match.player1Id);
  const player2 = game.players.find(p => p.id === match.player2Id);
  
  if (!player1 || !player2) return;
  
  const player1Selections = game.meetIRLSelections[player1.id] || [];
  const player2Selections = game.meetIRLSelections[player2.id] || [];
  
  const matchedAgain = player1Selections.includes(player2.id) && player2Selections.includes(player1.id);
  
  if (matchedAgain) {
    console.log(`Second round match confirmed: ${player1.name} and ${player2.name}`);
    
    // Update match status
    await storage.updateMatch(match.id, {
      matchStatus: 'second_match',
      secondGameId: game.id,
    });
    
    // Send consent requests to both players
    await requestConsent(match, player1, player2, wss);
  } else {
    console.log(`No second round match: ${player1.name} and ${player2.name} did not select each other again`);
    // Could update match status to "expired" or similar
  }
}

async function createSecondRoundGame(
  match: any,
  originalGame: Game,
  player1: Player,
  player2: Player,
  wss: WebSocketServer
): Promise<void> {
  // Create a new game with the matched players
  const newGame = await storage.createGame({
    topic: originalGame.topic,
    roundNumber: 2,
    phase: 'lobby',
    pot: originalGame.pot,
    buyIn: originalGame.buyIn,
    gameMode: originalGame.gameMode,
    maxPlayers: originalGame.maxPlayers,
    players: [],
    messages: [],
    votes: {},
    meetIRLSelections: {},
    aiPlayerIds: [],
    currentTurnIndex: 0,
    behaviorAnalytics: {
      humanResponseTimes: [],
      humanMessageLengths: [],
    },
    matchContext: {
      matchId: match.id,
      phase: 'second_round',
      targetPlayerId: player1.id, // Store for both players to reference
    },
  });
  
  // Add the matched players to the new game
  const newPlayer1 = {
    ...player1,
    id: randomUUID(), // New ID for new game
    status: 'active' as const,
    socketId: undefined,
  };
  
  const newPlayer2 = {
    ...player2,
    id: randomUUID(), // New ID for new game
    status: 'active' as const,
    socketId: undefined,
  };
  
  await storage.addPlayerToGame(newGame.id, newPlayer1);
  await storage.addPlayerToGame(newGame.id, newPlayer2);
  
  // Add AI players to fill the game
  const numAIPlayers = Math.max(2, originalGame.maxPlayers - 2); // At least 2 AI players
  const currentPlayers = [newPlayer1, newPlayer2];
  const aiPlayers = createAIPlayers(numAIPlayers, currentPlayers, PLAYER_COLORS);
  
  for (const aiPlayer of aiPlayers) {
    await storage.addPlayerToGame(newGame.id, aiPlayer);
  }
  
  // Update match with second game ID
  await storage.updateMatch(match.id, {
    matchStatus: 'second_round_pending',
    secondGameId: newGame.id,
  });
  
  console.log(`Created second round game ${newGame.id} for match ${match.id}`);
  
  // Notify both players about the new game
  notifyPlayersAboutSecondRound(player1, player2, newGame.id, wss);
}

export async function handleSecondRoundResults(game: Game, wss: WebSocketServer): Promise<void> {
  // Find the original match this second round game is for
  if (!game.matchContext || !game.matchContext.matchId) {
    console.log('No match context found for second round game');
    return;
  }
  
  const match = await storage.getMatch(game.matchContext.matchId);
  if (!match || match.matchStatus !== 'second_round_pending') {
    console.log('Match not found or not in second_round_pending state');
    return;
  }
  
  // Check if the two players selected each other again
  const player1 = game.players.find(p => p.name === match.player1Name);
  const player2 = game.players.find(p => p.name === match.player2Name);
  
  if (!player1 || !player2) {
    console.log('Could not find matched players in second round game');
    return;
  }
  
  // Check if they selected each other again
  const player1Selections = game.meetIRLSelections[player1.id] || [];
  const player2Selections = game.meetIRLSelections[player2.id] || [];
  
  const secondMatch = player1Selections.includes(player2.id) && player2Selections.includes(player1.id);
  
  if (secondMatch) {
    console.log(`Second match confirmed: ${player1.name} and ${player2.name}`);
    
    // Update match status to second_match
    await storage.updateMatch(match.id, {
      matchStatus: 'second_match',
    });
    
    // Request consent from both players
    await requestConsent(match, player1, player2, wss);
  } else {
    console.log(`No second match: ${player1.name} and ${player2.name} did not select each other again`);
    // Match expires - no further action needed
  }
}

function detectMutualMatches(game: Game): Array<[Player, Player]> {
  const matches: Array<[Player, Player]> = [];
  const processedPairs = new Set<string>();

  for (const [voterId, selectedPlayerIds] of Object.entries(game.meetIRLSelections)) {
    const voter = game.players.find(p => p.id === voterId);
    if (!voter || voter.isAI) continue;

    for (const selectedId of selectedPlayerIds) {
      const selected = game.players.find(p => p.id === selectedId);
      if (!selected || selected.isAI) continue;

      const selectedPlayerSelections = game.meetIRLSelections[selectedId] || [];
      if (selectedPlayerSelections.includes(voterId)) {
        const pairKey = [voterId, selectedId].sort().join('-');
        if (!processedPairs.has(pairKey)) {
          matches.push([voter, selected]);
          processedPairs.add(pairKey);
        }
      }
    }
  }

  return matches;
}

async function requestConsent(
  match: any,
  player1: Player,
  player2: Player,
  wss: WebSocketServer
): Promise<void> {
  // Update match status to consent_pending
  await storage.updateMatch(match.id, {
    matchStatus: 'consent_pending',
  });
  
  // Send consent requests via WebSocket
  wss.clients.forEach((client: any) => {
    if (client.playerId === player1.id || client.playerId === player2.id) {
      client.send(JSON.stringify({
        type: 'consent_request',
        matchId: match.id,
        otherPlayerName: client.playerId === player1.id ? player2.name : player1.name,
      }));
    }
  });
}

function notifyPlayersAboutSecondRound(
  player1: Player,
  player2: Player,
  newGameId: string,
  wss: WebSocketServer
): void {
  wss.clients.forEach((client: any) => {
    if (client.playerId === player1.id || client.playerId === player2.id) {
      client.send(JSON.stringify({
        type: 'second_round_created',
        gameId: newGameId,
        message: 'You matched! Join your second round game.',
      }));
    }
  });
}

export async function handleConsentResponse(
  matchId: string,
  playerId: string,
  consent: 'yes' | 'no'
): Promise<void> {
  const match = await storage.getMatch(matchId);
  if (!match || match.matchStatus !== 'consent_pending') {
    return;
  }
  
  // Update consent for the appropriate player
  if (match.player1Id === playerId) {
    await storage.updateMatch(matchId, { consentPlayer1: consent });
  } else if (match.player2Id === playerId) {
    await storage.updateMatch(matchId, { consentPlayer2: consent });
  }
  
  // Check if both have consented
  const updatedMatch = await storage.getMatch(matchId);
  if (!updatedMatch) return;
  
  if (updatedMatch.consentPlayer1 === 'yes' && updatedMatch.consentPlayer2 === 'yes') {
    // Both consented - send email
    await storage.updateMatch(matchId, { matchStatus: 'connected' });
    
    const { sendMatchNotificationEmail } = await import('./email');
    const player1 = {
      id: updatedMatch.player1Id,
      name: updatedMatch.player1Name,
      email: updatedMatch.player1Email,
    } as Player;
    
    const player2 = {
      id: updatedMatch.player2Id,
      name: updatedMatch.player2Name,
      email: updatedMatch.player2Email,
    } as Player;
    
    console.log(`Both players consented - sending match email for ${player1.name} and ${player2.name}`);
    await sendMatchNotificationEmail(player1, player2);
  } else if (updatedMatch.consentPlayer1 === 'no' || updatedMatch.consentPlayer2 === 'no') {
    // At least one declined - no email
    console.log(`Consent declined for match ${matchId}`);
  }
}
