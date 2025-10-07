import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, LogOut } from "lucide-react";
import ChatMessage from "./ChatMessage";
import TopicBanner from "./TopicBanner";
import PlayerListItem from "./PlayerListItem";
import PotDisplay from "./PotDisplay";
import ThemeToggle from "./ThemeToggle";

export default function GameRoom() {
  const [message, setMessage] = useState("");
  const [phase, setPhase] = useState<"chat" | "voting">("chat");

  const players = [
    { name: "Diego Martinez", color: "#8b5cf6", status: "active" as const },
    { name: "Priya Patel", color: "#06b6d4", status: "active" as const },
    { name: "Sam Wilson", color: "#f59e0b", status: "active" as const },
    { name: "Alex Chen", color: "#ef4444", status: "eliminated" as const },
    { name: "Jordan Lee", color: "#10b981", status: "active" as const },
    { name: "Taylor Swift", color: "#f43f5e", status: "active" as const },
  ];

  const messages = [
    {
      isHost: true,
      playerName: "Host",
      playerColor: "#8b5cf6",
      message: "Welcome to COCKTAIL PARTY — today's theme is Immigration and Identity. Everyone get started, introduce yourself.",
      timestamp: "10:30 AM",
    },
    {
      isHost: false,
      playerName: "Diego Martinez",
      playerColor: "#8b5cf6",
      message: "Hey I'm Diego, I work in logistics out of Miami. Big soccer fan, and honestly immigration's made my city feel like one big family",
      timestamp: "10:31 AM",
    },
    {
      isHost: false,
      playerName: "Priya Patel",
      playerColor: "#06b6d4",
      message: "I'm Priya! Product designer in Austin. My parents moved here from India, so I guess immigration is literally my origin story lol.",
      timestamp: "10:31 AM",
    },
    {
      isHost: false,
      playerName: "Sam Wilson",
      playerColor: "#f59e0b",
      message: "Hi all, I'm Sam from Portland. I do freelance editing and drink way too much coffee.",
      timestamp: "10:32 AM",
    },
  ];

  const handleSendMessage = () => {
    if (message.trim()) {
      console.log("Sending message:", message);
      setMessage("");
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      <header className="border-b p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-display font-bold">COCKTAIL PARTY</h1>
            <PotDisplay amount={30} playerCount={6} />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="icon" data-testid="button-leave-game">
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col">
          <div className="p-4">
            <TopicBanner topic="Immigration and Identity" roundNumber={1} />
          </div>

          <ScrollArea className="flex-1 px-4">
            <div className="space-y-3 pb-4">
              {messages.map((msg, i) => (
                <ChatMessage key={i} {...msg} />
              ))}
            </div>
          </ScrollArea>

          <div className="border-t p-4">
            <div className="flex gap-2">
              <Input
                placeholder="Type your message (min 6 words)..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                className="flex-1"
                data-testid="input-chat-message"
              />
              <Button onClick={handleSendMessage} size="icon" data-testid="button-send-message">
                <Send className="h-5 w-5" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Remember: 6+ words, mention "immigration" naturally
            </p>
          </div>
        </div>

        <aside className="w-64 border-l p-4 hidden md:block">
          <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
            Players ({players.filter(p => p.status !== "eliminated").length})
          </h3>
          <div className="space-y-2">
            {players.map((player) => (
              <PlayerListItem
                key={player.name}
                name={player.name}
                color={player.color}
                status={player.status}
                isCurrentPlayer={player.name === "Diego Martinez"}
              />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
