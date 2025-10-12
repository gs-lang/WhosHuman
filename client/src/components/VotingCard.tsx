import { useState } from "react";
import PlayerAvatar from "./PlayerAvatar";
import { Card } from "@/components/ui/card";
import { Check } from "lucide-react";

interface VotingCardProps {
  name: string;
  displayName?: string; // Display name like "Player 1"
  color: string;
  picture?: string;
  city?: string;
  onSelect: (name: string) => void;
  isSelected: boolean;
  disabled?: boolean;
}

export default function VotingCard({ name, displayName, color, picture, city, onSelect, isSelected, disabled = false }: VotingCardProps) {
  const nameToShow = displayName || name;
  
  return (
    <Card
      className={`relative p-4 cursor-pointer transition-all hover-elevate active-elevate-2 ${
        isSelected ? "ring-2 ring-chart-2" : ""
      } ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
      onClick={() => !disabled && onSelect(name)}
      data-testid={`vote-card-${nameToShow.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex flex-col items-center gap-3">
        <PlayerAvatar name={name} displayName={nameToShow} color={color} picture={picture} size="lg" />
        <p className="text-sm font-semibold text-center">{nameToShow}</p>
        {city && (
          <p className="text-xs text-muted-foreground text-center">{city}</p>
        )}
      </div>
      {isSelected && (
        <div className="absolute top-2 right-2 bg-chart-2 rounded-full p-1">
          <Check className="w-4 h-4 text-white" />
        </div>
      )}
    </Card>
  );
}
