import { useEffect, useRef, useState } from "react";
import type { Game } from "@shared/schema";

interface WebSocketMessage {
  type: string;
  [key: string]: any;
}

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const [game, setGame] = useState<Game | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket connected");
      setIsConnected(true);
    };

    ws.onmessage = (event) => {
      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        console.log("Received message:", message);

        switch (message.type) {
          case "game_created":
          case "joined_game":
            setGame(message.game);
            setPlayerId(message.playerId);
            break;
          case "game_updated":
            setGame(message.game);
            break;
          case "new_message":
            setGame(message.game);
            break;
          case "game_results":
            setGame(message.game);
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
    };

    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, []);

  const createGame = (playerName: string, buyIn: number) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "create_game",
        playerName,
        buyIn
      }));
    }
  };

  const joinGame = (gameId: string, playerName: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "join_game",
        gameId,
        playerName
      }));
    }
  };

  const sendMessage = (content: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && game) {
      wsRef.current.send(JSON.stringify({
        type: "send_message",
        gameId: game.id,
        content
      }));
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

  const vote = (votedForId: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && game) {
      wsRef.current.send(JSON.stringify({
        type: "vote",
        gameId: game.id,
        votedForId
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

  return {
    isConnected,
    game,
    playerId,
    createGame,
    joinGame,
    sendMessage,
    startGame,
    vote,
    leaveGame
  };
}
