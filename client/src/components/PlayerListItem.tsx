import PlayerAvatar from "./PlayerAvatar";
import { Badge } from "@/components/ui/badge";

interface PlayerListItemProps {
  name: string;
  color: string;
  status: "active" | "eliminated" | "voted";
  isCurrentPlayer?: boolean;
}

export default function PlayerListItem({ name, color, status, isCurrentPlayer = false }: PlayerListItemProps) {
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg hover-elevate ${
        isCurrentPlayer ? "bg-accent/50" : ""
      }`}
      data-testid={`player-item-${name.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <PlayerAvatar name={name} color={color} size="md" isEliminated={status === "eliminated"} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{name}</p>
        {status === "eliminated" && (
          <Badge variant="secondary" className="text-xs mt-1">Eliminated</Badge>
        )}
        {status === "voted" && (
          <Badge variant="outline" className="text-xs mt-1">Voted</Badge>
        )}
      </div>
    </div>
  );
}
