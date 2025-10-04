import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface PlayerAvatarProps {
  name: string;
  color: string;
  size?: "sm" | "md" | "lg";
  isEliminated?: boolean;
}

const sizeClasses = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-12 w-12 text-base",
};

export default function PlayerAvatar({ name, color, size = "md", isEliminated = false }: PlayerAvatarProps) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Avatar className={`${sizeClasses[size]} ${isEliminated ? "opacity-50 grayscale" : ""}`}>
      <AvatarFallback style={{ backgroundColor: color }} className="text-white font-semibold">
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
