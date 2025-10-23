# COCKTAIL PARTY - Social Deduction Game

## Overview

"COCKTAIL PARTY" is a real-time multiplayer social deduction game where players identify AI players hidden among humans in a live chat environment. It offers free games, with future plans for paid games. Key features include topic-based conversations, voting mechanisms, and player preferences. Players earn points by correctly identifying AI players (flexible voting: 0-2 votes per player, 1 point per correct vote). The project supports two game modes: "Full" games with advanced matching and "Anonymous" games focused solely on AI detection. It also includes a Founders Beta program offering digital collectibles and early access to community equity offerings.

## Recent Changes

**October 23, 2025:**
- **Fixed Replay Bot Duplicate Messages**: Added duplicate detection system that checks all game messages before a replay bot posts. If a message is identical or >90% similar to existing messages, the bot retries up to 3 times to find a unique response, preventing multiple players from posting the same text
- **Fixed Replay Bot Early-Game Context**: Removed early-game bypass that allowed random message selection when fewer than 3 messages existed. Replay bots now ALWAYS use AI contextual checking from the very first message, preventing off-topic responses like "ice cream sandwiches" appearing in car discussions

**October 22, 2025:**
- **Contextual Replay Bots**: Replay bots now use AI to select contextually relevant messages from their pool or generate new responses when needed. Each message is evaluated against the current topic and recent conversation to ensure it makes sense, preventing off-topic or nonsensical responses
- **Single-Player Game Support**: Fixed player number assignment bug where first player (game creator) was displayed as "Player ?" instead of "Player 1". Fixed auto-start logic to trigger for solo players who create games (was only working for players who joined existing games)
- **Single-Player UI Updates**: Updated lobby messaging to accurately reflect auto-start behavior for 1-2 player games. Messages now communicate that games start automatically after 15 seconds with more players joining (without revealing the presence of AI or replay bots to maintain game mystery)
- **Removed "Introduce Yourself" Language**: Removed all references asking players to introduce themselves from both Host messages and contextual hints, allowing more natural conversation flow

**October 21, 2025:**
- **Cocktail Party Topics**: Replaced news-based topics with curated classic cocktail party conversation subjects (opinion-based questions like "Who was our best president?", "What's the best ice cream brand and flavor?", "Who was the best athlete of all time?"). Topics randomly selected from a list of 60+ timeless conversation starters
- **Moderator Intervention**: Added automatic moderator feature that detects stagnating conversations (20+ seconds without new messages after at least 5 messages) and jumps in with engaging follow-up questions ("What makes you say that?", "Anyone disagree?", "Hot take: what's the opposite view?") to keep conversations lively
- **Simplified Welcome Message**: Changed welcome message from "Everyone get started, introduce yourself" to just "Welcome to COCKTAIL PARTY — today's topic: [topic]" for cleaner chat initiation
- **Variable AI Count**: Games now randomly include 1-3 regular AI players (instead of always 2) for variable difficulty. Replay bots remain at 2 for small games
- **Per-Player Accuracy Tracking**: Added `playerStats` field capturing points earned, correct votes, and total AI count for each player
- **Enhanced Results Page**: 
  - Quick stats card showing points earned, AIs caught (X/Y format), and accuracy percentage
  - Detailed AI reveal with detection counts and "Perfect Game" celebration for catching all AIs
  - Collapsible chat replay with AI messages highlighted in red/destructive styling
  - Vote breakdown showing X/Y correct votes for each player
- **Removed Tavily API dependency**: No longer fetches real-time news events for AI responses since topics are now timeless opinion questions

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript and Vite.
**Routing**: Wouter for client-side routing.
**State Management**: WebSocket context for real-time data, React Query for REST API data, local state for UI, localStorage for email persistence.
**UI Component Library**: Shadcn/ui (Radix UI + Tailwind CSS) with "new-york" style, dark mode, purple brand color, and custom fonts.
**Real-time Communication**: WebSocket connection via React Context for game state, messages, and voting.
**Cache-Busting System**: Automatic server-generated versioning using git commit hash (or timestamp fallback) that updates on every deployment. Client fetches version from `/api/version` endpoint on page load, compares with localStorage, and auto-reloads if changed. HTTP cache-control headers prevent HTML/API caching, service worker cleanup removes legacy caching, random build IDs for JavaScript bundles.
**UX Features**: PWA support (manifest only, no service worker), game discovery prioritization, instant matchmaking, email-only point persistence, cumulative points system (flexible 0-2 vote limit, 1 point per correct AI vote), stats dashboard, mobile optimizations, inactivity tracking (1-point penalty, once per game, with 30-second countdown warning), invite friends feature, and an email waitlist system. Games are open 24/7 with "Happy Hour" (7-8pm PT daily) highlighted as the time when most players are online. UI displays different alerts for happy hour vs regular hours. Singles games offer age/gender specific matching and display.
**Voting & Results UX**: Live countdown timer during voting phase (60 seconds) with visual warning when <30 seconds remain. Flexible voting allows players to vote for 0, 1, or 2 players (optional). Voting automatically disabled when time expires with clear "Voting time expired" message. Results page includes comprehensive vote breakdown showing all players' votes (human and AI), highlighting correct AI identifications, and displaying which players voted for whom. Clear navigation with prominent "Play Again" and "Return to Lobby" buttons for an intuitive post-game experience. Results appear immediately (100ms delay) when all players vote or when timeout expires.

### Backend Architecture

**Server Framework**: Express.js with TypeScript.
**API Design**: REST for read-only, WebSocket for real-time interactions.
**Game Flow Engine**: Event-driven state machine managing game phases (Lobby → Chat → Voting → Results). **Moderator System**: Automatically detects chat stagnation (20+ seconds since last player message with at least 5 messages) and injects Host follow-up questions to re-engage conversation ("What makes you say that?", "Anyone disagree?", "What's the most controversial opinion on this?"). Prevents awkward silences and maintains dynamic conversation flow.
**Storage Layer**: PostgreSQL database via Drizzle ORM for game states, players, messages, votes, accounts, and beta signups. Uses SERIALIZABLE transaction isolation with atomic JSONB operations to prevent race conditions during concurrent player joins.
**Matchmaking System**: Centralized server-side logic where clients always call createGame, and the server decides whether to join an existing lobby or create a new game. Atomic player addition with capacity guards ensures multiple concurrent joiners fill one game without race conditions or overfilling. **Auto-Start Logic**: Games auto-start with flexible player counts: 1-2 players trigger a 15-second countdown (allowing more players to join), while 4+ players trigger a 1-second countdown. Atomic guards prevent duplicate starts. **Single-Player Support**: When only 1 player joins, the game automatically starts after 15 seconds with 1-3 regular AI players and 2 replay bots (total 4-6 players), ensuring solo players can enjoy the game without waiting for others.
**AI Player System**: OpenAI GPT-4o-mini integration for context-aware, topic-adherent AI responses. AI players have unique names and delayed responses (6-18 seconds). For Singles games, AI players are assigned random gender and age (18-60) with corresponding color coding. **Diverse Personality System**: Each AI player is assigned one of 6 random personalities (Casual, Enthusiastic, Analytical, Sarcastic, Neutral, Professional) to create varied behavior and make detection harder. Personalities optimized for authentic human texting patterns - Casual AI keeps responses very short (2-5 words often), makes typos, can be random/silly; Enthusiastic uses single exclamation marks (not excessive "!!!"); Sarcastic is cynical and brief with minimal punctuation. **Human-Like Improvements (Oct 2025)**: AI prompts redesigned based on analysis of 50+ real game chats to eliminate artificial patterns. Key changes: (1) No repetitive topic mentions - AI no longer says full topic name constantly, (2) No "PlayerName:" prefixes in messages, (3) Emphasis on brevity matching real texting, (4) Permission to go off-topic and be random like humans, (5) Reduced filler word overuse. System prompt changed to "Write like you text friends - short, messy, authentic." **Anti-Repetition System**: AI responses are checked for similarity (>70% word overlap) against the last 5 AI messages. If similar, the system retries up to 3 times with escalating temperature (1.0 → 1.4) and penalties (presence: 0.6 → 0.9, frequency: 0.3 → 0.6) to force variety. Each retry includes explicit "try a different angle" instructions to ensure unique, non-repetitive responses while maintaining topic relevance.
**Replay Bot System**: For games with 1-2 human players, 2 "replay bots" are added alongside 1-3 regular AI players (total 4-6 players). Replay bots use authentic human messages from past games but intelligently select contextually relevant ones. Each bot maintains a unique message pool (15-25 messages) and uses OpenAI to either: (1) select the most contextually appropriate message from their pool based on the current topic and recent conversation, or (2) generate a new short, casual response if no pooled message fits well. This ensures replay bot messages stay on-topic and make sense in context while maintaining authentic human patterns. Replay bots respond slightly faster than regular AI (1.0× vs 1.5× avg human response time). **Important**: Replay bots are NOT counted as AI for voting purposes - only the regular AI players (1-3 randomly selected) count toward scoring. This is because replay bots post authentic human messages and are intentionally harder to detect.
**Cocktail Party Topic System**: Game topics are curated classic cocktail party conversation subjects - timeless opinion-based questions designed to spark debate and discussion. Topics include questions about presidents, food preferences, sports legends, entertainment, travel, technology, fashion, and lifestyle (e.g., "Who was our best president?", "What's the best ice cream brand and flavor?", "Who was the best athlete of all time?", "Who was or is the most stylish woman?"). The system maintains a list of 60+ conversation starters covering diverse categories. For each game, 10 topics are randomly selected and cached for 1 hour to provide variety while maintaining performance. This approach ensures engaging, accessible conversations that work for all players regardless of current events knowledge.
**AI Learning System**: Progressive difficulty where AI learns from human play patterns (writing styles, casualness, typos, message lengths, punctuation) without storing PII or raw text. This data is stored in the `aiLearning` table.
**Scheduled Tasks**: Automated daily email invitations to all users at 6:57pm PT, using rotating templates and batch sending via Resend API, with deduplication and retry logic.

### External Dependencies

**AI Service**: OpenAI API (GPT-4o-mini).
**Database**: PostgreSQL via Neon serverless driver.
**Payment Processing**: Stripe (SDKs integrated).
**WebSocket Library**: `ws` package.
**Email Service**: Resend API.
**UI Dependencies**: Radix UI, Tailwind CSS, React Hook Form, Zod, Lucide React, date-fns.