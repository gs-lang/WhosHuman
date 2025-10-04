import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import PlayerAvatar from "./PlayerAvatar";
import { Trophy, Bot, DollarSign } from "lucide-react";

export default function ResultsScreen() {
  const aiPlayers = [
    { name: "Sam Wilson", color: "#f59e0b" },
    { name: "Taylor Swift", color: "#f43f5e" },
  ];

  const winners = [
    { name: "Diego Martinez", color: "#8b5cf6", winnings: 10 },
    { name: "Priya Patel", color: "#06b6d4", winnings: 10 },
  ];

  const losers = [
    { name: "Jordan Lee", color: "#10b981" },
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-3xl w-full space-y-6">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-chart-3/20 rounded-full mb-4">
            <Trophy className="w-10 h-10 text-chart-3" />
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-2">Game Over!</h1>
          <p className="text-xl text-muted-foreground">The AIs have been revealed</p>
        </div>

        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-destructive" />
              AI Players Revealed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              {aiPlayers.map((player) => (
                <div key={player.name} className="flex items-center gap-2">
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
                key={player.name}
                className="flex items-center justify-between p-3 bg-chart-3/10 rounded-lg"
                data-testid={`winner-${player.name.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <div className="flex items-center gap-3">
                  <PlayerAvatar name={player.name} color={player.color} size="md" />
                  <span className="font-semibold">{player.name}</span>
                </div>
                <div className="flex items-center gap-1 text-chart-3 font-bold">
                  <DollarSign className="w-4 h-4" />
                  <span>{player.winnings.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {losers.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-muted-foreground">Incorrect Guesses</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                {losers.map((player) => (
                  <div key={player.name} className="flex items-center gap-2 opacity-60">
                    <PlayerAvatar name={player.name} color={player.color} size="sm" />
                    <span className="text-sm">{player.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-3 justify-center pt-4">
          <Button size="lg" variant="outline" data-testid="button-view-lobby">
            Back to Lobby
          </Button>
          <Button size="lg" data-testid="button-play-again">
            Play Again
          </Button>
        </div>
      </div>
    </div>
  );
}
