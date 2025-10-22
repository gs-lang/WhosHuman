import { useState, useEffect } from "react";
import { Lightbulb, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ContextualHintProps {
  phase: "lobby" | "chat" | "voting" | "results";
  messageCount?: number;
}

export default function ContextualHint({ phase, messageCount = 0 }: ContextualHintProps) {
  const [isDismissed, setIsDismissed] = useState(false);
  const [currentHint, setCurrentHint] = useState("");
  const [lastPhase, setLastPhase] = useState(phase);

  useEffect(() => {
    // Only reset dismissal when phase changes
    if (phase !== lastPhase) {
      setIsDismissed(false);
      setLastPhase(phase);
    }
    
    // Phase-specific hints
    if (phase === "chat") {
      if (messageCount < 5) {
        setCurrentHint("Start by introducing yourself and sharing your initial thoughts on the topic.");
      } else if (messageCount >= 5 && messageCount < 15) {
        setCurrentHint("Pay attention to writing styles. AI players often use perfect grammar and formal language.");
      } else if (messageCount >= 15) {
        setCurrentHint("Almost time to vote! Review the conversation and note who seems most human.");
      }
    } else if (phase === "voting") {
      setCurrentHint("Select all players you think are AI. You can choose multiple players to increase your chances!");
    } else if (phase === "lobby") {
      setCurrentHint("Game starting soon! AI players and replay bots will join to fill out the party.");
    }
  }, [phase, messageCount, lastPhase]);

  if (isDismissed || !currentHint || phase === "results") {
    return null;
  }

  return (
    <Card className="p-3 bg-primary/10 border-primary/20 relative" data-testid="contextual-hint">
      <Button
        variant="ghost"
        size="icon"
        className="absolute top-1 right-1 h-6 w-6"
        onClick={() => setIsDismissed(true)}
        data-testid="dismiss-hint"
      >
        <X className="h-3 w-3" />
      </Button>
      <div className="flex items-start gap-2 pr-6">
        <Lightbulb className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
        <p className="text-sm text-foreground">{currentHint}</p>
      </div>
    </Card>
  );
}
