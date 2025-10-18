import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import VotingCard from "@/components/VotingCard";
import PotDisplay from "@/components/PotDisplay";
import ThemeToggle from "@/components/ThemeToggle";
import { LogOut, Heart, Clock } from "lucide-react";
import { useWebSocketContext } from "@/contexts/WebSocketContext";
import { getPlayerDisplayName } from "@/lib/playerUtils";

export default function VoteConnected() {
  const [, setLocation] = useLocation();
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);
  const [meetIRLSelections, setMeetIRLSelections] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const { game, playerId, vote, leaveGame } = useWebSocketContext();

  useEffect(() => {
    if (!game) {
      setLocation("/");
    } else if (game.phase === "results") {
      setLocation(`/results/${game.id}`);
    } else if (game.phase !== "voting") {
      setLocation(`/game/${game.id}`);
    }
  }, [game, setLocation]);

  // Countdown timer effect
  useEffect(() => {
    if (!game?.votingDeadline) return;
    
    const updateCountdown = () => {
      const now = new Date().getTime();
      const deadline = new Date(game.votingDeadline!).getTime();
      const secondsLeft = Math.max(0, Math.floor((deadline - now) / 1000));
      setTimeLeft(secondsLeft);
    };
    
    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    
    return () => clearInterval(interval);
  }, [game?.votingDeadline]);

  if (!game) return null;

  const currentPlayer = game.players.find(p => p.id === playerId);
  const hasVoted = playerId ? game.votes[playerId] !== undefined : false;
  const votablePlayers = game.players.filter(p => 
    p.status === "active" && p.id !== playerId
  );
  
  // Check if this is a second-round match game
  const isSecondRound = game.matchContext && game.matchContext.phase === 'second_round';
  const otherMatchedPlayer = isSecondRound 
    ? game.players.find(p => p.id !== playerId && !p.isAI)
    : null;

  const handleVote = () => {
    if (selectedPlayers.length === 2 && (timeLeft === null || timeLeft > 0)) {
      vote(selectedPlayers, meetIRLSelections);
    }
  };

  const toggleMeetIRL = (playerId: string) => {
    setMeetIRLSelections(prev => 
      prev.includes(playerId) 
        ? prev.filter(id => id !== playerId)
        : [...prev, playerId]
    );
  };

  const togglePlayerSelection = (playerId: string) => {
    setSelectedPlayers(prev => {
      if (prev.includes(playerId)) {
        // Deselect player
        return prev.filter(id => id !== playerId);
      } else if (prev.length < 2) {
        // Select player only if less than 2 already selected
        return [...prev, playerId];
      }
      // Already have 2 selected, can't add more
      return prev;
    });
  };

  const handleLeave = () => {
    leaveGame();
    setLocation("/");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-display font-bold">COCKTAIL PARTY</h1>
            <PotDisplay amount={game.pot} playerCount={game.players.length} gameMode={game.gameMode} />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={handleLeave} data-testid="button-leave-game">
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        <Card className="p-6 mb-6 bg-gradient-to-r from-chart-2/20 to-chart-5/20 border-chart-2">
          <div className="text-center">
            {timeLeft !== null && (
              <div className="flex items-center justify-center gap-2 mb-3">
                <Clock className="w-5 h-5 text-chart-2" />
                <Badge 
                  variant="outline" 
                  className={`text-lg px-4 py-1 ${timeLeft < 30 ? 'border-destructive text-destructive' : ''}`}
                  data-testid="voting-countdown"
                >
                  {timeLeft}s
                </Badge>
              </div>
            )}
            <h2 className="text-2xl md:text-3xl font-display font-bold mb-2">Time to Vote!</h2>
            <p className="text-muted-foreground">
              {hasVoted 
                ? "Vote submitted! Waiting for other players..."
                : "Select exactly 2 players you think are AI. Earn 1 point for each correct vote!"}
            </p>
          </div>
        </Card>

        {hasVoted ? (
          <div className="text-center py-12">
            <Badge variant="outline" className="text-lg px-6 py-3 bg-chart-3/20 text-chart-3 border-chart-3">
              Your vote has been recorded
            </Badge>
            <p className="text-sm text-muted-foreground mt-4">
              {Object.keys(game.votes).length} / {game.players.filter(p => p.status === "active").length} votes cast
            </p>
          </div>
        ) : timeLeft === 0 ? (
          <div className="text-center py-12">
            <Badge variant="outline" className="text-lg px-6 py-3 bg-destructive/20 text-destructive border-destructive">
              Voting time expired
            </Badge>
            <p className="text-sm text-muted-foreground mt-4">
              Waiting for results...
            </p>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h3 className="text-lg font-display font-semibold mb-3">Who do you think is AI?</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Select exactly 2 players. {selectedPlayers.length}/2 selected
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {votablePlayers.map((player) => (
                  <VotingCard
                    key={player.id}
                    name={player.name}
                    displayName={getPlayerDisplayName(player, new Set(), game)}
                    color={player.color}
                    picture={player.picture}
                    city={player.city}
                    age={player.age}
                    gameType={game.gameType}
                    isSelected={selectedPlayers.includes(player.id)}
                    onSelect={(name) => {
                      const selected = votablePlayers.find(p => p.name === name);
                      if (selected) togglePlayerSelection(selected.id);
                    }}
                  />
                ))}
              </div>
            </div>

            {(game.gameType === "full" || game.gameType === "singles") && (
              <Card className="p-6 mb-6 bg-gradient-to-r from-chart-4/10 to-chart-5/10 border-chart-4/30">
                <div className="flex items-center gap-2 mb-4">
                  <Heart className="h-5 w-5 text-chart-4" />
                  <h3 className="text-lg font-display font-semibold">
                    {isSecondRound && otherMatchedPlayer
                      ? `Still interested in ${getPlayerDisplayName(otherMatchedPlayer, new Set(), game)}?`
                      : "Romantically interested in anyone?"}
                  </h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  {isSecondRound && otherMatchedPlayer
                    ? `You matched with ${getPlayerDisplayName(otherMatchedPlayer, new Set(), game)} in the first round. Select them again if you're still interested.`
                    : "Based on their conversation contribution, select anyone you might be romantically interested in (optional)"}
                </p>
                <div className="space-y-3">
                  <div 
                    className="flex items-center gap-3 p-3 rounded-md hover-elevate active-elevate-2"
                    data-testid="meetirl-option-none"
                  >
                    <Checkbox
                      id="meetirl-none"
                      checked={meetIRLSelections.length === 0}
                      onCheckedChange={() => setMeetIRLSelections([])}
                      data-testid="checkbox-meetirl-none"
                    />
                    <label
                      htmlFor="meetirl-none"
                      className="cursor-pointer flex-1"
                    >
                      <span className="font-medium text-muted-foreground">None</span>
                    </label>
                  </div>
                  {votablePlayers.map((player) => (
                    <div 
                      key={player.id} 
                      className="flex items-center gap-3 p-3 rounded-md hover-elevate active-elevate-2"
                      data-testid={`meetirl-option-${player.id}`}
                    >
                      <Checkbox
                        id={`meetirl-${player.id}`}
                        checked={meetIRLSelections.includes(player.id)}
                        onCheckedChange={() => toggleMeetIRL(player.id)}
                        data-testid={`checkbox-meetirl-${player.id}`}
                      />
                      <label
                        htmlFor={`meetirl-${player.id}`}
                        className="flex items-center gap-2 cursor-pointer flex-1"
                      >
                        <div 
                          className="w-6 h-6 rounded-full" 
                          style={{ backgroundColor: player.color }}
                        />
                        <span className="font-medium">{getPlayerDisplayName(player, new Set(), game)}</span>
                      </label>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <div className="flex flex-col items-center gap-3">
              {selectedPlayers.length !== 2 && (
                <p className="text-sm text-muted-foreground">
                  {selectedPlayers.length === 0 
                    ? "Select 2 players to vote" 
                    : selectedPlayers.length === 1 
                      ? "Select 1 more player" 
                      : `${selectedPlayers.length} selected (max 2)`}
                </p>
              )}
              {selectedPlayers.length === 2 && (
                <p className="text-sm text-chart-3">
                  Ready to submit!
                </p>
              )}
              <Button
                size="lg"
                disabled={selectedPlayers.length !== 2 || timeLeft === 0}
                onClick={handleVote}
                className="px-8"
                data-testid="button-submit-vote"
              >
                {timeLeft === 0 ? "Time Expired" : "Submit Vote"}
              </Button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
