interface TypingIndicatorProps {
  playerName: string;
  displayName?: string;
}

export default function TypingIndicator({ playerName, displayName }: TypingIndicatorProps) {
  const nameToShow = displayName || playerName;
  
  return (
    <div className="flex gap-3 opacity-70" data-testid="typing-indicator">
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-sm font-semibold text-muted-foreground">{nameToShow}</span>
          <span className="text-xs text-muted-foreground">is typing</span>
        </div>
        <div className="mt-1 p-3 rounded-lg bg-card border-l-4 border-l-muted">
          <div className="flex gap-1">
            <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
            <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
            <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
          </div>
        </div>
      </div>
    </div>
  );
}
