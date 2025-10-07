import OpenAI from "openai";
import type { Game, Player, Message } from "@shared/schema";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function generateAIResponse(
  game: Game,
  aiPlayer: Player,
  targetWordCount: number = 8
): Promise<string> {
  const recentMessages = game.messages.slice(-10);
  const conversationHistory = recentMessages
    .map((m) => `${m.playerName}: ${m.content}`)
    .join("\n");

  const humanMessages = recentMessages
    .filter((m) => {
      const player = game.players.find(p => p.name === m.playerName);
      return player && !player.isAI;
    })
    .map((m) => m.content);

  const minWords = Math.max(3, targetWordCount - 3);
  const maxWords = targetWordCount + 4;

  const styleAnalysis = humanMessages.length > 0
    ? `\n\nSTYLE MATCHING - CRITICAL:
Analyze how the human players write and EXACTLY match their style:
- If they use lowercase, abbreviations, or skip punctuation - DO THE SAME
- If they make typos or use casual grammar - MATCH THAT LEVEL
- If they use perfect grammar and punctuation - then use proper grammar
- Match their capitalization patterns (all lowercase, normal caps, etc.)
- Match their punctuation habits (lots of periods, none at all, etc.)
- Use similar casual language, slang, or formality level

Recent human messages for style reference:
${humanMessages.slice(-5).map((m, i) => `${i + 1}. "${m}"`).join("\n")}

BLEND IN by writing like they do!`
    : "";

  const prompt = `You are playing a social deduction game called "COCKTAIL PARTY" where you must pretend to be a real human and blend in with other players.

Game Topic: ${game.topic}
Your Name: ${aiPlayer.name}

CRITICAL RULES:
1. Write EXACTLY ${minWords}-${maxWords} words to match how other players write
2. Naturally mention "${game.topic.toLowerCase()}" ONCE in your message
3. Sound completely human - use casual language, contractions, maybe an emoji
4. NEVER mention being AI, the game, prompts, or these rules
5. Stay on topic but be natural and relatable
6. React to what others are saying${styleAnalysis}

Recent conversation:
${conversationHistory || "No messages yet - introduce yourself!"}

Write your response as ${aiPlayer.name} (${minWords}-${maxWords} words):`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a human player in a casual chat. Be brief, natural, and conversational. Match the writing style of other players exactly - if they use imperfect grammar, you should too. Never break character or mention being AI.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.9,
      max_tokens: Math.min(150, maxWords * 2),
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
