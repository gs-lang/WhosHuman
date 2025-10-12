import PlayerAvatar from "./PlayerAvatar";

interface ChatMessageProps {
  playerName: string;
  displayName?: string; // Display name like "Player 1" (defaults to playerName)
  playerColor: string;
  playerPicture?: string;
  message: string;
  timestamp: string;
  isHost?: boolean;
}

export default function ChatMessage({ playerName, displayName, playerColor, playerPicture, message, timestamp, isHost = false }: ChatMessageProps) {
  const nameToShow = displayName || playerName;
  
  if (isHost) {
    return (
      <div className="w-full py-3 px-4 bg-primary/10 border border-primary/20 rounded-lg text-center" data-testid={`message-host`}>
        <p className="text-sm text-foreground italic">{message}</p>
      </div>
    );
  }

  return (
    <div className="flex gap-3" data-testid={`message-${nameToShow.toLowerCase().replace(/\s+/g, '-')}`}>
      <PlayerAvatar name={playerName} displayName={nameToShow} color={playerColor} picture={playerPicture} size="sm" />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-foreground">{nameToShow}</span>
          <span className="text-xs text-muted-foreground">{timestamp}</span>
        </div>
        <div
          className="mt-1 p-3 rounded-lg bg-card border-l-4"
          style={{ borderLeftColor: playerColor }}
        >
          <p className="text-base text-card-foreground">{message}</p>
        </div>
      </div>
    </div>
  );
}
