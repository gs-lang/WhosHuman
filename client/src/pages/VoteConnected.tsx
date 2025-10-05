import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import VotingCard from "@/components/VotingCard";
import PotDisplay from "@/components/PotDisplay";
import ThemeToggle from "@/components/ThemeToggle";
import { LogOut } from "lucide-react";
import { useWebSocketContext } from "@/contexts/WebSocketContext";

export default function VoteConnected() {
  const [, setLocation] = useLocation();
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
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

  if (!game) return null;

  const currentPlayer = game.players.find(p => p.id === playerId);
  const hasVoted = playerId ? game.votes[playerId] !== undefined : false;
  const votablePlayers = game.players.filter(p => 
    p.status === "active" && p.id !== playerId
  );

  const handleVote = () => {
    if (selectedPlayer) {
      vote(selectedPlayer);
    }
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
            <h1 className="text-xl font-display font-bold">Who's Human?</h1>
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
            <h2 className="text-2xl md:text-3xl font-display font-bold mb-2">Time to Vote!</h2>
            <p className="text-muted-foreground">
              {hasVoted 
                ? "Vote submitted! Waiting for other players..."
                : "Select the player you think is AI. Choose wisely to win the pot!"}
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
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
              {votablePlayers.map((player) => (
                <VotingCard
                  key={player.id}
                  name={player.name}
                  color={player.color}
                  isSelected={selectedPlayer === player.id}
                  onSelect={(name) => {
                    const selected = votablePlayers.find(p => p.name === name);
                    if (selected) setSelectedPlayer(selected.id);
                  }}
                />
              ))}
            </div>

            <div className="flex justify-center">
              <Button
                size="lg"
                disabled={!selectedPlayer}
                onClick={handleVote}
                className="px-8"
                data-testid="button-submit-vote"
              >
                Submit Vote
              </Button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
