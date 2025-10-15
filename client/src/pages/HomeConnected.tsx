import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { DollarSign, Sparkles, Loader2, BarChart3, Clock, AlertTriangle, HelpCircle, MessageSquare } from "lucide-react";
import { Link } from "wouter";
import ThemeToggle from "@/components/ThemeToggle";
import OnboardingTutorial from "@/components/OnboardingTutorial";
import BetaFeedbackDialog from "@/components/BetaFeedbackDialog";
import { useWebSocketContext } from "@/contexts/WebSocketContext";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import heroImage from "@assets/stock_images/cocktail_party_peopl_f48f34b2.jpg";
import type { Game, PlayerAccount } from "@shared/schema";
import type { PlayWindowInfo } from "@shared/timeUtils";

export default function HomeConnected() {
  const [, setLocation] = useLocation();
  const [playerName, setPlayerName] = useState("");
  const [playerCity, setPlayerCity] = useState("");
  const [playerEmail, setPlayerEmail] = useState("");
  const [playerAge, setPlayerAge] = useState("");
  const [playerGender, setPlayerGender] = useState("");
  const [selectedGameType, setSelectedGameType] = useState<"singles" | "regular">("regular");
  const [selectedBuyIn, setSelectedBuyIn] = useState(5);
  const [gameMode, setGameMode] = useState<"free" | "paid">("free");
  const [betaEmail, setBetaEmail] = useState("");
  const [betaName, setBetaName] = useState("");
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistName, setWaitlistName] = useState("");
  const [termsDialogOpen, setTermsDialogOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [matchmakingStatus, setMatchmakingStatus] = useState<"idle" | "finding" | "joining" | "joined">("idle");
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
    const prevGameId = gameIdRef.current;
    gameIdRef.current = game?.id || null;
    
    // If we successfully joined/created a game
    if (game?.id && prevGameId !== game.id) {
      // Cancel any pending retries
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
        retryTimeoutRef.current = null;
      }
      matchmakingAttemptRef.current = 0;
      setMatchmakingStatus("joined");
      
      // Show success toast
      const playersNeeded = game.maxPlayers - game.players.length;
      if (playersNeeded > 0) {
        toast({
          title: "Joined game!",
          description: `Waiting for ${playersNeeded} more player${playersNeeded !== 1 ? 's' : ''} to start...`,
        });
      }
    }
  }, [game, toast]);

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

  const { data: playWindow } = useQuery<PlayWindowInfo>({
    queryKey: ["/api/play-window"],
    refetchInterval: 10000,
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
        setMatchmakingStatus("idle");
      } else if (game.phase === "chat") {
        setLocation(`/game/${game.id}`);
        setMatchmakingStatus("idle");
      } else if (game.phase === "voting") {
        setLocation(`/vote/${game.id}`);
        setMatchmakingStatus("idle");
      } else if (game.phase === "results") {
        setLocation(`/results/${game.id}`);
        setMatchmakingStatus("idle");
      }
    }
  }, [game, setLocation]);

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleJoinParty = (gameType: "singles" | "regular") => {
    // Check play window first
    if (playWindow && !playWindow.isWithinWindow) {
      const now = new Date();
      const hoursUntil = Math.floor((new Date(playWindow.nextWindowStart).getTime() - now.getTime()) / (1000 * 60 * 60));
      const minutesUntil = Math.floor(((new Date(playWindow.nextWindowStart).getTime() - now.getTime()) % (1000 * 60 * 60)) / (1000 * 60));
      
      let timeMessage = "";
      if (hoursUntil < 1) {
        timeMessage = `Games open in ${minutesUntil} minute${minutesUntil !== 1 ? 's' : ''}`;
      } else if (hoursUntil < 24) {
        timeMessage = `Games open in ${hoursUntil} hour${hoursUntil !== 1 ? 's' : ''} ${minutesUntil} min`;
      } else {
        const days = Math.floor(hoursUntil / 24);
        const remainingHours = hoursUntil % 24;
        timeMessage = `Games open in ${days} day${days !== 1 ? 's' : ''} ${remainingHours}h`;
      }
      
      toast({
        title: "Games Are Closed",
        description: `Games are only available 7pm-8pm PST daily. ${timeMessage}`,
        variant: "destructive",
      });
      return;
    }

    const trimmedEmail = playerEmail.trim();
    
    // Validate email - required for both game types
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      toast({
        title: "Email Required",
        description: "Please enter a valid email address (e.g., user@example.com)",
        variant: "destructive",
      });
      return;
    }
    
    // Additional validation for singles game
    if (gameType === "singles") {
      if (!playerAge.trim()) {
        toast({
          title: "Missing Information",
          description: "Please enter your age",
          variant: "destructive",
        });
        return;
      }
      
      if (!playerGender) {
        toast({
          title: "Missing Information",
          description: "Please select your gender",
          variant: "destructive",
        });
        return;
      }
      
      if (!playerCity.trim()) {
        toast({
          title: "Missing Information",
          description: "Please enter your city",
          variant: "destructive",
        });
        return;
      }
    }
    
    // Check balance for paid games
    if (gameMode === "paid" && trimmedEmail && playerBalance) {
      if (playerBalance.balance < selectedBuyIn) {
        toast({
          title: "Insufficient Balance",
          description: `You need ${selectedBuyIn} points but only have ${playerBalance.balance} points.`,
          variant: "destructive",
        });
        return;
      }
    }
    
    // Reset attempt counter on manual click and set status
    matchmakingAttemptRef.current = 0;
    setMatchmakingStatus("finding");
    attemptMatchmaking(gameType);
  };

  const attemptMatchmaking = (gameType: "singles" | "regular") => {
    const trimmedEmail = playerEmail.trim();
    matchmakingAttemptRef.current++;
    
    // Clear any existing retry timeout
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
    
    // Prepare player data
    const age = playerAge ? parseInt(playerAge) : undefined;
    const gender = playerGender || undefined;
    // For singles games, generate name from email; for regular games, use "Anonymous"
    const name = gameType === "singles" 
      ? (trimmedEmail.split('@')[0] || "Player")
      : "Anonymous";
    const city = gameType === "singles" ? playerCity : "";
    
    // Find an available lobby game - prefer games with fewer players to reduce collision risk
    const availableGames = activeGames
      .filter((g: Game) => g.phase === 'lobby' && g.players.length < g.maxPlayers && g.gameType === gameType)
      .sort((a: Game, b: Game) => a.players.length - b.players.length);
    
    if (availableGames.length > 0) {
      // Join the game with the fewest players
      setMatchmakingStatus("joining");
      const targetGame = availableGames[0];
      const currentGameId = gameIdRef.current;
      joinGame(targetGame.id, name, city, trimmedEmail, age, gender);
      
      // Set up retry logic in case join fails - use ref to get latest game state
      retryTimeoutRef.current = setTimeout(() => {
        // If game ID hasn't changed and we haven't exceeded max attempts, retry
        if (gameIdRef.current === currentGameId && matchmakingAttemptRef.current < maxMatchmakingAttempts) {
          console.log(`Matchmaking attempt ${matchmakingAttemptRef.current} failed, retrying...`);
          setMatchmakingStatus("finding");
          attemptMatchmaking(gameType);
        } else if (gameIdRef.current === currentGameId) {
          // All retries failed
          setMatchmakingStatus("idle");
          retryTimeoutRef.current = null;
          toast({
            title: "Couldn't join a game",
            description: "All games are full right now. Please try again in a moment!",
            variant: "destructive",
          });
        }
      }, 2000);
    } else {
      // Create new game
      setMatchmakingStatus("joining");
      const buyIn = gameMode === "free" ? 100 : selectedBuyIn;
      const actualGameType: "full" | "anonymous" | "singles" = gameType === "regular" ? "anonymous" : gameType;
      createGame(name, buyIn, gameMode, city, trimmedEmail, actualGameType, age, gender);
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

  const waitlistMutation = useMutation({
    mutationFn: async (data: { email: string; name?: string }) => {
      const res = await apiRequest("POST", "/api/waitlist", data);
      return await res.json();
    },
    onSuccess: () => {
      toast({
        title: "You're on the list!",
        description: "We'll email you when the next game session starts.",
      });
      setWaitlistEmail("");
      setWaitlistName("");
    },
    onError: (error: any) => {
      if (error.message?.includes("already") || error.message?.includes("409")) {
        toast({
          title: "Already on the list",
          description: "This email is already signed up for game alerts.",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to join waitlist. Please try again.",
          variant: "destructive",
        });
      }
    },
  });

  const handleWaitlistSignup = () => {
    if (waitlistEmail.trim() && isValidEmail(waitlistEmail.trim())) {
      waitlistMutation.mutate({
        email: waitlistEmail.trim(),
        name: waitlistName.trim() || undefined,
      });
    }
  };

  const handleBetaSignup = () => {
    // Use playerEmail if available and valid, otherwise use betaEmail
    const emailToUse = (playerEmail.trim() && isValidEmail(playerEmail.trim())) 
      ? playerEmail.trim() 
      : betaEmail.trim();
    
    // Validate email before submitting
    if (emailToUse && isValidEmail(emailToUse)) {
      betaTesterMutation.mutate({
        email: emailToUse,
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
            <Button 
              variant="default" 
              size="default" 
              onClick={() => setFeedbackDialogOpen(true)}
              className="bg-chart-3 hover:bg-chart-3/90 text-white font-semibold shadow-lg"
              data-testid="button-beta-feedback"
            >
              <MessageSquare className="w-5 h-5 mr-2" />
              Share Feedback
            </Button>
            <Link href="/stats">
              <Button variant="ghost" size="sm" data-testid="button-view-stats">
                <BarChart3 className="w-4 h-4 mr-2" />
                Stats
              </Button>
            </Link>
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

      <div className="border-b bg-muted/30">
        <div className="container mx-auto px-4 py-6 text-center">
          <p className="text-3xl font-semibold text-muted-foreground">
            Brought to you by{" "}
            <a
              href="https://ellmanwine.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline font-bold"
              data-testid="link-sponsor"
            >
              Ellman Wines
            </a>
          </p>
        </div>
      </div>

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

        {playWindow && !playWindow.isWithinWindow && (
          <Card className="mb-8 border-primary bg-gradient-to-br from-primary/20 to-chart-5/20">
            <CardContent className="pt-8 pb-8">
              <div className="text-center space-y-6 max-w-3xl mx-auto">
                <div className="flex items-center justify-center gap-3 mb-4">
                  <Clock className="w-12 h-12 text-primary" />
                </div>
                <h2 className="text-4xl md:text-5xl font-display font-bold text-foreground">
                  Games Open Daily
                </h2>
                <h3 className="text-3xl md:text-4xl font-bold text-primary">
                  7pm - 8pm PST
                </h3>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                  COCKTAIL PARTY is a live social deduction game where you spot AI players among real people. 
                  Join us during our daily play window for an unforgettable hour of gameplay!
                </p>
                <div className="flex items-center justify-center gap-2 text-2xl font-bold text-foreground bg-card/50 rounded-lg p-4 border">
                  <AlertTriangle className="h-6 w-6 text-primary" />
                  {(() => {
                    const now = new Date();
                    const hoursUntil = Math.floor((new Date(playWindow.nextWindowStart).getTime() - now.getTime()) / (1000 * 60 * 60));
                    const minutesUntil = Math.floor(((new Date(playWindow.nextWindowStart).getTime() - now.getTime()) % (1000 * 60 * 60)) / (1000 * 60));
                    
                    if (hoursUntil < 1) {
                      return `Games open in ${minutesUntil} minute${minutesUntil !== 1 ? 's' : ''}`;
                    } else if (hoursUntil < 24) {
                      return `Games open in ${hoursUntil} hour${hoursUntil !== 1 ? 's' : ''} ${minutesUntil} min`;
                    } else {
                      const days = Math.floor(hoursUntil / 24);
                      const remainingHours = hoursUntil % 24;
                      return `Games open in ${days} day${days !== 1 ? 's' : ''} ${remainingHours}h`;
                    }
                  })()}
                </div>

                <div className="pt-6 space-y-4">
                  <h4 className="text-xl font-bold text-foreground">Get Notified When Games Start</h4>
                  <p className="text-sm text-muted-foreground">Enter your email to receive an alert when the next game session begins</p>
                  <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                    <Input
                      type="email"
                      placeholder="Your email"
                      value={waitlistEmail}
                      onChange={(e) => setWaitlistEmail(e.target.value)}
                      className="flex-1"
                      data-testid="input-alert-email"
                    />
                    <Button 
                      onClick={handleWaitlistSignup}
                      disabled={!waitlistEmail.trim() || waitlistMutation.isPending}
                      data-testid="button-alert-signup"
                    >
                      {waitlistMutation.isPending ? "Joining..." : "Notify Me"}
                    </Button>
                  </div>
                </div>

                <div className="pt-4 flex flex-col sm:flex-row gap-4 justify-center items-center">
                  <Button 
                    variant="outline"
                    onClick={() => setTutorialOpen(true)}
                    data-testid="button-open-tutorial"
                  >
                    <HelpCircle className="w-4 h-4 mr-2" />
                    How to Play
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {playWindow && playWindow.isWithinWindow && (
          <Alert className="mb-8 border-chart-3 bg-chart-3/10" data-testid="alert-games-open">
            <Clock className="h-4 w-4" />
            <AlertTitle className="font-bold text-chart-3">Games Are Open Now!</AlertTitle>
            <AlertDescription className="text-foreground">
              Play until 8pm PST. Join a game below!
            </AlertDescription>
          </Alert>
        )}

        {playWindow && playWindow.isWithinWindow && (
          <div className="mb-8">
          <h3 className="text-2xl font-display font-bold mb-4">Join a Game</h3>
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="border-chart-5/50">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl">Cocktail Party for Singles</CardTitle>
                <CardDescription>Meet real people while spotting AI</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  type="number"
                  placeholder="Your age (18+) *"
                  min="18"
                  max="99"
                  value={playerAge}
                  onChange={(e) => setPlayerAge(e.target.value)}
                  data-testid="input-singles-age"
                />
                <select 
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50" 
                  value={playerGender}
                  onChange={(e) => setPlayerGender(e.target.value)}
                  data-testid="select-singles-gender"
                >
                  <option value="">Select gender *</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="non-binary">Non-binary</option>
                  <option value="other">Other</option>
                  <option value="prefer-not-to-say">Prefer not to say</option>
                </select>
                <Input
                  placeholder="Your city *"
                  value={playerCity}
                  onChange={(e) => setPlayerCity(e.target.value)}
                  data-testid="input-singles-city"
                />
                <Input
                  type="email"
                  placeholder="Your email *"
                  value={playerEmail}
                  onChange={(e) => setPlayerEmail(e.target.value)}
                  data-testid="input-singles-email"
                />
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
                  onClick={() => handleJoinParty("singles")}
                  disabled={!playerAge.trim() || !playerGender || !playerCity.trim() || !playerEmail.trim() || !isConnected || matchmakingStatus !== "idle" || (playWindow && !playWindow.isWithinWindow)}
                  className="w-full"
                  data-testid="button-join-singles"
                >
                  {matchmakingStatus === "finding" && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                  {matchmakingStatus === "joining" && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                  {matchmakingStatus === "idle" && <Sparkles className="w-5 h-5 mr-2" />}
                  {matchmakingStatus === "joined" && <Sparkles className="w-5 h-5 mr-2" />}
                  {matchmakingStatus === "finding" && "Finding game..."}
                  {matchmakingStatus === "joining" && "Joining game..."}
                  {(matchmakingStatus === "idle" || matchmakingStatus === "joined") && (playWindow && !playWindow.isWithinWindow ? "games open 7pm PST" : "Join Party")}
                </Button>
                <p className="text-xs text-muted-foreground text-center -mt-1">
                  * All fields required
                </p>
              </CardContent>
            </Card>

            <Card className="border-primary/50">
              <CardHeader className="pb-4">
                <CardTitle className="text-xl">Regular Game</CardTitle>
                <CardDescription>Quick anonymous play</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  type="email"
                  placeholder="Your email *"
                  value={playerEmail}
                  onChange={(e) => setPlayerEmail(e.target.value)}
                  data-testid="input-regular-email"
                />
                {playerBalance && (
                  <div className="flex items-center justify-between p-3 bg-chart-3/10 border border-chart-3/30 rounded-lg" data-testid="display-regular-balance">
                    <span className="text-sm font-medium">Your Balance:</span>
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-4 h-4 text-chart-3" />
                      <span className="text-lg font-bold text-foreground">{playerBalance.balance} pts</span>
                    </div>
                  </div>
                )}
                <Button 
                  size="lg"
                  onClick={() => handleJoinParty("regular")}
                  disabled={!playerEmail.trim() || !isConnected || matchmakingStatus !== "idle" || (playWindow && !playWindow.isWithinWindow)}
                  className="w-full"
                  data-testid="button-join-regular"
                >
                  {matchmakingStatus === "finding" && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                  {matchmakingStatus === "joining" && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
                  {matchmakingStatus === "idle" && <Sparkles className="w-5 h-5 mr-2" />}
                  {matchmakingStatus === "joined" && <Sparkles className="w-5 h-5 mr-2" />}
                  {matchmakingStatus === "finding" && "Finding game..."}
                  {matchmakingStatus === "joining" && "Joining game..."}
                  {(matchmakingStatus === "idle" || matchmakingStatus === "joined") && (playWindow && !playWindow.isWithinWindow ? "games open 7pm PST" : "Join Party")}
                </Button>
                <p className="text-xs text-muted-foreground text-center -mt-1">
                  Instantly matched - starts when 4 players join
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
        )}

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
                {playerEmail.trim() && isValidEmail(playerEmail.trim()) ? (
                  <div className="flex flex-col gap-3">
                    <div className="p-3 bg-chart-3/10 border border-chart-3/30 rounded-lg text-center">
                      <span className="text-sm text-muted-foreground">Using your email: </span>
                      <span className="text-sm font-medium text-foreground">{playerEmail}</span>
                    </div>
                    <Input
                      placeholder="Name (optional)"
                      value={betaName}
                      onChange={(e) => setBetaName(e.target.value)}
                      className="w-full"
                      data-testid="input-beta-name"
                    />
                    <Button 
                      onClick={handleBetaSignup}
                      disabled={betaTesterMutation.isPending}
                      className="w-full"
                      data-testid="button-beta-signup"
                    >
                      {betaTesterMutation.isPending ? "Joining..." : "Join Now"}
                    </Button>
                  </div>
                ) : (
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
                      disabled={!betaEmail.trim() || !isValidEmail(betaEmail.trim()) || betaTesterMutation.isPending}
                      className="w-full"
                      data-testid="button-beta-signup"
                    >
                      {betaTesterMutation.isPending ? "Joining..." : "Join"}
                    </Button>
                  </div>
                )}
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

      <OnboardingTutorial 
        externalOpen={tutorialOpen}
        onExternalOpenChange={setTutorialOpen}
      />

      <BetaFeedbackDialog
        open={feedbackDialogOpen}
        onOpenChange={setFeedbackDialogOpen}
        defaultEmail={playerEmail}
        defaultName={playerName}
      />
    </div>
  );
}
