import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Users, DollarSign, Clock } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import heroImage from "@assets/generated_images/Mystery_chat_game_hero_1f8437a0.png";

export default function GameLobby() {
  const [playerName, setPlayerName] = useState("");
  const [selectedBuyIn, setSelectedBuyIn] = useState(5);

  const activeGames = [
    { id: 1, topic: "Immigration and Identity", players: 7, maxPlayers: 10, pot: 35, timeLeft: "2m 30s" },
    { id: 2, topic: "Technology and Privacy", players: 5, maxPlayers: 8, pot: 25, timeLeft: "5m 10s" },
    { id: 3, topic: "Climate Change", players: 9, maxPlayers: 10, pot: 45, timeLeft: "1m 15s" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold text-foreground">COCKTAIL PARTY</h1>
          <ThemeToggle />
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
              Can you spot the AI? Join the ultimate social deduction game and win the pot!
            </p>
          </div>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="font-display">Quick Join</CardTitle>
            <CardDescription>Enter your name and select buy-in to join a game</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4">
              <Input
                placeholder="Your name"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="flex-1"
                data-testid="input-player-name"
              />
              <div className="flex gap-2">
                {[1, 3, 5].map((amount) => (
                  <Button
                    key={amount}
                    variant={selectedBuyIn === amount ? "default" : "outline"}
                    onClick={() => setSelectedBuyIn(amount)}
                    data-testid={`button-buyin-${amount}`}
                  >
                    ${amount}
                  </Button>
                ))}
              </div>
              <Button size="lg" className="md:w-auto" data-testid="button-join-game">
                Join Game
              </Button>
            </div>
          </CardContent>
        </Card>

        <div>
          <h3 className="text-2xl font-display font-bold mb-4">Active Games</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeGames.map((game) => (
              <Card key={game.id} className="hover-elevate" data-testid={`card-game-${game.id}`}>
                <CardHeader className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg leading-tight">{game.topic}</CardTitle>
                    <Badge variant="outline" className="shrink-0">
                      <Clock className="w-3 h-3 mr-1" />
                      {game.timeLeft}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <span className="text-foreground font-medium">
                        {game.players}/{game.maxPlayers}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-4 h-4 text-chart-3" />
                      <span className="font-bold text-foreground">${game.pot}</span>
                    </div>
                  </div>
                  <Button className="w-full" variant="secondary" data-testid={`button-watch-${game.id}`}>
                    Watch Game
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
