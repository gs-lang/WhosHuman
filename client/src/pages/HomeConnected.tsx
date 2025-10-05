import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Users, DollarSign, Clock } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { useWebSocketContext } from "@/contexts/WebSocketContext";
import { useQuery } from "@tanstack/react-query";
import heroImage from "@assets/generated_images/Mystery_chat_game_hero_1f8437a0.png";
import type { Game } from "@shared/schema";

export default function HomeConnected() {
  const [, setLocation] = useLocation();
  const [playerName, setPlayerName] = useState("");
  const [selectedBuyIn, setSelectedBuyIn] = useState(5);
  const [gameMode, setGameMode] = useState<"free" | "paid">("paid");
  const { createGame, joinGame, game, isConnected } = useWebSocketContext();

  const { data: activeGames = [] } = useQuery<Game[]>({
    queryKey: ["/api/games"],
    refetchInterval: 3000,
  });

  useEffect(() => {
    if (game) {
      if (game.phase === "lobby") {
        setLocation(`/game/${game.id}`);
      } else if (game.phase === "chat") {
        setLocation(`/game/${game.id}`);
      } else if (game.phase === "voting") {
        setLocation(`/vote/${game.id}`);
      } else if (game.phase === "results") {
        setLocation(`/results/${game.id}`);
      }
    }
  }, [game, setLocation]);

  const handleCreateGame = () => {
    if (playerName.trim()) {
      const buyIn = gameMode === "free" ? 100 : selectedBuyIn;
      createGame(playerName, buyIn, gameMode);
    }
  };

  const handleJoinGame = (gameId: string) => {
    if (playerName.trim()) {
      joinGame(gameId, playerName);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-display font-bold text-foreground">Who's Human?</h1>
            <Badge variant="secondary" className="bg-primary/20 text-primary border-primary">
              BETA
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            {isConnected ? (
              <Badge variant="outline" className="bg-chart-3/20 text-chart-3 border-chart-3">
                Connected
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-destructive/20 text-destructive border-destructive">
                Disconnected
              </Badge>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <div
          className="relative w-full h-96 rounded-lg overflow-hidden mb-8"
          style={{
            backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url(${heroImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
            <h2 className="text-4xl md:text-6xl font-display font-bold text-white mb-4">
              Who's Human?
            </h2>
            <p className="text-xl text-white/90 mb-8 max-w-2xl">
              Can you spot the AI? Join the ultimate social deduction game and win the pot!
            </p>
          </div>
        </div>

        <Card className="mb-8 bg-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="text-center space-y-2">
              <h3 className="text-lg font-semibold text-foreground">
                Thank you for testing our beta! 🎮
              </h3>
              <p className="text-muted-foreground">
                We appreciate your help in testing "Who's Human?" 
                Please note: <span className="font-semibold text-foreground">betting options are not currently live</span>. 
                Feel free to play free games to try out the experience!
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="font-display">Create or Join a Game</CardTitle>
            <CardDescription>
              {gameMode === "free" 
                ? "Play for free with 100 points - no money required!" 
                : "Enter your name and select buy-in to start playing"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <Input
                placeholder="Your name"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="flex-1"
                data-testid="input-player-name"
              />
              <div className="flex gap-2">
                <Button
                  variant={gameMode === "free" ? "default" : "outline"}
                  onClick={() => setGameMode("free")}
                  data-testid="button-gamemode-free"
                  className="flex-1"
                >
                  Free (100 pts)
                </Button>
                <Button
                  variant={gameMode === "paid" ? "default" : "outline"}
                  onClick={() => setGameMode("paid")}
                  data-testid="button-gamemode-paid"
                  className="flex-1"
                >
                  Paid Game
                </Button>
              </div>
              {gameMode === "paid" && (
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex gap-2 flex-1">
                    {[1, 3, 5].map((amount) => (
                      <Button
                        key={amount}
                        variant={selectedBuyIn === amount ? "default" : "outline"}
                        onClick={() => setSelectedBuyIn(amount)}
                        data-testid={`button-buyin-${amount}`}
                        className="flex-1"
                      >
                        ${amount}
                      </Button>
                    ))}
                  </div>
                  <Button 
                    size="lg" 
                    onClick={handleCreateGame}
                    disabled={!playerName.trim() || !isConnected}
                    data-testid="button-create-game"
                    className="md:w-auto"
                  >
                    Create Game
                  </Button>
                </div>
              )}
              {gameMode === "free" && (
                <Button 
                  size="lg" 
                  onClick={handleCreateGame}
                  disabled={!playerName.trim() || !isConnected}
                  data-testid="button-create-game"
                  className="w-full"
                >
                  Create Free Game
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <div>
          <h3 className="text-2xl font-display font-bold mb-4">Active Games</h3>
          {activeGames.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No active games. Create one to get started!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeGames.map((activeGame) => (
                <Card key={activeGame.id} className="hover-elevate" data-testid={`card-game-${activeGame.id}`}>
                  <CardHeader className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg leading-tight">{activeGame.topic}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-muted-foreground" />
                        <span className="text-foreground font-medium">
                          {activeGame.players.length}/{activeGame.maxPlayers}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <DollarSign className="w-4 h-4 text-chart-3" />
                        <span className="font-bold text-foreground">
                          {activeGame.gameMode === "free" 
                            ? `${Math.round(activeGame.pot)} pts` 
                            : `$${activeGame.pot.toFixed(2)}`}
                        </span>
                      </div>
                    </div>
                    <Button 
                      className="w-full" 
                      onClick={() => handleJoinGame(activeGame.id)}
                      disabled={!playerName.trim() || !isConnected || activeGame.players.length >= activeGame.maxPlayers}
                      data-testid={`button-join-${activeGame.id}`}
                    >
                      {activeGame.players.length >= activeGame.maxPlayers ? "Full" : "Join Game"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
