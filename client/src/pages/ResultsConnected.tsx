import { useEffect, useState, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import PlayerAvatar from "@/components/PlayerAvatar";
import { Trophy, Bot, DollarSign, MessageSquare, Star, Loader2, Vote, CheckCircle2, XCircle, Home, ChevronDown, ChevronUp } from "lucide-react";
import { useWebSocketContext } from "@/contexts/WebSocketContext";
import ThemeToggle from "@/components/ThemeToggle";
import PotDisplay from "@/components/PotDisplay";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Game } from "@shared/schema";
import { getPlayerDisplayName } from "@/lib/playerUtils";

export default function ResultsConnected() {
  const [, setLocation] = useLocation();
  const { game, playerId, leaveGame, createGame } = useWebSocketContext();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [rating, setRating] = useState<number | null>(null);
  const [showChatReplay, setShowChatReplay] = useState(false);
  const { toast} = useToast();
  const isCreatingGameRef = useRef(false);

  const feedbackMutation = useMutation({
    mutationFn: async (data: { gameId: string; playerName?: string; content: string; rating?: number }) => {
      return await apiRequest("POST", "/api/feedback", data);
    },
    onSuccess: () => {
      toast({
        title: "Thank you!",
        description: "Your feedback has been submitted.",
      });
      setFeedbackOpen(false);
      setFeedbackText("");
      setRating(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit feedback. Please try again.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    // Don't redirect if we're in the process of creating a new game
    if (!game && !isCreatingGameRef.current) {
      setLocation("/");
    } else if (game && game.phase !== "results") {
      setLocation(`/game/${game.id}`);
      // Reset the flag once we've joined a new game
      isCreatingGameRef.current = false;
    }
  }, [game, setLocation]);

  if (!game) {
    // Show loading state if we're creating a new game
    if (isCreatingGameRef.current) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="w-12 h-12 animate-spin mx-auto text-primary" />
            <p className="text-lg font-medium">Creating new game...</p>
            <p className="text-sm text-muted-foreground">You'll be in a new game in just a moment</p>
          </div>
        </div>
      );
    }
    return null;
  }

  const aiPlayers = game.players.filter(p => game.aiPlayerIds.includes(p.id));
  const currentPlayer = game.players.find(p => p.id === playerId);
  const myVotes = playerId ? game.votes[playerId] : null;
  const myStats = playerId && game.playerStats ? game.playerStats[playerId] : null;
  const votedCorrectly = myVotes && myVotes.some(votedId => game.aiPlayerIds.includes(votedId));

  const correctVoters = Object.entries(game.votes)
    .filter(([voterId, votedForIds]) => {
      const voter = game.players.find(p => p.id === voterId);
      // Only count as correct voter if: voted for AI AND is a real human (not a bot)
      return votedForIds.some(votedId => game.aiPlayerIds.includes(votedId)) && voter && !voter.isAI;
    })
    .map(([voterId]) => voterId);

  const winners = game.players.filter(p => correctVoters.includes(p.id));
  const losers = game.players.filter(p => {
    // Losers are human players who didn't vote correctly
    return !correctVoters.includes(p.id) && !p.isAI;
  });

  const winningsPerPerson = winners.length > 0 ? game.pot / winners.length : 0;

  const handleLeave = () => {
    leaveGame();
    setLocation("/");
  };

  const handlePlayAgain = () => {
    if (!currentPlayer) return;
    
    // Set flag to prevent redirect during game creation
    isCreatingGameRef.current = true;
    
    // Create a new game with same parameters
    leaveGame();
    createGame(currentPlayer.name, game.buyIn, game.gameMode, currentPlayer.city || "", currentPlayer.email || "", game.gameType);
  };

  const handleSubmitFeedback = () => {
    if (!feedbackText.trim()) {
      toast({
        title: "Missing feedback",
        description: "Please enter your feedback before submitting.",
        variant: "destructive",
      });
      return;
    }

    feedbackMutation.mutate({
      gameId: game.id,
      playerName: currentPlayer?.name,
      content: feedbackText,
      rating: rating || undefined,
    });
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const regularAICount = game.regularAICount || 2;
  const accuracyPercent = myStats ? Math.round((myStats.correctVotes / myStats.totalAICount) * 100) : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-display font-bold">COCKTAIL PARTY</h1>
            <PotDisplay amount={game.pot} playerCount={game.players.length} gameMode={game.gameMode} />
          </div>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-3xl w-full space-y-6">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-chart-3/20 rounded-full mb-4">
              <Trophy className="w-10 h-10 text-chart-3" />
            </div>
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-2">Game Over!</h1>
            <p className="text-xl text-muted-foreground">The AIs have been revealed</p>
          </div>

          {/* Quick Stats Card */}
          {myStats && (
            <Card className="border-primary/50 bg-primary/5">
              <CardHeader>
                <CardTitle className="text-center">Your Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-3xl font-bold text-chart-3">{myStats.pointsEarned}</div>
                    <div className="text-sm text-muted-foreground">Points Earned</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold text-primary">{myStats.correctVotes}/{myStats.totalAICount}</div>
                    <div className="text-sm text-muted-foreground">AIs Caught</div>
                  </div>
                  <div>
                    <div className="text-3xl font-bold">{accuracyPercent}%</div>
                    <div className="text-sm text-muted-foreground">Accuracy</div>
                  </div>
                </div>
                {myStats.correctVotes === myStats.totalAICount && (
                  <div className="mt-4 p-3 bg-chart-3/10 border border-chart-3/30 rounded-lg text-center">
                    <p className="font-semibold text-chart-3">🎯 Perfect Game! You caught all {regularAICount} AI{regularAICount > 1 ? 's' : ''}!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* AI Reveal Card */}
          <Card className="border-destructive/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-destructive" />
                AI Players Revealed ({regularAICount} AI{regularAICount > 1 ? 's' : ''} in this game)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {aiPlayers.map((player) => {
                  const displayName = getPlayerDisplayName(player, new Set(), game);
                  const votesAgainst = Object.entries(game.votes).filter(([_, votedForIds]) => 
                    votedForIds.includes(player.id)
                  ).length;
                  const detectedBy = Object.entries(game.votes)
                    .filter(([voterId, votedForIds]) => {
                      const voter = game.players.find(p => p.id === voterId);
                      return votedForIds.includes(player.id) && voter && !voter.isAI;
                    })
                    .map(([voterId]) => {
                      const voter = game.players.find(p => p.id === voterId)!;
                      return getPlayerDisplayName(voter, new Set(), game);
                    });
                  
                  return (
                    <div 
                      key={player.id} 
                      className="flex items-center justify-between p-3 bg-destructive/5 border border-destructive/20 rounded-lg"
                      data-testid={`ai-reveal-${player.id}`}
                    >
                      <div className="flex items-center gap-3">
                        <PlayerAvatar name={player.name} color={player.color} size="md" />
                        <div>
                          <p className="font-semibold">{displayName}</p>
                          <div className="flex items-center gap-2">
                            <Badge variant="destructive" className="text-xs">AI</Badge>
                            {player.aiPersonality && (
                              <Badge variant="outline" className="text-xs">{player.aiPersonality}</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-right text-sm">
                        <div className="font-medium">{detectedBy.length} detected</div>
                        {detectedBy.length > 0 && (
                          <div className="text-xs text-muted-foreground">
                            by: {detectedBy.join(", ")}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Chat Replay Toggle */}
          <Card>
            <CardHeader 
              className="cursor-pointer hover-elevate" 
              onClick={() => setShowChatReplay(!showChatReplay)}
              data-testid="chat-replay-toggle"
            >
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <MessageSquare className="w-5 h-5" />
                  Chat Replay ({game.messages.length} messages)
                </span>
                {showChatReplay ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </CardTitle>
            </CardHeader>
            {showChatReplay && (
              <CardContent>
                <ScrollArea className="h-96 pr-4">
                  <div className="space-y-3">
                    {game.messages.map((msg) => {
                      const msgPlayer = msg.playerId 
                        ? game.players.find(p => p.id === msg.playerId)
                        : undefined;
                      const displayName = msgPlayer ? getPlayerDisplayName(msgPlayer, new Set(), game) : msg.playerName;
                      const isAI = msgPlayer && game.aiPlayerIds.includes(msgPlayer.id);
                      
                      return (
                        <div
                          key={msg.id}
                          className={`p-3 rounded-lg border ${
                            isAI ? 'bg-destructive/5 border-destructive/30' : 'bg-card'
                          }`}
                          data-testid={`chat-message-${msg.id}`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            {msgPlayer && <PlayerAvatar name={msgPlayer.name} color={msgPlayer.color} size="sm" />}
                            <span className="font-semibold text-sm">{displayName}</span>
                            {isAI && <Badge variant="destructive" className="text-xs">AI</Badge>}
                            <span className="text-xs text-muted-foreground ml-auto">{formatTime(msg.timestamp)}</span>
                          </div>
                          <p className="text-sm ml-8">{msg.content}</p>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
              </CardContent>
            )}
          </Card>

          {/* Vote Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Vote className="w-5 h-5" />
                Vote Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(game.votes).map(([voterId, votes]) => {
                  const voter = game.players.find(p => p.id === voterId);
                  if (!voter) return null;
                  
                  const displayName = getPlayerDisplayName(voter, new Set(), game);
                  const votedForAI = votes.filter(voteId => game.aiPlayerIds.includes(voteId)).length;
                  const correctVotes = votedForAI > 0;
                  const isAI = voter.isAI;
                  const voterStats = game.playerStats?.[voterId];
                  
                  return (
                    <div
                      key={voterId}
                      className="p-3 rounded-lg border"
                      data-testid={`vote-breakdown-${displayName.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <PlayerAvatar name={voter.name} color={voter.color} size="sm" />
                          <span className="font-semibold text-sm">{displayName}</span>
                          {voter.id === playerId && (
                            <Badge variant="outline" className="text-xs">You</Badge>
                          )}
                          {isAI && (
                            <Badge variant="destructive" className="text-xs">AI</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {voterStats && (
                            <span className="text-xs text-muted-foreground">
                              {voterStats.correctVotes}/{voterStats.totalAICount} correct
                            </span>
                          )}
                          {!isAI && correctVotes ? (
                            <CheckCircle2 className="w-5 h-5 text-chart-3" />
                          ) : !isAI ? (
                            <XCircle className="w-5 h-5 text-muted-foreground" />
                          ) : null}
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Voted for: {votes.map((voteId, idx) => {
                          const votedPlayer = game.players.find(p => p.id === voteId);
                          if (!votedPlayer) return null;
                          const votedName = getPlayerDisplayName(votedPlayer, new Set(), game);
                          const votedIsAI = game.aiPlayerIds.includes(voteId);
                          return (
                            <span key={voteId}>
                              {idx > 0 && ", "}
                              <span className={votedIsAI ? "font-semibold text-chart-3" : ""}>
                                {votedName}
                              </span>
                              {votedIsAI && " ✓"}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {winners.length > 0 && (
            <Card className="border-chart-3/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-chart-3" />
                  Winners
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {winners.map((player) => {
                  const displayName = getPlayerDisplayName(player, new Set(), game);
                  return (
                    <div
                      key={player.id}
                      className="flex items-center justify-between p-3 bg-chart-3/10 rounded-lg"
                      data-testid={`winner-${displayName.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <div className="flex items-center gap-3">
                        <PlayerAvatar name={player.name} color={player.color} size="md" />
                        <span className="font-semibold">{displayName}</span>
                        {player.id === playerId && (
                          <Badge variant="outline" className="text-xs">You</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-chart-3 font-bold">
                        {game.gameMode === "free" ? (
                          <Trophy className="w-4 h-4" />
                        ) : (
                          <DollarSign className="w-4 h-4" />
                        )}
                        <span>
                          {game.gameMode === "free" 
                            ? `${Math.round(winningsPerPerson)} pts` 
                            : `$${winningsPerPerson.toFixed(2)}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {losers.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-muted-foreground">Incorrect Guesses</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-4">
                  {losers.map((player) => {
                    const displayName = getPlayerDisplayName(player, new Set(), game);
                    return (
                      <div key={player.id} className="flex items-center gap-2 opacity-60">
                        <PlayerAvatar name={player.name} color={player.color} size="sm" />
                        <span className="text-sm">{displayName}</span>
                        {player.id === playerId && (
                          <Badge variant="outline" className="text-xs">You</Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="flex flex-col gap-3">
            <Button 
              size="lg" 
              onClick={handlePlayAgain} 
              className="w-full" 
              data-testid="button-play-again"
            >
              Play Again
            </Button>

            <Button 
              size="lg" 
              variant="outline"
              onClick={handleLeave} 
              className="w-full" 
              data-testid="button-return-lobby"
            >
              <Home className="w-4 h-4 mr-2" />
              Return to Lobby
            </Button>
            
            <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full" data-testid="button-feedback">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Give Feedback
                </Button>
              </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Share Your Feedback</DialogTitle>
                <DialogDescription>
                  Help us improve "COCKTAIL PARTY" - your feedback is valuable!
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Rate your experience (optional)
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="focus:outline-none transition-colors"
                        data-testid={`star-rating-${star}`}
                      >
                        <Star
                          className={`w-8 h-8 ${
                            rating && star <= rating
                              ? "fill-chart-3 text-chart-3"
                              : "text-muted-foreground"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="feedback-text" className="text-sm font-medium mb-2 block">
                    Your feedback
                  </label>
                  <Textarea
                    id="feedback-text"
                    placeholder="Tell us what you think about the game..."
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    rows={5}
                    data-testid="textarea-feedback"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setFeedbackOpen(false)}
                    disabled={feedbackMutation.isPending}
                    data-testid="button-cancel-feedback"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSubmitFeedback}
                    disabled={feedbackMutation.isPending}
                    data-testid="button-submit-feedback"
                  >
                    {feedbackMutation.isPending ? "Submitting..." : "Submit Feedback"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          </div>
        </div>
      </div>
    </div>
  );
}
