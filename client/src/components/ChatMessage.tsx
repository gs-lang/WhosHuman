import PlayerAvatar from "./PlayerAvatar";

interface ChatMessageProps {
  playerName: string;
  playerColor: string;
  playerPicture?: string;
  message: string;
  timestamp: string;
  isHost?: boolean;
}

export default function ChatMessage({ playerName, playerColor, playerPicture, message, timestamp, isHost = false }: ChatMessageProps) {
  if (isHost) {
    return (
      <div className="w-full py-3 px-4 bg-primary/10 border border-primary/20 rounded-lg text-center" data-testid={`message-host`}>
        <p className="text-sm text-foreground italic">{message}</p>
      </div>
    );
  }

  return (
    <div className="flex gap-3" data-testid={`message-${playerName.toLowerCase().replace(/\s+/g, '-')}`}>
      <PlayerAvatar name={playerName} color={playerColor} picture={playerPicture} size="sm" />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-foreground">{playerName}</span>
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
