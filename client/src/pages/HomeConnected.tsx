import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Users, DollarSign, Clock, Sparkles } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { useWebSocketContext } from "@/contexts/WebSocketContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import heroImage from "@assets/stock_images/cocktail_party_peopl_f48f34b2.jpg";
import type { Game } from "@shared/schema";

export default function HomeConnected() {
  const [, setLocation] = useLocation();
  const [playerName, setPlayerName] = useState("");
  const [playerCity, setPlayerCity] = useState("");
  const [playerEmail, setPlayerEmail] = useState("");
  const [selectedBuyIn, setSelectedBuyIn] = useState(5);
  const [gameMode, setGameMode] = useState<"free" | "paid">("free");
  const [betaEmail, setBetaEmail] = useState("");
  const [betaName, setBetaName] = useState("");
  const { createGame, joinGame, game, isConnected } = useWebSocketContext();
  const { toast } = useToast();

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
    if (playerName.trim() && playerCity.trim() && playerEmail.trim()) {
      const buyIn = gameMode === "free" ? 100 : selectedBuyIn;
      createGame(playerName, buyIn, gameMode, playerCity, playerEmail);
    }
  };

  const handleJoinGame = (gameId: string) => {
    if (playerName.trim() && playerCity.trim() && playerEmail.trim()) {
      joinGame(gameId, playerName, playerCity, playerEmail);
    }
  };

  const betaTesterMutation = useMutation({
    mutationFn: async (data: { email: string; name?: string }) => {
      const res = await apiRequest("POST", "/api/beta-testers", data);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "Welcome, Founding Player!",
        description: "Thank you for joining the Founders Beta. You'll receive your Founders Token details soon.",
      });
      setBetaEmail("");
      setBetaName("");
    },
    onError: (error: any) => {
      if (error.message?.includes("already registered")) {
        toast({
          title: "Already registered",
          description: "This email is already in our beta tester list.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to register. Please try again.",
          variant: "destructive",
        });
      }
    },
  });

  const handleBetaSignup = () => {
    if (betaEmail.trim()) {
      betaTesterMutation.mutate({
        email: betaEmail.trim(),
        name: betaName.trim() || undefined,
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-display font-bold text-foreground">COCKTAIL PARTY</h1>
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
              COCKTAIL PARTY
            </h2>
            <p className="text-xl text-white/90 mb-8 max-w-2xl">
              Can you spot the AI? Join the ultimate social deduction game!
            </p>
          </div>
        </div>

        <Card className="mb-8 bg-gradient-to-br from-primary/10 to-chart-3/10 border-primary/30">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <h3 className="text-2xl font-bold text-foreground text-center">
                  Become a Founding Player of COCKTAIL PARTY
                </h3>
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <div className="text-center text-muted-foreground max-w-2xl mx-auto space-y-3">
                <p>
                  We're inviting a limited number of early testers to help us shape the world's most unpredictable social game.
                </p>
                <p>
                  Join our Founders Beta and earn <span className="font-semibold text-foreground">Founders Tokens</span> — digital collectibles that mark your place in our origin story. Founders Tokens are our way of saying thank you to the earliest voices who help us test, break, and build COCKTAIL PARTY.
                </p>
                <p>
                  And when we open our community equity offering under U.S. Regulation Crowdfunding, <span className="font-semibold text-foreground">Founders Token holders will get first access</span> and exclusive early invitations to invest and own a piece of the movement they helped start.
                </p>
                <p className="font-medium text-foreground">
                  This is your chance to play early, influence the game, and help create the next cultural phenomenon.
                </p>
              </div>
              <div className="space-y-3 max-w-lg mx-auto pt-2">
                <h4 className="text-center font-semibold text-foreground">Join the Founders Beta</h4>
                <div className="flex flex-col gap-3">
                  <Input
                    type="email"
                    placeholder="Email"
                    value={betaEmail}
                    onChange={(e) => setBetaEmail(e.target.value)}
                    className="w-full"
                    data-testid="input-beta-email"
                  />
                  <Input
                    placeholder="Name (optional)"
                    value={betaName}
                    onChange={(e) => setBetaName(e.target.value)}
                    className="w-full"
                    data-testid="input-beta-name"
                  />
                  <Button 
                    onClick={handleBetaSignup}
                    disabled={!betaEmail.trim() || betaTesterMutation.isPending}
                    className="w-full"
                    data-testid="button-beta-signup"
                  >
                    {betaTesterMutation.isPending ? "Joining..." : "Join"}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  By joining, you agree to our Founders Terms.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="font-display">Create or Join a Game</CardTitle>
            <CardDescription>
              Play for free with 100 points - no money required!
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
              <Input
                placeholder="Your city"
                value={playerCity}
                onChange={(e) => setPlayerCity(e.target.value)}
                className="flex-1"
                data-testid="input-player-city"
              />
              <Input
                type="email"
                placeholder="Your email (for match notifications)"
                value={playerEmail}
                onChange={(e) => setPlayerEmail(e.target.value)}
                className="flex-1"
                data-testid="input-player-email"
              />
              <Button 
                size="lg" 
                onClick={handleCreateGame}
                disabled={!playerName.trim() || !playerCity.trim() || !playerEmail.trim() || !isConnected}
                data-testid="button-create-game"
                className="w-full"
              >
                Create Free Game
              </Button>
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
                      disabled={!playerName.trim() || !playerCity.trim() || !playerEmail.trim() || !isConnected || activeGame.players.length >= activeGame.maxPlayers}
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
