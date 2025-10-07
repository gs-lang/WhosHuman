import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ThemeToggle from "@/components/ThemeToggle";
import { Mail, User, Calendar } from "lucide-react";
import { format } from "date-fns";
import type { BetaTester } from "@shared/schema";

export default function BetaTesterAdmin() {
  const { data: betaTesters, isLoading } = useQuery<BetaTester[]>({
    queryKey: ["/api/beta-testers"],
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold">Beta Tester Dashboard</h1>
          <ThemeToggle />
        </div>
      </header>

      <div className="container mx-auto p-6">
        {isLoading ? (
          <div className="text-center text-muted-foreground">Loading beta testers...</div>
        ) : !betaTesters || betaTesters.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Mail className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-lg text-muted-foreground">No beta testers yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">
                {betaTesters.length} {betaTesters.length === 1 ? "beta tester" : "beta testers"}
              </h2>
              <Badge variant="secondary" className="text-sm">
                Equity Program
              </Badge>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {betaTesters.map((tester) => (
                <Card key={tester.id} data-testid={`beta-card-${tester.id}`} className="hover-elevate">
                  <CardHeader>
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      {tester.name || "Anonymous"}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <span 
                        className="text-foreground font-mono text-xs break-all" 
                        data-testid={`beta-email-${tester.id}`}
                      >
                        {tester.email}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      <span data-testid={`beta-timestamp-${tester.id}`}>
                        {format(new Date(tester.createdAt), "MMM d, yyyy 'at' h:mm a")}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
