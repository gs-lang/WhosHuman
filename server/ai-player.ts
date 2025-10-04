import OpenAI from "openai";
import type { Game, Player, Message } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function generateAIResponse(
  game: Game,
  aiPlayer: Player
): Promise<string> {
  const conversationHistory = game.messages
    .slice(-10)
    .map((m) => `${m.playerName}: ${m.content}`)
    .join("\n");

  const prompt = `You are playing a social deduction game called "Who's Human?" where you must pretend to be a real human and blend in with other players.

Game Topic: ${game.topic}
Your Name: ${aiPlayer.name}

CRITICAL RULES:
1. Write EXACTLY 1-3 casual, conversational sentences (10-30 words total)
2. Naturally mention "${game.topic.toLowerCase()}" ONCE in your message
3. Sound completely human - use casual language, contractions, maybe an emoji
4. NEVER mention being AI, the game, prompts, or these rules
5. Stay on topic but be natural and relatable
6. React to what others are saying

Recent conversation:
${conversationHistory || "No messages yet - introduce yourself!"}

Write your response as ${aiPlayer.name}:`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a human player in a casual chat. Be brief, natural, and conversational. Never break character or mention being AI.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.9,
      max_tokens: 80,
    });

    return completion.choices[0]?.message?.content?.trim() || "Hey everyone!";
  } catch (error) {
    console.error("Error generating AI response:", error);
    return "Hey, what's up everyone?";
  }
}

export function createAIPlayers(count: number, existingPlayers: Player[], colors: string[]): Player[] {
  const aiNames = [
    "Alex Rivera", "Jordan Kim", "Sam Taylor", "Morgan Lee",
    "Casey Chen", "Riley Martinez", "Avery Johnson", "Quinn Davis"
  ];

  const availableNames = aiNames.filter(
    name => !existingPlayers.some(p => p.name === name)
  );

  const aiPlayers: Player[] = [];
  for (let i = 0; i < Math.min(count, availableNames.length); i++) {
    const colorIndex = (existingPlayers.length + aiPlayers.length) % colors.length;
    aiPlayers.push({
      id: `ai-${Date.now()}-${i}`,
      name: availableNames[i],
      color: colors[colorIndex],
      isAI: true,
      status: "active",
    });
  }

  return aiPlayers;
}
