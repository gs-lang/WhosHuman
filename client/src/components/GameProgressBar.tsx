import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface GameProgressBarProps {
  currentPhase: "lobby" | "chat" | "voting" | "results";
  messageCount?: number;
  maxMessages?: number;
}

export default function GameProgressBar({ currentPhase, messageCount = 0, maxMessages = 20 }: GameProgressBarProps) {
  const phases = [
    { id: "lobby", label: "Lobby", index: 0 },
    { id: "chat", label: "Chat", index: 1 },
    { id: "voting", label: "Vote", index: 2 },
    { id: "results", label: "Results", index: 3 }
  ];

  const currentIndex = phases.find(p => p.id === currentPhase)?.index || 0;
  
  const getPhaseProgress = () => {
    if (currentPhase === "chat" && maxMessages > 0) {
      return Math.min((messageCount / maxMessages) * 100, 100);
    }
    return 100;
  };

  return (
    <div className="w-full" data-testid="game-progress-bar">
      <div className="flex items-center justify-between mb-2">
        {phases.map((phase, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isUpcoming = index > currentIndex;

          return (
            <div key={phase.id} className="flex items-center flex-1">
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                    isCompleted
                      ? "bg-chart-3 text-white"
                      : isCurrent
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                  data-testid={`progress-phase-${phase.id}`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <span className="text-xs font-semibold">{index + 1}</span>
                  )}
                </div>
                <span className={`text-xs ${isCurrent ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                  {phase.label}
                </span>
                {isCurrent && currentPhase === "chat" && (
                  <Badge variant="outline" className="text-xs mt-0.5">
                    {messageCount}/{maxMessages}
                  </Badge>
                )}
              </div>
              {index < phases.length - 1 && (
                <div className="flex-1 h-0.5 mx-2 bg-muted relative overflow-hidden">
                  {isCompleted && (
                    <div className="absolute inset-0 bg-chart-3" />
                  )}
                  {isCurrent && currentPhase === "chat" && (
                    <div
                      className="absolute inset-y-0 left-0 bg-primary transition-all duration-300"
                      style={{ width: `${getPhaseProgress()}%` }}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
