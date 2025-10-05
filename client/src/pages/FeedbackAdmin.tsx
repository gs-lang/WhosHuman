import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Star, MessageSquare } from "lucide-react";
import { format } from "date-fns";
import type { Feedback } from "@shared/schema";
import ThemeToggle from "@/components/ThemeToggle";

export default function FeedbackAdmin() {
  const { data: feedback, isLoading } = useQuery<Feedback[]>({
    queryKey: ["/api/feedback"],
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-display font-bold">Feedback Dashboard</h1>
          <ThemeToggle />
        </div>
      </header>

      <div className="container mx-auto p-6">
        {isLoading ? (
          <div className="text-center text-muted-foreground">Loading feedback...</div>
        ) : !feedback || feedback.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <MessageSquare className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-lg text-muted-foreground">No feedback yet</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">
                {feedback.length} {feedback.length === 1 ? "response" : "responses"}
              </h2>
            </div>

            {feedback.map((item) => (
              <Card key={item.id} data-testid={`feedback-card-${item.id}`}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="text-base font-semibold mb-1">
                        {item.playerName || "Anonymous"}
                      </CardTitle>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <span data-testid={`feedback-timestamp-${item.id}`}>
                          {format(new Date(item.timestamp), "MMM d, yyyy 'at' h:mm a")}
                        </span>
                        {item.rating && (
                          <div className="flex items-center gap-1" data-testid={`feedback-rating-${item.id}`}>
                            {Array.from({ length: item.rating }).map((_, i) => (
                              <Star key={i} className="w-4 h-4 fill-chart-3 text-chart-3" />
                            ))}
                            <span className="ml-1 font-medium">{item.rating}/5</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      Game {item.gameId.slice(0, 8)}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-foreground whitespace-pre-wrap" data-testid={`feedback-content-${item.id}`}>
                    {item.content}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
