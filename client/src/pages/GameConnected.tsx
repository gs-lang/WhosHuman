import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, LogOut, Share2, Copy, Bell } from "lucide-react";
import ChatMessage from "@/components/ChatMessage";
import TypingIndicator from "@/components/TypingIndicator";
import TopicBanner from "@/components/TopicBanner";
import PlayerListItem from "@/components/PlayerListItem";
import PotDisplay from "@/components/PotDisplay";
import ThemeToggle from "@/components/ThemeToggle";
import GameProgressBar from "@/components/GameProgressBar";
import ContextualHint from "@/components/ContextualHint";
import { useWebSocketContext } from "@/contexts/WebSocketContext";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { getPlayerDisplayName } from "@/lib/playerUtils";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function GameConnected() {
  const [, setLocation] = useLocation();
  const [message, setMessage] = useState("");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [chatStartCountdown, setChatStartCountdown] = useState<number | null>(null);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState("");
  const [waitlistName, setWaitlistName] = useState("");
  const [showWaitlistForm, setShowWaitlistForm] = useState(false);
  const { game, playerId, aiTyping, inactivityCountdown, sendMessage, leaveGame, startGame } = useWebSocketContext();
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevPlayerCountRef = useRef<number>(0);
  const prevPhaseRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lobbyTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const chatStartCountdownIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const waitMessageShownRef = useRef<boolean>(false);

  useEffect(() => {
    if (!game) {
      setLocation("/");
    } else if (game.phase === "voting") {
      setLocation(`/vote/${game.id}`);
    } else if (game.phase === "results") {
      setLocation(`/results/${game.id}`);
    }
  }, [game, setLocation]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [game?.messages, aiTyping]);

  // Mobile keyboard detection
  useEffect(() => {
    const handleResize = () => {
      // Detect if keyboard is open on mobile by checking if viewport height changed significantly
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      const fullHeight = window.screen.height;
      
      // If viewport is less than 70% of screen height, keyboard is likely open
      const keyboardOpen = viewportHeight < fullHeight * 0.7;
      setIsKeyboardOpen(keyboardOpen);

      // Scroll to bottom when keyboard opens
      if (keyboardOpen && scrollRef.current) {
        setTimeout(() => {
          scrollRef.current?.scrollTo({
            top: scrollRef.current.scrollHeight,
            behavior: 'smooth'
          });
        }, 100);
      }
    };

    // Listen to both visualViewport resize and window resize
    window.visualViewport?.addEventListener('resize', handleResize);
    window.addEventListener('resize', handleResize);

    return () => {
      window.visualViewport?.removeEventListener('resize', handleResize);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Handle input focus on mobile - scroll to ensure input is visible
  const handleInputFocus = () => {
    if (scrollRef.current && inputRef.current) {
      // Small delay to allow keyboard to appear
      setTimeout(() => {
        inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 300);
    }
  };

  // Detect long wait times in lobby and show invitation message
  useEffect(() => {
    const isInLobby = game?.phase === "lobby";
    
    if (!isInLobby) {
      // Clear timeout when leaving lobby
      if (lobbyTimeoutRef.current) {
        clearTimeout(lobbyTimeoutRef.current);
        lobbyTimeoutRef.current = null;
      }
      waitMessageShownRef.current = false;
      return;
    }

    // Set timeout for 2 minutes if not already set and message not shown
    if (!lobbyTimeoutRef.current && !waitMessageShownRef.current) {
      lobbyTimeoutRef.current = setTimeout(() => {
        if (!waitMessageShownRef.current) {
          toast({
            title: "Sorry for the wait!",
            description: "Not enough players right now. Come back at 7pm sharp when the app is most popular!",
            duration: 8000,
          });
          waitMessageShownRef.current = true;
          lobbyTimeoutRef.current = null;
        }
      }, 120000); // 2 minutes
    }

    // Don't clean up on every render - only when leaving lobby
  }, [game?.phase, toast]);

  // Detect when 4th player joins and trigger countdown
  useEffect(() => {
    if (!game || game.phase !== "lobby") {
      setCountdown(null);
      prevPlayerCountRef.current = 0;
      return;
    }

    const currentCount = game.players.length;
    const prevCount = prevPlayerCountRef.current;
    
    // Always update the ref to prevent re-triggering
    prevPlayerCountRef.current = currentCount;

    // When we reach 4 players (from less than 4)
    if (currentCount >= 4 && prevCount < 4) {
      // Clear the long wait timeout since game is starting
      if (lobbyTimeoutRef.current) {
        clearTimeout(lobbyTimeoutRef.current);
        lobbyTimeoutRef.current = null;
      }
      
      // Start 3-second countdown
      setCountdown(3);
      const countdownInterval = setInterval(() => {
        setCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(countdownInterval);
            toast({
              title: "Game starting!",
              description: "AI players are being added...",
            });
            return null;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(countdownInterval);
    }
  }, [game, toast]);

  // Detect phase change from lobby to chat and trigger countdown
  useEffect(() => {
    if (!game) {
      // Clear countdown when no game
      if (chatStartCountdownIntervalRef.current) {
        clearInterval(chatStartCountdownIntervalRef.current);
        chatStartCountdownIntervalRef.current = null;
      }
      setChatStartCountdown(null);
      return;
    }

    const currentPhase = game.phase;
    const prevPhase = prevPhaseRef.current;

    // When transitioning from lobby to chat, start countdown
    if (prevPhase === "lobby" && currentPhase === "chat") {
      // Clear any existing countdown interval
      if (chatStartCountdownIntervalRef.current) {
        clearInterval(chatStartCountdownIntervalRef.current);
      }
      
      // Start 3-second countdown
      setChatStartCountdown(3);
      chatStartCountdownIntervalRef.current = setInterval(() => {
        setChatStartCountdown((prev) => {
          if (prev === null || prev <= 1) {
            if (chatStartCountdownIntervalRef.current) {
              clearInterval(chatStartCountdownIntervalRef.current);
              chatStartCountdownIntervalRef.current = null;
            }
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    }

    // When leaving chat phase, clear countdown
    if (prevPhase === "chat" && currentPhase !== "chat") {
      if (chatStartCountdownIntervalRef.current) {
        clearInterval(chatStartCountdownIntervalRef.current);
        chatStartCountdownIntervalRef.current = null;
      }
      setChatStartCountdown(null);
    }

    // Update the ref for next comparison
    prevPhaseRef.current = currentPhase;
  }, [game?.phase]);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (chatStartCountdownIntervalRef.current) {
        clearInterval(chatStartCountdownIntervalRef.current);
        chatStartCountdownIntervalRef.current = null;
      }
    };
  }, []);

  if (!game) return null;

  const currentPlayer = game.players.find(p => p.id === playerId);
  const activePlayers = game.players.filter(p => p.status === "active");

  const handleSendMessage = () => {
    if (message.trim()) {
      sendMessage(message);
      setMessage("");
    }
  };

  const handleLeave = () => {
    leaveGame();
    setLocation("/");
  };

  const handleStart = () => {
    if (game.players.length >= 4) {
      startGame();
    }
  };

  const handleCopyLink = async () => {
    const gameUrl = `${window.location.protocol}//${window.location.host}/game/${game.id}`;
    
    // Check if clipboard API is available
    if (!navigator.clipboard) {
      // Fallback for browsers without clipboard API
      const textArea = document.createElement("textarea");
      textArea.value = gameUrl;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        document.body.removeChild(textArea);
        toast({
          title: "Link copied!",
          description: "Share it with friends to start the game faster.",
          duration: 4000,
        });
      } catch (err) {
        document.body.removeChild(textArea);
        toast({
          title: "Couldn't copy link",
          description: "Try copying the URL manually from your browser address bar.",
          variant: "destructive",
          duration: 5000,
        });
      }
      return;
    }

    // Use clipboard API
    try {
      await navigator.clipboard.writeText(gameUrl);
      toast({
        title: "Link copied!",
        description: "Share it with friends to start the game faster.",
        duration: 4000,
      });
    } catch (err) {
      toast({
        title: "Couldn't copy link",
        description: "Try copying the URL manually from your browser address bar.",
        variant: "destructive",
        duration: 5000,
      });
    }
  };

  const joinWaitlistMutation = useMutation({
    mutationFn: async (data: { email: string; name?: string }) => {
      return await apiRequest("POST", "/api/waitlist", data);
    },
    onSuccess: () => {
      toast({
        title: "You're on the waitlist!",
        description: "We'll email you when games are available.",
        duration: 5000,
      });
      setWaitlistEmail("");
      setWaitlistName("");
      setShowWaitlistForm(false);
    },
    onError: (error: any) => {
      const errorMessage = error?.error || "Unable to join waitlist. Please try again.";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
        duration: 4000,
      });
    },
  });

  const handleJoinWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!waitlistEmail) {
      toast({
        title: "Email required",
        description: "Please enter your email to join the waitlist.",
        variant: "destructive",
        duration: 3000,
      });
      return;
    }

    joinWaitlistMutation.mutate({
      email: waitlistEmail,
      name: waitlistName || undefined,
    });
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="border-b p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-display font-bold">COCKTAIL PARTY</h1>
            <PotDisplay amount={game.pot} playerCount={game.players.length} gameMode={game.gameMode} />
            {game.phase === "lobby" && (
              <Badge variant="outline">Waiting to Start</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={handleLeave} data-testid="button-leave-game">
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col">
          <div className="p-3 md:p-4 space-y-2 md:space-y-3">
            <TopicBanner topic={game.topic} roundNumber={game.roundNumber} />
            {game.phase !== "lobby" && (
              <GameProgressBar 
                currentPhase={game.phase} 
                messageCount={game.messages.length}
                maxMessages={20}
              />
            )}
            <ContextualHint phase={game.phase} messageCount={game.messages.length} />
          </div>

          {game.phase === "lobby" && (
            <div className="p-3 md:p-4 border-b bg-accent/20 space-y-3">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                {countdown !== null ? (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary text-primary-foreground font-bold text-2xl animate-pulse">
                      {countdown}
                    </div>
                    <p className="text-sm font-medium">Game starting...</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {game.players.length === 1 
                      ? "Game starting in ~15 seconds. More players will join to fill the party!"
                      : game.players.length === 2
                        ? "Game starting in ~15 seconds..."
                        : game.players.length === 3
                          ? "Waiting for 1 more player to start..."
                          : "Ready to start! Game will begin automatically..."}
                  </p>
                )}
                {game.players.length >= 4 && !countdown && (
                  <Button onClick={handleStart} className="w-full sm:w-auto" data-testid="button-start-game">
                    Start Game
                  </Button>
                )}
              </div>
              
              {game.phase === "lobby" && game.players.length < 4 && countdown === null && (
                <>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 p-3 bg-primary/10 border border-primary/20 rounded-md">
                    <div className="flex items-center gap-2 flex-1">
                      <Share2 className="h-4 w-4 text-primary flex-shrink-0" />
                      <p className="text-sm font-medium" data-testid="text-invite-message">
                        {game.players.length <= 2 
                          ? "Want more human players? Invite friends to join before the game starts!"
                          : `Need ${4 - game.players.length} more player${4 - game.players.length === 1 ? '' : 's'}? Share this link with friends to start now!`}
                      </p>
                    </div>
                    <Button 
                      onClick={handleCopyLink} 
                      variant="outline" 
                      size="sm"
                      className="w-full sm:w-auto gap-2"
                      data-testid="button-copy-link"
                    >
                      <Copy className="h-4 w-4" />
                      Copy Link
                    </Button>
                  </div>
                  
                  {!showWaitlistForm ? (
                    <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                      <span>or</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowWaitlistForm(true)}
                        className="p-0 h-auto font-normal underline"
                        data-testid="button-show-waitlist"
                      >
                        get notified when games are available
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleJoinWaitlist} className="p-3 bg-accent/30 border border-border rounded-md space-y-3">
                      <div className="flex items-center gap-2">
                        <Bell className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        <p className="text-sm font-medium">Join the waitlist for email notifications</p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Input
                          type="email"
                          placeholder="Your email"
                          value={waitlistEmail}
                          onChange={(e) => setWaitlistEmail(e.target.value)}
                          required
                          data-testid="input-waitlist-email"
                          className="text-base"
                        />
                        <Input
                          type="text"
                          placeholder="Your name (optional)"
                          value={waitlistName}
                          onChange={(e) => setWaitlistName(e.target.value)}
                          data-testid="input-waitlist-name"
                          className="text-base"
                        />
                      </div>
                      <div className="flex flex-col-reverse sm:flex-row gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setShowWaitlistForm(false);
                            setWaitlistEmail("");
                            setWaitlistName("");
                          }}
                          data-testid="button-cancel-waitlist"
                          className="w-full sm:w-auto"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          size="sm"
                          disabled={joinWaitlistMutation.isPending}
                          data-testid="button-join-waitlist"
                          className="w-full sm:flex-1 gap-2"
                        >
                          <Bell className="h-4 w-4" />
                          {joinWaitlistMutation.isPending ? "Joining..." : "Notify Me"}
                        </Button>
                      </div>
                    </form>
                  )}
                </>
              )}
            </div>
          )}

          <ScrollArea className="flex-1 px-3 md:px-4" ref={scrollRef}>
            <div className="space-y-3 pb-4 pt-2">
              {game.messages.map((msg) => {
                const msgPlayer = msg.playerId 
                  ? game.players.find(p => p.id === msg.playerId)
                  : undefined;
                const displayName = msgPlayer ? getPlayerDisplayName(msgPlayer, new Set(), game) : msg.playerName;
                return (
                  <ChatMessage
                    key={msg.id}
                    playerName={msg.playerName}
                    displayName={displayName}
                    playerColor={msg.playerColor}
                    playerPicture={msgPlayer?.picture}
                    message={msg.content}
                    timestamp={formatTime(msg.timestamp)}
                    isHost={msg.isHost}
                  />
                );
              })}
              {aiTyping && game.phase === "chat" && (
                <TypingIndicator 
                  playerName={aiTyping.playerName}
                  displayName={getPlayerDisplayName(game.players.find(p => p.id === aiTyping.playerId)!, new Set(), game)}
                />
              )}
            </div>
          </ScrollArea>

          {game.phase === "chat" && (
            <div className="border-t p-3 md:p-4">
              {chatStartCountdown !== null && (
                <div className="mb-3 p-4 bg-primary/10 border border-primary/20 rounded-lg" data-testid="chat-start-countdown">
                  <div className="flex flex-col items-center gap-3">
                    <p className="text-lg font-semibold text-center">
                      Share your thoughts on the topic in
                    </p>
                    <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary text-primary-foreground font-bold text-3xl animate-pulse">
                      {chatStartCountdown}
                    </div>
                  </div>
                </div>
              )}
              {inactivityCountdown !== null && inactivityCountdown > 0 && (
                <div className="mb-3 p-4 bg-destructive/10 border border-destructive/30 rounded-lg animate-pulse" data-testid="inactivity-countdown-banner">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-destructive">
                        ⚠️ Send a message or lose 1 point!
                      </p>
                    </div>
                    <div className="flex items-center justify-center w-12 h-12 rounded-full bg-destructive text-destructive-foreground font-bold text-xl">
                      {inactivityCountdown}
                    </div>
                  </div>
                </div>
              )}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-2">
                <p className="text-xs text-muted-foreground order-2 sm:order-1">
                  6+ words, mention "{game.topic.toLowerCase()}"
                </p>
                <Badge variant="outline" className="text-xs order-1 sm:order-2" data-testid="message-counter">
                  {game.messages.length}/20
                </Badge>
              </div>
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  placeholder={chatStartCountdown !== null ? "Wait for countdown..." : "Type your message..."}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
                  onFocus={handleInputFocus}
                  disabled={chatStartCountdown !== null}
                  className="flex-1 min-h-12 text-base"
                  data-testid="input-chat-message"
                />
                <Button 
                  onClick={handleSendMessage} 
                  size="icon" 
                  disabled={chatStartCountdown !== null}
                  className="min-h-12 min-w-12"
                  data-testid="button-send-message"
                >
                  <Send className="h-5 w-5" />
                </Button>
              </div>
            </div>
          )}
        </div>

        <aside className="w-64 border-l p-4 hidden md:block">
          <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
            Players ({activePlayers.length})
          </h3>
          <div className="space-y-2">
            {game.players.map((player) => (
              <PlayerListItem
                key={player.id}
                name={player.name}
                displayName={getPlayerDisplayName(player, new Set(), game)}
                color={player.color}
                age={player.age}
                gameType={game.gameType}
                picture={player.picture}
                city={player.city}
                status={player.status}
                isCurrentPlayer={player.id === playerId}
              />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
