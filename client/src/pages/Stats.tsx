import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trophy, TrendingUp, Target, Award, Home } from "lucide-react";
import { Link } from "wouter";
import ThemeToggle from "@/components/ThemeToggle";

interface LeaderboardEntry {
  identifier: string;
  gamesPlayed: number;
  gamesWon: number;
  winRate: number;
  balance: number;
}

interface PlayerStats {
  identifier: string;
  gamesPlayed: number;
  gamesWon: number;
  winRate: number;
  balance: number;
  rank: number | null;
}

export default function Stats() {
  const savedEmail = localStorage.getItem("playerEmail");

  // Fetch leaderboard
  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<LeaderboardEntry[]>({
    queryKey: ["/api/leaderboard"],
  });

  // Fetch player stats if email exists
  const { data: playerStats, isLoading: statsLoading } = useQuery<PlayerStats>({
    queryKey: [`/api/player-stats/${encodeURIComponent(savedEmail || "")}`],
    enabled: !!savedEmail,
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="button-back-home">
                <Home className="w-4 h-4 mr-2" />
                Home
              </Button>
            </Link>
            <h1 className="text-2xl font-display font-bold text-foreground">Stats</h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-7xl space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-4xl font-bold tracking-tight">Stats Dashboard</h2>
          <p className="text-muted-foreground">Track your performance and compete with others</p>
        </div>

        {/* Personal Stats Section */}
        {savedEmail && (
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold">Your Stats</h2>
            {statsLoading ? (
              <div className="grid gap-4 md:grid-cols-4">
                {[...Array(4)].map((_, i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader className="pb-2">
                      <div className="h-4 bg-muted rounded w-20" />
                    </CardHeader>
                    <CardContent>
                      <div className="h-8 bg-muted rounded w-16" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : playerStats ? (
              <div className="grid gap-4 md:grid-cols-4">
                <Card data-testid="card-games-played">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Games Played</CardTitle>
                    <Target className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold" data-testid="text-games-played">{playerStats.gamesPlayed}</div>
                  </CardContent>
                </Card>

                <Card data-testid="card-games-won">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Games Won</CardTitle>
                    <Trophy className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold" data-testid="text-games-won">{playerStats.gamesWon}</div>
                  </CardContent>
                </Card>

                <Card data-testid="card-win-rate">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold" data-testid="text-win-rate">{playerStats.winRate.toFixed(1)}%</div>
                  </CardContent>
                </Card>

                <Card data-testid="card-rank">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Rank</CardTitle>
                    <Award className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold" data-testid="text-rank">
                      {playerStats.rank ? `#${playerStats.rank}` : "Unranked"}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground">No stats available yet. Play a game to see your stats!</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Leaderboard Section */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">Leaderboard</h2>
          <Card>
            <CardHeader>
              <CardTitle>Top 50 Players</CardTitle>
              <CardDescription>Rankings based on win rate and total wins</CardDescription>
            </CardHeader>
            <CardContent>
              {leaderboardLoading ? (
                <div className="space-y-2">
                  {[...Array(10)].map((_, i) => (
                    <div key={i} className="h-12 bg-muted rounded animate-pulse" />
                  ))}
                </div>
              ) : leaderboard && leaderboard.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">Rank</TableHead>
                      <TableHead>Player</TableHead>
                      <TableHead className="text-right">Games</TableHead>
                      <TableHead className="text-right">Wins</TableHead>
                      <TableHead className="text-right">Win Rate</TableHead>
                      <TableHead className="text-right">Points</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leaderboard.map((entry, index) => {
                      const isCurrentPlayer = savedEmail === entry.identifier;
                      return (
                        <TableRow 
                          key={entry.identifier} 
                          className={isCurrentPlayer ? "bg-accent/50" : ""}
                          data-testid={`row-leaderboard-${index}`}
                        >
                          <TableCell className="font-medium">
                            {index + 1 <= 3 ? (
                              <Badge variant={index === 0 ? "default" : "secondary"} data-testid={`badge-rank-${index}`}>
                                #{index + 1}
                              </Badge>
                            ) : (
                              `#${index + 1}`
                            )}
                          </TableCell>
                          <TableCell data-testid={`text-player-${index}`}>
                            {entry.identifier}
                            {isCurrentPlayer && (
                              <Badge variant="outline" className="ml-2">You</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right" data-testid={`text-games-${index}`}>
                            {entry.gamesPlayed}
                          </TableCell>
                          <TableCell className="text-right" data-testid={`text-wins-${index}`}>
                            {entry.gamesWon}
                          </TableCell>
                          <TableCell className="text-right" data-testid={`text-winrate-${index}`}>
                            {entry.winRate.toFixed(1)}%
                          </TableCell>
                          <TableCell className="text-right" data-testid={`text-balance-${index}`}>
                            {entry.balance}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center text-muted-foreground py-8">No players on the leaderboard yet. Be the first!</p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
