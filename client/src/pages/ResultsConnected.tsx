import { useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import PlayerAvatar from "@/components/PlayerAvatar";
import { Trophy, Bot, DollarSign, LogOut } from "lucide-react";
import { useWebSocketContext } from "@/contexts/WebSocketContext";
import ThemeToggle from "@/components/ThemeToggle";
import PotDisplay from "@/components/PotDisplay";

export default function ResultsConnected() {
  const [, setLocation] = useLocation();
  const { game, playerId, leaveGame } = useWebSocketContext();

  useEffect(() => {
    if (!game) {
      setLocation("/");
    } else if (game.phase !== "results") {
      setLocation(`/game/${game.id}`);
    }
  }, [game, setLocation]);

  if (!game) return null;

  const aiPlayers = game.players.filter(p => game.aiPlayerIds.includes(p.id));
  const currentPlayer = game.players.find(p => p.id === playerId);
  const myVote = playerId ? game.votes[playerId] : null;
  const votedCorrectly = myVote && game.aiPlayerIds.includes(myVote);

  const correctVoters = Object.entries(game.votes)
    .filter(([voterId, votedForId]) => 
      game.aiPlayerIds.includes(votedForId) && !game.aiPlayerIds.includes(voterId)
    )
    .map(([voterId]) => voterId);

  const winners = game.players.filter(p => correctVoters.includes(p.id));
  const losers = game.players.filter(p => 
    !correctVoters.includes(p.id) && !game.aiPlayerIds.includes(p.id)
  );

  const winningsPerPerson = winners.length > 0 ? game.pot / winners.length : 0;

  const handleLeave = () => {
    leaveGame();
    setLocation("/");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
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

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-3xl w-full space-y-6">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-chart-3/20 rounded-full mb-4">
              <Trophy className="w-10 h-10 text-chart-3" />
            </div>
            <h1 className="text-4xl md:text-5xl font-display font-bold mb-2">Game Over!</h1>
            <p className="text-xl text-muted-foreground">The AIs have been revealed</p>
            {votedCorrectly ? (
              <Badge className="mt-4 text-lg px-6 py-2 bg-chart-3 hover:bg-chart-3">
                You Won!
              </Badge>
            ) : (
              <Badge variant="secondary" className="mt-4 text-lg px-6 py-2">
                Better luck next time!
              </Badge>
            )}
          </div>

        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-destructive" />
              AI Players Revealed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              {aiPlayers.map((player) => (
                <div key={player.id} className="flex items-center gap-2">
                  <PlayerAvatar name={player.name} color={player.color} size="md" />
                  <div>
                    <p className="font-semibold text-sm">{player.name}</p>
                    <Badge variant="destructive" className="text-xs">AI</Badge>
                  </div>
                </div>
              ))}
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
              {winners.map((player) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between p-3 bg-chart-3/10 rounded-lg"
                  data-testid={`winner-${player.name.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  <div className="flex items-center gap-3">
                    <PlayerAvatar name={player.name} color={player.color} size="md" />
                    <span className="font-semibold">{player.name}</span>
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
              ))}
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
                {losers.map((player) => (
                  <div key={player.id} className="flex items-center gap-2 opacity-60">
                    <PlayerAvatar name={player.name} color={player.color} size="sm" />
                    <span className="text-sm">{player.name}</span>
                    {player.id === playerId && (
                      <Badge variant="outline" className="text-xs">You</Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
        </div>
      </div>
    </div>
  );
}
