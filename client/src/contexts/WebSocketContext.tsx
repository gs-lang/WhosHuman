import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import type { Game } from "@shared/schema";
import { toast } from "@/hooks/use-toast";

interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

interface ConsentRequest {
  matchId: string;
  otherPlayerName: string;
}

interface WebSocketContextType {
  isConnected: boolean;
  game: Game | null;
  playerId: string | null;
  consentRequest: ConsentRequest | null;
  aiTyping: { playerName: string; playerId: string } | null;
  inactivityCountdown: number | null;
  createGame: (playerName: string, buyIn: number, gameMode: "free" | "paid", city: string, email: string, gameType?: "full" | "anonymous" | "singles", age?: number, gender?: string) => void;
  joinGame: (gameId: string, playerName: string, city: string, email: string, age?: number, gender?: string) => void;
  sendMessage: (content: string) => void;
  startGame: () => void;
  vote: (votedForIds: string[], meetIRLSelections?: string[]) => void;
  leaveGame: () => void;
  sendConsentResponse: (matchId: string, consent: 'yes' | 'no') => void;
}

const WebSocketContext = createContext<WebSocketContextType | null>(null);

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [game, setGame] = useState<Game | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [consentRequest, setConsentRequest] = useState<ConsentRequest | null>(null);
  const [aiTyping, setAiTyping] = useState<{ playerName: string; playerId: string } | null>(null);
  const [inactivityCountdown, setInactivityCountdown] = useState<number | null>(null);
  const [originalPlayerIdForSecondRound, setOriginalPlayerIdForSecondRound] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const gameRef = useRef<Game | null>(null);
  const playerIdRef = useRef<string | null>(null);

  useEffect(() => {
    gameRef.current = game;
    playerIdRef.current = playerId;
  }, [game, playerId]);

  const connect = () => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket connected");
      setIsConnected(true);
      setIsReconnecting(false);
      
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }

      if (gameRef.current && playerIdRef.current) {
        console.log("Rejoining game:", gameRef.current.id);
        ws.send(JSON.stringify({
          type: "rejoin_game",
          gameId: gameRef.current.id,
          playerId: playerIdRef.current
        }));
      }
    };

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        console.log("Received message:", message);

        switch (message.type) {
          case "game_created":
          case "joined_game":
          case "rejoined_game":
            setGame(message.game);
            setPlayerId(message.playerId);
            setIsReconnecting(false);
            // Clear originalPlayerId when joining a game normally
            if (message.type === "joined_game") {
              setOriginalPlayerIdForSecondRound(null);
            }
            break;
          case "game_updated":
            setGame(message.game);
            break;
          case "new_message":
            setGame(message.game);
            setAiTyping(null);
            break;
          case "ai_typing":
            setAiTyping({
              playerName: message.playerName,
              playerId: message.playerId
            });
            break;
          case "game_results":
            setGame(message.game);
            setAiTyping(null);
            break;
          case "second_round_created":
            // Store the original player ID for use when joining the second-round game
            setOriginalPlayerIdForSecondRound(message.originalPlayerId);
            console.log("Second round created, stored originalPlayerId:", message.originalPlayerId);
            break;
          case "consent_request":
            setConsentRequest({
              matchId: message.matchId,
              otherPlayerName: message.otherPlayerName
            });
            break;
          case "inactivity_warning":
            console.log("[TOAST] Rendering inactivity warning toast:", message.message);
            setInactivityCountdown(message.secondsRemaining);
            toast({
              title: "⚠️ Activity Warning",
              description: message.message,
              variant: "destructive",
              duration: 30000,
            });
            console.log("[TOAST] Toast function called for warning");
            break;
          case "inactivity_countdown":
            // Update countdown state (this will trigger UI updates in the game page)
            setInactivityCountdown(message.secondsRemaining);
            break;
          case "inactivity_penalty":
            console.log("[TOAST] Rendering inactivity penalty toast:", message.message);
            setInactivityCountdown(null);
            toast({
              title: "❌ Points Deducted",
              description: message.message,
              variant: "destructive",
              duration: 10000,
            });
            console.log("[TOAST] Toast function called for penalty");
            break;
          case "error":
            console.error("WebSocket error:", message.message);
            break;
        }
      } catch (error) {
        console.error("Error parsing WebSocket message:", error);
      }
    };

    ws.onclose = () => {
      console.log("WebSocket disconnected");
      setIsConnected(false);
      setIsReconnecting(true);
      
      reconnectTimeoutRef.current = setTimeout(() => {
        console.log("Attempting to reconnect...");
        connect();
      }, 3000);
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
    };
  };

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.close();
      }
    };
  }, []);

  const createGame = (playerName: string, buyIn: number, gameMode: "free" | "paid", city: string, email: string, gameType: "full" | "anonymous" | "singles" = "full", age?: number, gender?: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "create_game",
        playerName,
        buyIn,
        gameMode,
        city,
        email: email || undefined,
        gameType,
        age,
        gender
      }));
    }
  };

  const joinGame = (gameId: string, playerName: string, city: string, email: string, age?: number, gender?: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      const joinMessage: any = {
        type: "join_game",
        gameId,
        playerName,
        city,
        email: email || undefined,
        age,
        gender
      };
      
      // If we have an original player ID from a second-round notification, include it
      if (originalPlayerIdForSecondRound) {
        joinMessage.originalPlayerId = originalPlayerIdForSecondRound;
        console.log("Joining second-round game with originalPlayerId:", originalPlayerIdForSecondRound);
      }
      
      wsRef.current.send(JSON.stringify(joinMessage));
    }
  };

  const sendMessage = (content: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && game) {
      wsRef.current.send(JSON.stringify({
        type: "send_message",
        gameId: game.id,
        content
      }));
      // Clear inactivity countdown when player sends a message
      setInactivityCountdown(null);
    }
  };

  const startGame = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN && game) {
      wsRef.current.send(JSON.stringify({
        type: "start_game",
        gameId: game.id
      }));
    }
  };

  const vote = (votedForIds: string[], meetIRLSelections?: string[]) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && game) {
      wsRef.current.send(JSON.stringify({
        type: "vote",
        gameId: game.id,
        votedForIds,
        meetIRLSelections: meetIRLSelections || []
      }));
    }
  };

  const leaveGame = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN && game) {
      wsRef.current.send(JSON.stringify({
        type: "leave_game",
        gameId: game.id
      }));
      setGame(null);
      setPlayerId(null);
    }
  };

  const sendConsentResponse = (matchId: string, consent: 'yes' | 'no') => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "consent_response",
        matchId,
        consent
      }));
      // Clear the consent request after responding
      setConsentRequest(null);
    }
  };

  const value: WebSocketContextType = {
    isConnected: isConnected && !isReconnecting,
    game,
    playerId,
    consentRequest,
    aiTyping,
    inactivityCountdown,
    createGame,
    joinGame,
    sendMessage,
    startGame,
    vote,
    leaveGame,
    sendConsentResponse
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocketContext() {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error("useWebSocketContext must be used within WebSocketProvider");
  }
  return context;
}
