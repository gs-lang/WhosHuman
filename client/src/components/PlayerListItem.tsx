import PlayerAvatar from "./PlayerAvatar";
import { Badge } from "@/components/ui/badge";
import { MapPin } from "lucide-react";

interface PlayerListItemProps {
  name: string;
  displayName?: string; // Display name like "Player 1"
  color: string;
  picture?: string;
  city?: string;
  age?: number;
  gameType?: string;
  status: "active" | "eliminated" | "voted";
  isCurrentPlayer?: boolean;
}

export default function PlayerListItem({ name, displayName, color, picture, city, age, gameType, status, isCurrentPlayer = false }: PlayerListItemProps) {
  const nameToShow = displayName || name;
  const isSinglesGame = gameType === "singles";
  
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg hover-elevate ${
        isCurrentPlayer ? "bg-accent/50" : ""
      }`}
      data-testid={`player-item-${nameToShow.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <PlayerAvatar name={name} displayName={nameToShow} color={color} picture={picture} size="md" isEliminated={status === "eliminated"} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">{nameToShow}</p>
        {isSinglesGame && (age || city) && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
            {age && <span>{age}</span>}
            {age && city && <span>•</span>}
            {city && (
              <>
                <MapPin className="w-3 h-3" />
                <span className="truncate">{city}</span>
              </>
            )}
          </div>
        )}
        {!isSinglesGame && city && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
            <MapPin className="w-3 h-3" />
            <span className="truncate">{city}</span>
          </div>
        )}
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
