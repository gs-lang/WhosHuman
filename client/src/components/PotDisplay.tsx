import { DollarSign, Trophy } from "lucide-react";

interface PotDisplayProps {
  amount: number;
  playerCount?: number;
  gameMode?: "free" | "paid";
}

export default function PotDisplay({ amount, playerCount, gameMode = "paid" }: PotDisplayProps) {
  const isFree = gameMode === "free";
  
  return (
    <div className="flex items-center gap-2" data-testid="display-pot">
      <div className="flex items-center gap-1 bg-chart-3/20 border border-chart-3/30 rounded-lg px-3 py-2">
        {isFree ? (
          <Trophy className="w-4 h-4 text-chart-3" />
        ) : (
          <DollarSign className="w-4 h-4 text-chart-3" />
        )}
        <span className="text-lg font-bold text-foreground">
          {isFree ? `${Math.round(amount)} pts` : `$${amount.toFixed(2)}`}
        </span>
      </div>
      {playerCount && (
        <span className="text-sm text-muted-foreground">{playerCount} players</span>
      )}
    </div>
  );
}
