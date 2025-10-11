import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Users, DollarSign, Clock, Sparkles } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import OnboardingTutorial from "@/components/OnboardingTutorial";
import { useWebSocketContext } from "@/contexts/WebSocketContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import heroImage from "@assets/stock_images/cocktail_party_peopl_f48f34b2.jpg";
import type { Game, PlayerAccount } from "@shared/schema";

export default function HomeConnected() {
  const [, setLocation] = useLocation();
  const [playerName, setPlayerName] = useState("");
  const [playerCity, setPlayerCity] = useState("");
  const [playerEmail, setPlayerEmail] = useState("");
  const [selectedBuyIn, setSelectedBuyIn] = useState(5);
  const [gameMode, setGameMode] = useState<"free" | "paid">("free");
  const [betaEmail, setBetaEmail] = useState("");
  const [betaName, setBetaName] = useState("");
  const [termsDialogOpen, setTermsDialogOpen] = useState(false);
  const { createGame, joinGame, game, isConnected } = useWebSocketContext();
  const { toast } = useToast();
  const matchmakingAttemptRef = useRef(0);
  const maxMatchmakingAttempts = 3;
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const gameIdRef = useRef<string | null>(null);

  useEffect(() => {
    const savedBetaEmail = localStorage.getItem("betaEmail");
    const savedPlayerEmail = localStorage.getItem("playerEmail");
    
    if (savedBetaEmail && !playerEmail) {
      setPlayerEmail(savedBetaEmail);
    } else if (savedPlayerEmail && !playerEmail) {
      setPlayerEmail(savedPlayerEmail);
    }
  }, []);

  useEffect(() => {
    if (playerEmail) {
      localStorage.setItem("playerEmail", playerEmail);
    }
  }, [playerEmail]);

  // Track game changes and cancel retry when join succeeds
  useEffect(() => {
    gameIdRef.current = game?.id || null;
    
    // If we successfully joined a game, cancel any pending retries
    if (game?.id && retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
      matchmakingAttemptRef.current = 0;
    }
  }, [game]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);

  const { data: activeGames = [] } = useQuery<Game[]>({
    queryKey: ["/api/games"],
    refetchInterval: 3000,
  });

  const identifier = playerEmail?.trim() || "";
  const { data: playerBalance } = useQuery<PlayerAccount>({
    queryKey: [`/api/player-balance/${encodeURIComponent(identifier)}`],
    enabled: !!identifier,
    refetchInterval: 5000,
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

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleCreateGame = () => {
    if (playerName.trim() && playerCity.trim()) {
      const buyIn = gameMode === "free" ? 100 : selectedBuyIn;
      const trimmedEmail = playerEmail.trim();
      
      // Validate email format if provided
      if (trimmedEmail && !isValidEmail(trimmedEmail)) {
        toast({
          title: "Invalid Email",
          description: "Please enter a valid email address (e.g., user@example.com)",
          variant: "destructive",
        });
        return;
      }
      
      // Automatically determine game type based on whether email is provided
      const gameType = trimmedEmail ? "full" : "anonymous";
      createGame(playerName, buyIn, gameMode, playerCity, trimmedEmail, gameType);
    }
  };

  const handleJoinGame = (gameId: string, targetGameType: "full" | "anonymous") => {
    const trimmedEmail = playerEmail.trim();
    
    // Validate email format if provided
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address (e.g., user@example.com)",
        variant: "destructive",
      });
      return;
    }
    
    // Anonymous players can join any game, they just won't get persistent points
    if (playerName.trim() && playerCity.trim()) {
      joinGame(gameId, playerName, playerCity, trimmedEmail);
    }
  };

  const handleJoinParty = () => {
    const trimmedEmail = playerEmail.trim();
    
    // Validate email format if provided
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      toast({
        title: "Invalid Email",
        description: "Please enter a valid email address (e.g., user@example.com)",
        variant: "destructive",
      });
      return;
    }
    
    if (!playerName.trim() || !playerCity.trim()) {
      toast({
        title: "Missing Information",
        description: "Please enter your name and city to join a party",
        variant: "destructive",
      });
      return;
    }
    
    // Reset attempt counter on manual click
    matchmakingAttemptRef.current = 0;
    attemptMatchmaking();
  };

  const attemptMatchmaking = () => {
    const trimmedEmail = playerEmail.trim();
    matchmakingAttemptRef.current++;
    
    // Clear any existing retry timeout
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
    
    // Find an available lobby game - prefer games with fewer players to reduce collision risk
    const availableGames = activeGames
      .filter((g: Game) => g.phase === 'lobby' && g.players.length < g.maxPlayers)
      .sort((a: Game, b: Game) => a.players.length - b.players.length);
    
    if (availableGames.length > 0) {
      // Join the game with the fewest players
      const targetGame = availableGames[0];
      const currentGameId = gameIdRef.current;
      joinGame(targetGame.id, playerName, playerCity, trimmedEmail);
      
      // Set up retry logic in case join fails - use ref to get latest game state
      retryTimeoutRef.current = setTimeout(() => {
        // If game ID hasn't changed and we haven't exceeded max attempts, retry
        if (gameIdRef.current === currentGameId && matchmakingAttemptRef.current < maxMatchmakingAttempts) {
          console.log(`Matchmaking attempt ${matchmakingAttemptRef.current} failed, retrying...`);
          attemptMatchmaking();
        } else {
          retryTimeoutRef.current = null;
        }
      }, 2000);
    } else {
      // Create new game
      const buyIn = gameMode === "free" ? 100 : selectedBuyIn;
      const gameType = trimmedEmail ? "full" : "anonymous";
      createGame(playerName, buyIn, gameMode, playerCity, trimmedEmail, gameType);
    }
  };

  const betaTesterMutation = useMutation({
    mutationFn: async (data: { email: string; name?: string }) => {
      const res = await apiRequest("POST", "/api/beta-testers", data);
      return await res.json();
    },
    onSuccess: (data, variables) => {
      localStorage.setItem("betaEmail", variables.email);
      setPlayerEmail(variables.email);
      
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
                  By joining, you agree to our{" "}
                  <button
                    type="button"
                    onClick={() => setTermsDialogOpen(true)}
                    className="text-primary underline hover:text-primary/80"
                    data-testid="link-founders-terms"
                  >
                    Founders Terms
                  </button>
                  .
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-2xl font-display font-bold">Join a Game</h3>
            <Badge variant="outline" className="bg-primary/20 text-primary border-primary">
              {activeGames.length} Game{activeGames.length !== 1 ? 's' : ''} Available
            </Badge>
          </div>
          {activeGames.length === 0 ? (
            <Card>
              <CardContent className="pt-4 pb-6">
                <div className="flex flex-col gap-3">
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
                  <div className="space-y-2">
                    <Input
                      type="email"
                      placeholder="Your email (optional)"
                      value={playerEmail}
                      onChange={(e) => setPlayerEmail(e.target.value)}
                      className="flex-1"
                      data-testid="input-player-email"
                    />
                    <p className="text-xs text-muted-foreground">
                      Add email to unlock full features: favorite player voting and matching
                    </p>
                  </div>
                  {playerBalance && (
                    <div className="flex items-center justify-between p-3 bg-chart-3/10 border border-chart-3/30 rounded-lg" data-testid="display-player-balance">
                      <span className="text-sm font-medium">Your Balance:</span>
                      <div className="flex items-center gap-1">
                        <DollarSign className="w-4 h-4 text-chart-3" />
                        <span className="text-lg font-bold text-foreground">{playerBalance.balance} pts</span>
                      </div>
                    </div>
                  )}
                  <Button 
                    size="lg"
                    onClick={handleJoinParty}
                    disabled={!playerName.trim() || !playerCity.trim() || !isConnected}
                    className="w-full mt-2"
                    data-testid="button-join-party"
                  >
                    <Sparkles className="w-5 h-5 mr-2" />
                    Join Party
                  </Button>
                  <p className="text-xs text-muted-foreground text-center -mt-1">
                    Start a new party - game begins when 4 players join
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <Card className="mb-4 bg-primary/10 border-primary/30">
                <CardContent className="py-3">
                  <p className="text-sm text-center text-muted-foreground">
                    Join an existing game to start playing faster! Fill in your details below, then click a game to join.
                  </p>
                </CardContent>
              </Card>
              
              <Card className="mb-4">
                <CardContent className="pt-4">
                  <div className="flex flex-col gap-3">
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
                    <div className="space-y-2">
                      <Input
                        type="email"
                        placeholder="Your email (optional)"
                        value={playerEmail}
                        onChange={(e) => setPlayerEmail(e.target.value)}
                        className="flex-1"
                        data-testid="input-player-email"
                      />
                      <p className="text-xs text-muted-foreground">
                        Add email to unlock full features: favorite player voting and matching
                      </p>
                    </div>
                    {playerBalance && (
                      <div className="flex items-center justify-between p-3 bg-chart-3/10 border border-chart-3/30 rounded-lg" data-testid="display-player-balance">
                        <span className="text-sm font-medium">Your Balance:</span>
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4 text-chart-3" />
                          <span className="text-lg font-bold text-foreground">{playerBalance.balance} pts</span>
                        </div>
                      </div>
                    )}
                    <Button 
                      size="lg"
                      onClick={handleJoinParty}
                      disabled={!playerName.trim() || !playerCity.trim() || !isConnected}
                      className="w-full mt-2"
                      data-testid="button-join-party"
                    >
                      <Sparkles className="w-5 h-5 mr-2" />
                      Join Party
                    </Button>
                    <p className="text-xs text-muted-foreground text-center -mt-1">
                      Instantly matched into a game that starts when ready
                    </p>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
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
                        onClick={() => handleJoinGame(activeGame.id, activeGame.gameType)}
                        disabled={
                          !playerName.trim() || 
                          !playerCity.trim() || 
                          !isConnected || 
                          activeGame.players.length >= activeGame.maxPlayers
                        }
                        data-testid={`button-join-${activeGame.id}`}
                      >
                        {activeGame.players.length >= activeGame.maxPlayers ? "Full" : "Join Game"}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-display">Or Create a New Game</CardTitle>
            <CardDescription>
              {activeGames.length > 0 ? "Can't find the right game? Start your own!" : "Play for free with 100 points - no money required!"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {activeGames.length === 0 && (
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
                <div className="space-y-2">
                  <Input
                    type="email"
                    placeholder="Your email (optional)"
                    value={playerEmail}
                    onChange={(e) => setPlayerEmail(e.target.value)}
                    className="flex-1"
                    data-testid="input-player-email"
                  />
                  <p className="text-xs text-muted-foreground">
                    Add email to unlock full features: favorite player voting and matching
                  </p>
                </div>
              </div>
            )}
            <Button 
              size="lg" 
              onClick={handleCreateGame}
              disabled={!playerName.trim() || !playerCity.trim() || !isConnected}
              data-testid="button-create-game"
              className="w-full mt-4"
              variant={activeGames.length > 0 ? "outline" : "default"}
            >
              Create New Game
            </Button>
          </CardContent>
        </Card>
      </main>

      <Dialog open={termsDialogOpen} onOpenChange={setTermsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Founders Beta Terms & Disclosures</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 text-sm">
            <section>
              <h3 className="font-semibold text-base mb-2">1. Founders Tokens</h3>
              <p className="text-muted-foreground">
                Founders Tokens are digital acknowledgments of early participation in COCKTAIL PARTY's beta program.
                They are not securities, stock, cryptocurrency, or investment instruments, and they carry no monetary value.
                The tokens serve as recognition for community members who contribute time, feedback, and creative energy during the beta phase.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">2. Community Equity Offering</h3>
              <p className="text-muted-foreground">
                COCKTAIL PARTY plans to conduct a future community equity offering in accordance with Regulation Crowdfunding (Reg CF) under the U.S. Securities Act of 1933.
                That offering will be made only through a registered funding portal and will include all required legal disclosures, offering documents, and eligibility requirements.
                Receiving a Founders Token does not guarantee or entitle you to receive or purchase equity in the company.
                However, Founders Token holders will receive early notification and priority access when the Reg CF campaign becomes available.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">3. Eligibility</h3>
              <p className="text-muted-foreground">
                Participation in the beta program is voluntary and open only to individuals who are 18 years or older.
                By joining, you agree that your participation is for testing and feedback purposes only.
                You also agree that all feedback, ideas, and suggestions you provide may be used by the COCKTAIL PARTY team to improve the game and related products without additional compensation.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">4. Data & Privacy</h3>
              <p className="text-muted-foreground">
                We collect your name and email solely to manage beta access, communicate updates, and issue Founders Tokens.
                We do not sell or share your information with third parties.
                Please see our full Privacy Policy for details on how we protect your data.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">5. Liability & Disclaimer</h3>
              <p className="text-muted-foreground">
                The COCKTAIL PARTY beta is experimental and provided "as is."
                You agree that participation is at your own risk.
                COCKTAIL PARTY and its affiliates are not liable for any damages, losses, or claims arising from your participation, including technical issues, data loss, or service interruptions.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">6. Modification & Future Updates</h3>
              <p className="text-muted-foreground">
                We reserve the right to modify or discontinue the Founders Token program or its associated benefits at any time, in compliance with applicable laws.
                Any future changes to the use or functionality of Founders Tokens will be publicly disclosed before implementation.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">7. Contact</h3>
              <p className="text-muted-foreground">
                For questions about the beta or these terms, contact us at support@cocktailparty.live.
              </p>
            </section>

            <section className="pt-2 border-t">
              <p className="text-xs text-muted-foreground italic">
                Last updated October 2025
              </p>
            </section>
          </div>
        </DialogContent>
      </Dialog>

      <OnboardingTutorial />
    </div>
  );
}
