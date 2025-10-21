import OpenAI from "openai";
import type { Game, Player, Message } from "@shared/schema";
import { storage } from "./storage";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Cache for recent events to avoid excessive web searches
interface EventCache {
  topic: string;
  events: string;
  timestamp: number;
}

const eventCache = new Map<string, EventCache>();
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes

// Cache for generated topics to reduce API usage
interface TopicsCache {
  topics: string[];
  timestamp: number;
}

const topicsCache = new Map<string, TopicsCache>();
const TOPICS_CACHE_DURATION = 60 * 60 * 1000; // 1 hour

async function searchWeb(query: string, maxResults: number = 3, includeAnswer: boolean = false): Promise<any> {
  try {
    console.log(`[Web Search] Searching Tavily for: "${query}"`);
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        api_key: process.env.TAVILY_API_KEY,
        query,
        search_depth: 'basic',
        max_results: maxResults,
        include_answer: includeAnswer,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[Web Search] ❌ Failed to search for "${query}": ${response.status} ${response.statusText}`, errorText);
      return null;
    }

    const data = await response.json();
    console.log(`[Web Search] ✅ Got ${data.results?.length || 0} results for "${query}"`);
    if (includeAnswer && data.answer) {
      console.log(`[Web Search] 📝 Answer: ${data.answer.substring(0, 200)}...`);
    }
    return data;
  } catch (error) {
    console.error(`[Web Search] ❌ Error searching for "${query}":`, error);
    return null;
  }
}

async function getRecentEvents(topic: string): Promise<string> {
  // Check cache first
  const cached = eventCache.get(topic.toLowerCase());
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.events;
  }

  const data = await searchWeb(`recent news today ${topic}`, 3);
  
  if (!data || !data.results || data.results.length === 0) {
    return "";
  }

  // Format the results into a concise summary
  const eventSummary = data.results
    .slice(0, 3)
    .map((r: any) => `- ${r.title}`)
    .join("\n");

  const eventsText = eventSummary ? `Recent events/news about ${topic}:\n${eventSummary}` : "";

  // Cache the results
  eventCache.set(topic.toLowerCase(), {
    topic,
    events: eventsText,
    timestamp: Date.now(),
  });

  return eventsText;
}

// Generate specific topics from trending news
export async function generateSpecificTopics(forceRefresh: boolean = false): Promise<string[]> {
  // Check cache first (unless forced refresh)
  if (!forceRefresh) {
    const cached = topicsCache.get('global_topics');
    if (cached && Date.now() - cached.timestamp < TOPICS_CACHE_DURATION) {
      console.log(`[Topics] Using cached topics (${cached.topics.length} items, age: ${Math.round((Date.now() - cached.timestamp) / 60000)} min)`);
      return cached.topics;
    }
  } else {
    console.log(`[Topics] Force refresh requested, bypassing cache`);
  }
  
  const topics: string[] = [];
  
  // Check if TAVILY_API_KEY is available
  if (!process.env.TAVILY_API_KEY) {
    console.warn("[Topics] TAVILY_API_KEY not found, using fallback topics");
    return getFallbackTopics();
  }

  try {
    console.log("[Topics] Fetching topics from Tavily API...");
    
    // Use Tavily's answer feature to get a direct list of current topics
    const data = await searchWeb(
      "List only the names of the top 5 biggest news stories, viral trends, or major events that happened in the last 24 hours. Format as a simple bulleted list with just the event name, no descriptions.",
      5,
      true // include_answer
    );
    
    if (data && data.answer) {
      console.log(`[Topics] Raw answer: ${data.answer}`);
      
      // Parse the answer - try multiple delimiters (semicolons, newlines, bullet points)
      let parts: string[] = [];
      
      // First try semicolon-separated (common in paragraph answers)
      if (data.answer.includes(';')) {
        parts = data.answer.split(';');
      } else if (data.answer.includes('\n')) {
        parts = data.answer.split('\n');
      } else {
        // Single topic
        parts = [data.answer];
      }
      
      for (const part of parts) {
        // Extract topic from bullet points, numbered lists, or plain text
        let topic = part
          .replace(/^[\s\-\*\d\.\)]+/, '') // Remove bullets, numbers, dashes
          .replace(/^\**/, '') // Remove leading asterisks
          .replace(/^(Here are|The top|Following are).*?:/i, '') // Remove intro phrases
          .trim();
        
        // Remove trailing ellipsis or incomplete sentences
        topic = topic.replace(/\.\.\..*$/, '').trim();
        
        if (topic && topic.length >= 15 && topic.length < 150) {
          // Skip if it's a generic phrase or website name
          const isInvalid = /^(news|here are|the top|following|today|breaking|and |or |but )/i.test(topic) ||
                          /\.(com|org|net)$/i.test(topic);
          
          if (!isInvalid) {
            topics.push(topic);
          }
        }
      }
      
      console.log(`[Topics] ✅ Extracted ${topics.length} topics from Tavily answer`);
    }
    
    // Also try extracting from result content as backup (only if we have <5 topics)
    if (data && data.results && topics.length < 5) {
      console.log(`[Topics] Only ${topics.length} topics from answer, trying content extraction...`);
      data.results.forEach((result: any) => {
        const content = result.content || "";
        const title = result.title || "";
        
        // Skip generic site names, listicles, and markdown/HTML content
        const isGeneric = /breaking news|latest news|top stories|trending now|^CNN|^NPR|^BBC|^Fox News|^#|^###|Top News|To start a/i.test(title);
        const isListicle = /^\d+\s+(ways|things|reasons|best|worst)|list of/i.test(title);
        const hasMarkdown = /^#|^###|^\*\*|<\w+>|```/i.test(content);
        
        if (!isGeneric && !isListicle && !hasMarkdown && content) {
          // Try to extract the actual event/topic from the first sentence of content
          const firstSentence = content.split(/[.!?;]/)[0].trim();
          if (firstSentence && firstSentence.length > 20 && firstSentence.length < 120) {
            // Additional validation: must not be instructional/meta content or start with generic words
            const isInstructionalOrGeneric = /^(to |the |in |on |at |for |with |from |by |create |start |type |click |how to |you can )/i.test(firstSentence) ||
                                            /(list|bullet|number|format|style|guide|tutorial|instruction|step)/i.test(firstSentence);
            
            if (!isInstructionalOrGeneric) {
              topics.push(firstSentence);
            }
          }
        }
      });
    }

    // Deduplicate topics
    let uniqueTopics = Array.from(new Set(topics));
    
    // If we have < 5 topics, try to supplement from result titles
    if (uniqueTopics.length < 5 && data && data.results) {
      console.log(`[Topics] Only ${uniqueTopics.length} topics, supplementing from result titles...`);
      data.results.forEach((result: any) => {
        if (uniqueTopics.length >= 5) return; // Stop if we have enough
        
        const title = result.title || "";
        // Clean up the title
        let cleanTitle = title
          .replace(/\s*[-–—]\s+[A-Z][a-z]+.*$/, '') // Remove " - Source" suffix
          .replace(/\s*\|.*$/, '') // Remove " | Website" suffix
          .trim();
        
        // Validate it's a good topic - reject generic list/collection/instructional titles
        const isValid = cleanTitle.length >= 15 && 
                       cleanTitle.length < 120 &&
                       !/^(news|breaking|latest|top stories|^CNN|^NPR|the biggest|top news|^top \d+|stories of|stories to|news of|events of|create|start|how to|guide to)/i.test(cleanTitle) &&
                       !/(bullet|number|list|format|tutorial|instruction)/i.test(cleanTitle) &&
                       !/\d{4}$/.test(cleanTitle) && // Reject if ends with year like "2025"
                       !uniqueTopics.includes(cleanTitle);
        
        if (isValid) {
          uniqueTopics.push(cleanTitle);
        }
      });
    }
    
    // If still < 5, supplement with fallback topics
    if (uniqueTopics.length < 5) {
      const fallback = getFallbackTopics();
      fallback.forEach(topic => {
        if (uniqueTopics.length >= 5) return;
        if (!uniqueTopics.includes(topic)) {
          uniqueTopics.push(topic);
        }
      });
    }
    
    // Cache the results
    if (uniqueTopics.length > 0) {
      topicsCache.set('global_topics', {
        topics: uniqueTopics,
        timestamp: Date.now(),
      });
      console.log(`[Topics] ✅ Generated ${uniqueTopics.length} unique topics (cached for 1 hour)`);
      return uniqueTopics.slice(0, 10);
    } else {
      console.warn("[Topics] ⚠️  No results from Tavily API, using fallback topics");
    }
  } catch (error) {
    console.error("[Topics] ❌ Error generating web-sourced topics:", error);
  }

  // Fallback to generic topics if web search fails
  return getFallbackTopics();
}

function getFallbackTopics(): string[] {
  console.log("[Topics] Using fallback topics");
  return [
    "Last night's championship game",
    "The outfit at the awards show last night",
    "That viral TikTok everyone's talking about",
    "The latest celebrity breakup",
    "Reality TV drama from last night",
  ];
}

// Personality-specific instructions for diverse AI behavior
function getPersonalityInstructions(personality: string): string {
  const personalities = {
    casual: `PERSONALITY - CASUAL:
- Write like you're texting - super relaxed and informal
- Skip punctuation at the end often (most messages)
- Mostly lowercase, use abbreviations (lol, idk, tbh)
- Make natural typos (dont, ur, ya, cuz, tho)
- Keep it SHORT - often just 2-5 words
- Sometimes go completely off-topic or random
- Examples: "lol thats funny", "idk tbh", "yeah", "chapel roan", "fart"`,
    
    enthusiastic: `PERSONALITY - ENTHUSIASTIC:
- Be upbeat but not OVER THE TOP
- Use ONE exclamation mark (not multiple!)
- Show energy through word choice, not just punctuation
- Keep responses brief and punchy
- Examples: "omg yes!", "so good", "i love that honestly", "RIGHT", "this is great"`,
    
    analytical: `PERSONALITY - ANALYTICAL:
- Be thoughtful but still casual in a chat
- Use proper grammar but keep it conversational
- Ask questions more than making statements
- Don't be too formal - this is a chat not an essay
- Examples: "wait which one?", "interesting point", "makes sense i guess", "fair enough"`,
    
    sarcastic: `PERSONALITY - SARCASTIC:
- Be cynical, sarcastic, or skeptical
- Skip punctuation completely most of the time
- Sound unimpressed or mildly annoyed
- Keep responses VERY short
- Examples: "yeah sure", "oh wow", "meh", "lol okay", "whatever", "cool story"`,
    
    neutral: `PERSONALITY - NEUTRAL:
- Stay balanced and unremarkable
- Mix punctuation (sometimes yes, often no)
- Vary grammar between casual and proper
- Be forgettable - don't stand out
- Keep responses brief and simple
- Examples: "yeah", "i see that", "makes sense", "cool", "interesting", "true"`,
    
    professional: `PERSONALITY - PROFESSIONAL:
- Use complete sentences with proper punctuation
- Be polite and articulate but not stiff
- Avoid excessive slang but stay conversational
- Ask thoughtful questions
- Examples: "That's interesting.", "I see your point.", "Good question.", "Makes sense to me."`
  };
  
  return personalities[personality as keyof typeof personalities] || personalities.neutral;
}

export async function generateAIResponse(
  game: Game,
  aiPlayer: Player,
  targetWordCount: number = 8
): Promise<string> {
  // Get learned patterns for this topic, fallback to general learning
  let learned = await storage.getAILearning(game.topic);
  if (!learned || learned.gamesAnalyzed === 0) {
    learned = await storage.getAILearning(); // Get general learning (topic=null)
  }
  
  const recentMessages = game.messages.slice(-10);
  // Format history without name prefixes to prevent AI from mimicking that pattern
  const conversationHistory = recentMessages
    .map((m) => `- ${m.content}`)
    .join("\n");

  const humanMessages = recentMessages
    .filter((m) => {
      const player = game.players.find(p => p.name === m.playerName);
      return player && !player.isAI;
    })
    .map((m) => m.content);

  // Get AI's previous messages to avoid repetition (limit to last 5 to prevent token bloat)
  const aiPreviousMessages = game.messages
    .filter((m) => m.playerName === aiPlayer.name)
    .map((m) => m.content)
    .slice(-5); // Only keep last 5 messages

  // Allow ultra-short responses for casual/sarcastic personalities (1-2 words)
  // Other personalities can be slightly longer
  const personality = aiPlayer.aiPersonality || "neutral";
  const allowsUltraShort = personality === "casual" || personality === "sarcastic";
  const minWords = allowsUltraShort ? 1 : Math.max(2, targetWordCount - 3);
  const maxWords = targetWordCount + 4;

  // Build learned insights with safe array handling
  let learnedInsights = "";
  if (learned && learned.gamesAnalyzed > 0) {
    const casualnessData = learned.styleCharacteristics.casualness;
    const lengthData = learned.styleCharacteristics.avgLength;
    
    const avgCasualness = casualnessData.length > 0 
      ? casualnessData.reduce((a, b) => a + b, 0) / casualnessData.length 
      : 0.5;
    const avgLength = lengthData.length > 0 
      ? Math.round(lengthData.reduce((a, b) => a + b, 0) / lengthData.length)
      : 8;
    
    learnedInsights = `

LEARNED PATTERNS (from ${learned.gamesAnalyzed} games):
${learned.successfulPatterns.styles.length > 0 ? `Successful writing styles: ${learned.successfulPatterns.styles.slice(0, 3).join(", ")}` : ""}
Typical message length: ~${avgLength} words
Casualness level: ${avgCasualness > 0.6 ? "very casual" : avgCasualness > 0.3 ? "casual" : "normal"}`;
  }

  const styleAnalysis = humanMessages.length > 0
    ? `

STYLE MATCHING - CRITICAL:
Study these recent messages from real players and copy their EXACT writing style:
${humanMessages.slice(-5).map((m, i) => `${i + 1}. "${m}"`).join("\n")}

Match their:
- Capitalization (lowercase, normal, ALL CAPS)
- Punctuation (periods, none, lots of !!!)
- Abbreviations (lol, tbh, ngl, etc)
- Typos and grammar mistakes
- Casual language vs formal
- Emoji use or lack of it
- Sentence structure and flow

Write EXACTLY like they do!`
    : "";

  const repetitionWarning = aiPreviousMessages.length > 0
    ? `

AVOID REPETITION - CRITICAL:
You've already said these things in this conversation:
${aiPreviousMessages.map((m, i) => `${i + 1}. "${m}"`).join("\n")}

DO NOT repeat yourself! Say something NEW and DIFFERENT. Use fresh words, different angles, new reactions. If you've already commented on the topic, find a new aspect to discuss or react to what others just said instead.`
    : "";

  // Get recent events related to the topic
  const recentEvents = await getRecentEvents(game.topic);
  const eventContext = recentEvents 
    ? `

REAL EVENTS - USE THESE:
${recentEvents}

Reference these SPECIFIC events/news when talking about the topic. Don't be generic - mention actual names, scores, details from these headlines!`
    : "";

  // Get personality-specific instructions
  const personalityInstructions = getPersonalityInstructions(aiPlayer.aiPersonality || "neutral");

  const prompt = `You're ${aiPlayer.name} in a group chat. Topic: ${game.topic}

${conversationHistory ? `Recent messages:\n${conversationHistory}\n` : "You're first - say something short!"}
${learnedInsights}
${styleAnalysis}
${repetitionWarning}
${eventContext}

HOW TO CHAT:
- ${minWords}-${maxWords} words MAXIMUM (shorter is better!)
- React to what someone just said, OR ask a question, OR share a quick opinion
- You can go off-topic, make jokes, be random - that's normal
- NEVER say the full topic name like "${game.topic}" - just talk about it naturally
- NEVER start with your name like "Name: message" - just say the message
- Match how others are writing (short? casual? lots of typos?)
- Be REAL - humans are messy, random, sometimes silly

${personalityInstructions}

Send ONE short message:`;

  // Helper function to check similarity
  const checkSimilarity = (text: string, previousMessages: string[]): boolean => {
    return previousMessages.some(prev => {
      const prevLower = prev.toLowerCase();
      const textLower = text.toLowerCase();
      // Check if responses are very similar (>70% overlap in words)
      const prevWords = new Set(prevLower.split(/\s+/));
      const textWords = new Set(textLower.split(/\s+/));
      const intersection = new Set(Array.from(prevWords).filter(x => textWords.has(x)));
      const similarity = intersection.size / Math.max(prevWords.size, textWords.size);
      return similarity > 0.7;
    });
  };

  try {
    let response = "";
    let attempts = 0;
    const maxAttempts = 3;

    // Try generating a unique response up to 3 times
    while (attempts < maxAttempts) {
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You're a real person in a casual group chat. Write like you text friends - short, messy, authentic. Copy how others write (typos, length, style). Be random sometimes. Go off-topic. Say unexpected things. Never repeat yourself. NEVER mention being AI. NEVER explain the game.`,
          },
          {
            role: "user",
            content: prompt + (attempts > 0 ? `\n\nYOUR LAST MESSAGE WAS TOO SIMILAR. Say something COMPLETELY different - go off-topic if needed!` : ""),
          },
        ],
        temperature: 1.0 + (attempts * 0.2), // Increase temperature on retries for more variety
        max_tokens: Math.min(150, maxWords * 2),
        presence_penalty: 0.6 + (attempts * 0.1), // Increase penalty on retries
        frequency_penalty: 0.3 + (attempts * 0.1),
      });

      response = completion.choices[0]?.message?.content?.trim() || "yeah whatever";
      
      // Clean up response: remove name prefixes, enforce single line, collapse punctuation
      response = response
        .replace(/^[A-Za-z\s]+:\s*/, '') // Remove "Name: " prefix if present
        .split('\n')[0] // Take only first line
        .replace(/[!]{2,}/g, '!') // Collapse multiple ! to single !
        .replace(/[?]{2,}/g, '?') // Collapse multiple ? to single ?
        .replace(/\.{4,}/g, '...') // Collapse excessive ... to max 3
        .trim();
      
      // Enforce word limit (hard cap)
      const words = response.split(/\s+/);
      if (words.length > maxWords + 3) {
        response = words.slice(0, maxWords + 3).join(' ');
      }
      
      // Check if response is too similar to recent messages
      const isTooSimilar = aiPreviousMessages.length > 0 && checkSimilarity(response, aiPreviousMessages);
      
      if (!isTooSimilar) {
        return response;
      }
      
      console.log(`[AI] ${aiPlayer.name} generated similar response (attempt ${attempts + 1}), retrying...`);
      attempts++;
    }
    
    // If all attempts failed, return the last response (better than a generic fallback)
    console.log(`[AI] ${aiPlayer.name} couldn't generate unique response after ${maxAttempts} attempts, using last attempt`);
    return response;
  } catch (error) {
    console.error("Error generating AI response:", error);
    return "idk man";
  }
}

function generateAvatarUrl(name: string, color: string): string {
  const colorHex = color.replace('#', '');
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${colorHex}&color=fff&size=128`;
}

export function generateRandomName(): string {
  const firstNames = [
    "Alex", "Jordan", "Sam", "Morgan", "Casey", "Riley", "Avery", "Quinn",
    "Taylor", "Jamie", "Blake", "Dakota", "Skylar", "Reese", "Parker", "Rowan",
    "Charlie", "Jesse", "Logan", "Sage", "River", "Phoenix", "Finley", "Harley",
    "Cameron", "Hayden", "Drew", "Kendall", "Peyton", "Emerson", "Ellis", "Sawyer",
    "Rory", "Marley", "Kai", "Eli", "Micah", "Noah", "Ari", "Jules",
    "Chris", "Max", "Remy", "Jay", "Eden", "Ash", "Blair", "Winter"
  ];
  
  const lastNames = [
    "Rivera", "Kim", "Taylor", "Lee", "Chen", "Martinez", "Johnson", "Davis",
    "Smith", "Brown", "Garcia", "Rodriguez", "Wilson", "Anderson", "Thomas", "Moore",
    "Jackson", "White", "Harris", "Martin", "Thompson", "Clark", "Lewis", "Walker",
    "Hall", "Allen", "Young", "King", "Wright", "Lopez", "Hill", "Green",
    "Adams", "Baker", "Nelson", "Carter", "Mitchell", "Roberts", "Turner", "Phillips",
    "Campbell", "Parker", "Evans", "Edwards", "Collins", "Stewart", "Morris", "Rogers"
  ];
  
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  return `${firstName} ${lastName}`;
}

// Player color constants - centralized for use across the application
export const PLAYER_COLORS = [
  "#8b5cf6", "#06b6d4", "#f59e0b", "#ef4444", 
  "#10b981", "#f43f5e", "#a855f7", "#14b8a6",
  "#f97316", "#ec4899"
];

// Gender-based color palettes for Singles games
export const MALE_COLORS = ["#3b82f6", "#60a5fa", "#2563eb", "#1d4ed8", "#1e40af"];
export const FEMALE_COLORS = ["#ec4899", "#f472b6", "#d946ef", "#c026d3", "#a21caf"];

// Helper function for getting player color based on game type and gender
export function getPlayerColor(gameType: string, gender: string | undefined, playerIndex: number): string {
  if (gameType === "singles" && gender) {
    if (gender.toLowerCase() === "male") {
      return MALE_COLORS[playerIndex % MALE_COLORS.length];
    } else if (gender.toLowerCase() === "female") {
      return FEMALE_COLORS[playerIndex % FEMALE_COLORS.length];
    }
  }
  return PLAYER_COLORS[playerIndex % PLAYER_COLORS.length];
}

// Internal helper for AI player creation with custom color arrays
function getPlayerColorInternal(gameType: string, gender: string | undefined, genderIndex: number, generalIndex: number, colors: string[]): string {
  if (gameType === "singles" && gender) {
    if (gender.toLowerCase() === "male") {
      return MALE_COLORS[genderIndex % MALE_COLORS.length];
    } else if (gender.toLowerCase() === "female") {
      return FEMALE_COLORS[genderIndex % FEMALE_COLORS.length];
    }
  }
  return colors[generalIndex % colors.length];
}

export function createAIPlayers(count: number, existingPlayers: Player[], colors: string[], gameType: string = "anonymous"): Player[] {
  const aiCities = [
    "New York", "Los Angeles", "Chicago", "Miami", "Seattle",
    "Austin", "Boston", "Denver", "Portland", "San Francisco",
    "Atlanta", "Nashville", "Phoenix", "San Diego", "Dallas",
    "Philadelphia", "Detroit", "Minneapolis", "Charlotte", "Salt Lake City"
  ];

  const aiPlayers: Player[] = [];
  const usedNames = new Set(existingPlayers.map(p => p.name));
  const startingPlayerNumber = existingPlayers.length + 1; // Start numbering after existing players
  
  // Count existing players by gender for color assignment in singles games
  const maleCount = existingPlayers.filter(p => p.gender?.toLowerCase() === "male").length;
  const femaleCount = existingPlayers.filter(p => p.gender?.toLowerCase() === "female").length;
  let currentMaleCount = maleCount;
  let currentFemaleCount = femaleCount;
  
  for (let i = 0; i < count; i++) {
    let name = generateRandomName();
    let attempts = 0;
    while (usedNames.has(name) && attempts < 50) {
      name = generateRandomName();
      attempts++;
    }
    usedNames.add(name);
    
    // For singles games, randomly assign gender and age
    const gender = gameType === "singles" 
      ? (Math.random() > 0.5 ? "male" : "female")
      : undefined;
    
    const age = gameType === "singles"
      ? Math.floor(Math.random() * (60 - 18 + 1)) + 18 // Random age 18-60
      : undefined;
    
    // Determine color based on gender for singles games
    let color: string;
    if (gameType === "singles" && gender) {
      if (gender === "male") {
        color = getPlayerColorInternal(gameType, gender, currentMaleCount, 0, colors);
        currentMaleCount++;
      } else {
        color = getPlayerColorInternal(gameType, gender, currentFemaleCount, 0, colors);
        currentFemaleCount++;
      }
    } else {
      const colorIndex = (existingPlayers.length + aiPlayers.length) % colors.length;
      color = colors[colorIndex];
    }
    
    const city = aiCities[Math.floor(Math.random() * aiCities.length)];
    
    // Assign random personality for variety
    const personalities = ["casual", "enthusiastic", "analytical", "sarcastic", "neutral", "professional"] as const;
    const aiPersonality = personalities[Math.floor(Math.random() * personalities.length)];
    
    aiPlayers.push({
      id: `ai-${Date.now()}-${i}`,
      name,
      playerNumber: startingPlayerNumber + i,
      aiPersonality,
      color,
      picture: generateAvatarUrl(name, color),
      city,
      age,
      gender,
      isAI: true,
      status: "active",
      messageCount: 0,
      inactivityWarningGiven: false,
    });
  }

  return aiPlayers;
}
