import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import VotingCard from "./VotingCard";
import PotDisplay from "./PotDisplay";
import ThemeToggle from "./ThemeToggle";
import { LogOut, Clock } from "lucide-react";

export default function VotingPhase() {
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(30);

  const players = [
    { name: "Diego Martinez", color: "#8b5cf6" },
    { name: "Priya Patel", color: "#06b6d4" },
    { name: "Sam Wilson", color: "#f59e0b" },
    { name: "Jordan Lee", color: "#10b981" },
    { name: "Taylor Swift", color: "#f43f5e" },
  ];

  const handleVote = () => {
    console.log("Voted for:", selectedPlayer);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-display font-bold">COCKTAIL PARTY</h1>
            <PotDisplay amount={30} playerCount={6} />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="icon" data-testid="button-leave-game">
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        <Card className="p-6 mb-6 bg-gradient-to-r from-chart-2/20 to-chart-5/20 border-chart-2">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-chart-2" />
              <Badge variant="outline" className="text-lg px-4 py-1">
                {timeLeft}s
              </Badge>
            </div>
            <h2 className="text-2xl md:text-3xl font-display font-bold mb-2">Time to Vote!</h2>
            <p className="text-muted-foreground">
              Select the player you think is AI. Choose wisely to win the pot!
            </p>
          </div>
        </Card>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          {players.map((player) => (
            <VotingCard
              key={player.name}
              name={player.name}
              color={player.color}
              isSelected={selectedPlayer === player.name}
              onSelect={setSelectedPlayer}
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
      </main>
    </div>
  );
}
