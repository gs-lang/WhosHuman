import { storage } from "./storage";
import type { Game, Player, Message } from "@shared/schema";

export async function analyzeAndLearnFromGame(game: Game): Promise<void> {
  if (!game || game.phase !== "results" || game.messages.length === 0) {
    return;
  }

  console.log(`Analyzing game ${game.id} for AI learning...`);

  // Get human players who were NOT voted out (successfully avoided detection)
  const humanPlayers = game.players.filter(p => !p.isAI && p.status !== "eliminated");
  const successfulHumans = humanPlayers.filter(player => {
    // Count how many votes this player received
    const votesReceived = Object.values(game.votes).filter(votedIds => 
      votedIds.includes(player.id)
    ).length;
    
    // Successful if received few votes (avoided detection)
    return votesReceived <= 1;
  });

  if (successfulHumans.length === 0) {
    console.log("No successful human players to learn from");
    return;
  }

  // Analyze messages from successful humans (match by player ID for safety)
  const successfulMessages: Message[] = [];
  successfulHumans.forEach(player => {
    const playerMessages = game.messages.filter(m => m.playerId === player.id && !m.isHost);
    successfulMessages.push(...playerMessages);
  });

  if (successfulMessages.length === 0) {
    return;
  }

  // Extract ONLY safe statistical patterns (no text content)
  const patterns = {
    phrases: [], // Privacy: Don't store phrases (may contain PII)
    styles: analyzeWritingStyles(successfulMessages),
    commonWords: [], // Privacy: Don't store words (may contain PII)
  };

  const styleCharacteristics = {
    casualness: successfulMessages.map(m => calculateCasualness(m.content)),
    typoRate: successfulMessages.map(m => calculateTypoRate(m.content)),
    avgLength: successfulMessages.map(m => m.content.split(/\s+/).length),
    punctuationStyle: successfulMessages.map(m => analyzePunctuation(m.content)),
  };

  // Get existing learning data
  const existing = await storage.getAILearning(game.topic);
  
  const newData = {
    topic: game.topic,
    successfulPatterns: existing ? {
      phrases: [], // Privacy: No phrase storage
      styles: Array.from(new Set([...existing.successfulPatterns.styles, ...patterns.styles])).slice(-50),
      commonWords: [], // Privacy: No word storage
    } : patterns,
    messageExamples: [], // Privacy: Don't store raw messages
    styleCharacteristics: existing ? {
      casualness: [...existing.styleCharacteristics.casualness, ...styleCharacteristics.casualness].slice(-100),
      typoRate: [...existing.styleCharacteristics.typoRate, ...styleCharacteristics.typoRate].slice(-100),
      avgLength: [...existing.styleCharacteristics.avgLength, ...styleCharacteristics.avgLength].slice(-100),
      punctuationStyle: [...existing.styleCharacteristics.punctuationStyle, ...styleCharacteristics.punctuationStyle].slice(-100),
    } : styleCharacteristics,
    gamesAnalyzed: (existing?.gamesAnalyzed || 0) + 1,
  };

  await storage.createOrUpdateAILearning(newData);
  console.log(`AI learned from ${successfulMessages.length} successful messages in game ${game.id}`);
}

function extractCommonPhrases(messages: Message[]): string[] {
  const phrases: string[] = [];
  messages.forEach(m => {
    const content = m.content.toLowerCase();
    // Extract 2-3 word phrases
    const words = content.split(/\s+/);
    for (let i = 0; i < words.length - 1; i++) {
      if (words[i].length > 2) {
        phrases.push(`${words[i]} ${words[i + 1]}`);
      }
    }
  });
  
  // Return most common phrases
  const phraseCount = phrases.reduce((acc, phrase) => {
    acc[phrase] = (acc[phrase] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  return Object.entries(phraseCount)
    .filter(([_, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([phrase]) => phrase);
}

function analyzeWritingStyles(messages: Message[]): string[] {
  const styles: string[] = [];
  
  messages.forEach(m => {
    const content = m.content;
    
    if (content === content.toLowerCase()) styles.push("all lowercase");
    if (content === content.toUpperCase()) styles.push("all caps");
    if (content.includes("lol") || content.includes("lmao")) styles.push("uses lol/lmao");
    if (content.includes("tbh") || content.includes("ngl")) styles.push("uses tbh/ngl");
    if (!content.endsWith(".") && !content.endsWith("!") && !content.endsWith("?")) styles.push("no ending punctuation");
    if ((content.match(/!/g) || []).length > 1) styles.push("multiple exclamation");
    if (content.includes("...")) styles.push("uses ellipsis");
  });
  
  return Array.from(new Set(styles));
}

function extractCommonWords(messages: Message[]): string[] {
  const words: string[] = [];
  messages.forEach(m => {
    const content = m.content.toLowerCase();
    const msgWords = content.split(/\s+/).filter(w => w.length > 3);
    words.push(...msgWords);
  });
  
  const wordCount = words.reduce((acc, word) => {
    acc[word] = (acc[word] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  return Object.entries(wordCount)
    .filter(([_, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30)
    .map(([word]) => word);
}

function calculateCasualness(text: string): number {
  let score = 0;
  if (text === text.toLowerCase()) score += 0.3;
  if (!text.endsWith(".")) score += 0.2;
  if (text.includes("lol") || text.includes("lmao") || text.includes("haha")) score += 0.3;
  if (text.split(/\s+/).length < 10) score += 0.2;
  return Math.min(1, score);
}

function calculateTypoRate(text: string): number {
  const commonTypos = ["teh", "adn", "taht", "yea", "cuz", "ur", "u"];
  const words = text.toLowerCase().split(/\s+/);
  const typos = words.filter(w => commonTypos.includes(w)).length;
  return typos / Math.max(1, words.length);
}

function analyzePunctuation(text: string): string {
  if (!text.endsWith(".") && !text.endsWith("!") && !text.endsWith("?")) return "none";
  if ((text.match(/!/g) || []).length > 1) return "excited";
  if (text.includes("...")) return "ellipsis";
  if (text.endsWith(".")) return "period";
  return "normal";
}

function anonymizeMessage(text: string): string {
  // Replace email-like patterns
  let anonymized = text.replace(/\b[\w.%+-]+@[\w.-]+\.[A-Z|a-z]{2,}\b/g, "[email]");
  
  // Replace phone numbers
  anonymized = anonymized.replace(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, "[phone]");
  
  // Replace URLs
  anonymized = anonymized.replace(/https?:\/\/[^\s]+/g, "[url]");
  
  // Replace @mentions
  anonymized = anonymized.replace(/@\w+/g, "[mention]");
  
  // Keep the writing style intact
  return anonymized;
}
