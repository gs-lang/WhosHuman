import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface PlayerAvatarProps {
  name: string;
  displayName?: string; // Display name for anonymity (e.g., "Player 1")
  color: string;
  picture?: string;
  size?: "sm" | "md" | "lg";
  isEliminated?: boolean;
}

const sizeClasses = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
};

export default function PlayerAvatar({ name, displayName, color, picture, size = "md", isEliminated = false }: PlayerAvatarProps) {
  // Use displayName for initials and alt text to maintain anonymity
  const nameForDisplay = displayName || name;
  const initials = nameForDisplay
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Avatar className={`${sizeClasses[size]} ${isEliminated ? "opacity-50 grayscale" : ""}`}>
      {picture && <AvatarImage src={picture} alt={nameForDisplay} />}
      <AvatarFallback style={{ backgroundColor: color }} className="text-white font-semibold">
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
