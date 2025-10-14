# COCKTAIL PARTY - Social Deduction Game

## Overview

"COCKTAIL PARTY" is a real-time multiplayer social deduction game where players identify AI players hidden among humans in a live chat environment. It supports free games for points and, eventually, paid games for real money. Players engage in topic-based conversations, vote to identify AI players, and can indicate preferred players. Winners share a pot based on correct AI identification. The project features two game modes: "Full" games with matching features and "Anonymous" games focused solely on AI detection without requiring email. It also includes a Founders Beta program offering Founders Tokens (digital collectibles) and first access to future community equity offerings under U.S. Regulation Crowdfunding, complete with detailed legal terms and disclosures. Full games include an advanced two-round matching system for players who mutually like each other.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript and Vite.
**Routing**: Wouter for client-side routing, including home, game room, voting, results, feedback, and beta tester dashboards.
**State Management**: WebSocket context for real-time state, React Query for REST API data, local state for UI, localStorage for email persistence only (name and city NOT persisted) and beta email persistence.
**UI Component Library**: Shadcn/ui (Radix UI + Tailwind CSS) with "new-york" style, dark mode, purple brand color, and custom fonts (Inter, Space Grotesk).
**Real-time Communication**: WebSocket connection via React Context for game state, messages, and voting updates with auto-reconnection.
**UX Features**: 
- Beta email auto-population - when users sign up for Founders Beta, their email automatically fills the game creation form immediately and on future visits via localStorage.
- Progressive Web App (PWA) - Users can install COCKTAIL PARTY on their iPhone/Android home screen like a native app. Features include offline caching, app icons, standalone display mode, and service worker for performance.
- Game discovery prioritization - Homepage restructured to show available games first (with join functionality) before game creation, encouraging players to join existing games and consolidate the player pool. Single shared form reduces duplication.
- Instant matchmaking ("Join Party") - One-click matchmaking button that automatically finds available lobby games or creates new ones. Games auto-start when 4 players join. Includes intelligent retry logic (up to 3 attempts) to handle race conditions and full games, with automatic timeout cancellation on success.
- Email-only persistence - Only players with valid email addresses keep points across sessions. Anonymous players (no email) can play but points don't persist. Email validation uses regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` on both frontend and backend. Only email persists in localStorage (name/city NOT persisted).
- Player balance system - Point-based economy with 300 starting points, 100-point buy-in per game. Balance auto-refreshes every 5 seconds for email users only. Anonymous players can join any game without balance deduction or winnings.
- Stats dashboard - Comprehensive stats tracking system with personal metrics (games played, games won, win rate, leaderboard rank) and global leaderboard showing top 50 players. Personal stats only available for email users. Rankings based on win rate with total wins as tiebreaker. Accessible via Stats button in header navigation.
- Mobile optimizations - Enhanced mobile experience with smart keyboard handling (viewport resize detection, auto-scroll to input), iOS-specific fixes (16px font size to prevent zoom), improved touch targets (44px minimum for coarse pointers), overscroll containment, and smooth scrolling. Viewport configured with `interactive-widget=resizes-content` for better keyboard behavior.
- Player engagement system - Inactivity tracking monitors email players during chat phase. Warning toast appears after 45 seconds of inactivity, penalty of 50 points deducted after 75 seconds. Activity tracked via messageCount and lastActivityTime, reset when chat starts. Anonymous players exempt from tracking. Toast notifications use Shadcn toast system with destructive variant styling.
- Invite friends feature - When lobbies have fewer than 4 players, a prominent invite section appears with "Need X more players? Share this link with friends to start now!" message. One-click "Copy Link" button copies game URL to clipboard with fallback support for older browsers. Toast notifications confirm successful copy or provide manual guidance. Section automatically disappears when 4 players join or countdown starts.
- Email waitlist system - Players waiting in lobbies with <4 players can join an email waitlist to receive notifications when new games are created. Form collects email (required) and name (optional). When new games are created, system automatically sends notification emails to all unnotified waitlist users with direct game join links, then marks them as notified to prevent duplicates. Uses Resend API for email delivery with styled HTML templates.

### Backend Architecture

**Server Framework**: Express.js with TypeScript, compiled using esbuild.
**API Design**: REST for read-only operations, WebSocket for real-time game interactions.
**Game Flow Engine**: Event-driven state machine managing game phases (Lobby → Chat → Voting → Results), AI turns, vote tallying, and game progression.
**Storage Layer**: PostgreSQL database via Drizzle ORM, storing game states, players, messages, votes, player preferences, player accounts (balance tracking), and beta tester signups.
**AI Player System**: OpenAI GPT-4o-mini integration for context-aware, topic-adherent AI player responses that adapt to human writing styles. AI players use randomly generated names (48 first × 48 last = 2,304 combinations) to ensure unique names per game. Enhanced prompting with temperature 1.0 for natural, casual, human-like conversation. **AI Personality (Updated)**: Cynical, slightly negative tone; avoids punctuation at sentence end; makes grammatical errors (missing words, wrong tense, skip apostrophes); uses lowercase often; sounds unimpressed, skeptical, or mildly annoyed. Examples: "yeah i guess", "meh whatever", "idk man seems kinda overrated". Response delays: 6-18 seconds (increased from 4-12s) to mimic real typing time. **AI Player Attributes**: For singles games, AI players are assigned random gender (male/female with 50/50 distribution) and random age (18-60) with gender-based color coding matching human players. For regular/anonymous games, AI players have no gender or age attributes.
**AI Learning System**: Progressive difficulty system where AI players learn from successful human players after each game. Collects privacy-safe statistical patterns (writing styles, casualness scores, typo rates, message lengths, punctuation patterns) without storing any raw text or PII. Topic-specific learning with fallback to general patterns. Stored in `aiLearning` table with bounded arrays to prevent runaway growth.

### External Dependencies

**AI Service**: OpenAI API (GPT-4o-mini model) for AI player responses.
**Database**: PostgreSQL via Neon serverless driver, configured with `DATABASE_URL` and Drizzle ORM.
**Payment Processing**: Stripe (SDKs imported, payment flow not fully active).
**WebSocket Library**: `ws` package for server-side real-time communication.
**Email Service**: Resend API for automated emails (e.g., Founders Beta welcome, mutual match notifications).
**Development Tools**: Vite plugins, TypeScript, ESBuild.
**Session Management**: `connect-pg-simple` (configured but not actively used).
**UI Dependencies**: Radix UI, Tailwind CSS, React Hook Form, Zod, Lucide React, date-fns.

## Recent Changes (October 2025)

**Two Game Options UI (Completed)**:
- Homepage now shows two distinct game type options: "Cocktail Party for Singles" and "Regular Game"
- Singles game requires: name, age (18+), gender, city, email (all required fields with validation)
- Regular game requires: email only (anonymous gameplay)
- Both options displayed as side-by-side cards with clear descriptions
- Updated schema to include age (integer) and gender (varchar) fields in players table
- WebSocket handlers updated to accept and store age/gender data for singles games
- Game type filtering ensures players join correct game variant
- Name display logic: Singles games show real names in lobby phase, Regular games show "Anonymous"
- Age validation rejects non-numeric values and ages under 18
- During gameplay (chat/voting), all players shown as "Player 1", "Player 2" etc.
- **Gender-based color coding**: Male players assigned blue tones (#3b82f6, #60a5fa, etc.), female players assigned pink/purple tones (#ec4899, #f472b6, etc.)
- **Age and location display**: Singles games show "age • city" format (e.g., "25 • San Francisco") in lobby and voting
- **Matching system enabled**: Singles games include two-round matching flow identical to Full games - mutual selections create second-round games, second mutual match offers email connection
- Tested end-to-end with successful validation and gameplay flows

**18+ Age Requirement Enforcement (Completed)**:
- Comprehensive age validation for Singles games to ensure players are 18 or older
- Frontend validation: Age input placeholder shows "(18+)" requirement explicitly, HTML min="18" attribute, validation in handleJoinParty blocks age < 18 with toast error
- Backend validation: Both handleCreateGame and handleJoinGame validate age (must be number, finite, >= 18) and gender (must be "male" or "female") before allowing Singles game participation
- Type-safe validation using Number.isFinite to block Infinity/-Infinity payloads
- Consistent error messages across frontend and backend: "You must be 18 or older to play Singles games"
- Security: No bypass vectors - both game creation and joining paths enforce 18+ requirement server-side
- AI players for Singles games assigned random ages 18-60 to maintain consistency

**Daily Play Window Restriction (Completed)**:
- Games now only available 7pm-8pm PST daily
- Backend enforcement blocks game creation/joining outside window
- Frontend shows prominent alerts with countdown to next window
- Join Party button disabled with clear messaging when outside hours
- Time calculation uses Intl.DateTimeFormat for accurate Pacific time with DST support
- Countdown displays in days/hours/minutes format with rounding for readability

**Email Waitlist System (Completed)**:
- Implemented email notification system for players waiting in empty lobbies
- Database table stores email, optional name, and notification status
- API endpoints for joining waitlist and retrieving unnotified users
- Automated email notifications sent via Resend when new games are created
- UI form in lobby with email/name inputs, success/error toast feedback
- Duplicate email handling with conflict detection
- Async notification dispatch to avoid blocking game creation

**Live Activity Dashboard (Completed)**:
- Real-time activity metrics displayed on Stats page showing current platform usage
- Displays total active players currently in games (all phases combined)
- Shows number of active games in progress
- Breakdown of players by game phase (lobby, chat, voting, results)
- Auto-refresh every 5 seconds using React Query polling for near real-time updates
- WebSocket broadcasts emit activity updates on state changes (player joins/leaves, phase transitions)
- Backend endpoint /api/activity provides activity snapshots with player counts and phase breakdown

**Daily Email Broadcast System (Completed)**:
- Automated daily email invitations sent to all users at 6:57pm PST (3 minutes before games start)
- Template rotation system with 4 engaging email templates that change every 2 days
- Email collection from all database tables (games, betaTesters, waitlist) with case-insensitive deduplication
- Batch sending via Resend API (configurable batch size, default 50 emails per batch)
- Configurable inter-batch delays (default 1000ms) to prevent API rate limiting
- Retry logic with exponential backoff (3 attempts with 2-second initial delay)
- Campaign state tracking in database for template rotation and last-sent timestamps
- Scheduler using node-cron with America/Los_Angeles timezone ("57 18 * * *" cron expression)
- Manual trigger endpoint (POST /api/broadcast/trigger) for testing and emergency sends
- Status check endpoint (GET /api/broadcast/status) for monitoring scheduler health
- Environment configuration: BROADCAST_ENABLED (gate), BROADCAST_BATCH_SIZE, BROADCAST_INTER_BATCH_DELAY_MS
- Comprehensive logging with batch progress, template rotation, and delivery status
- Auto-starts on server boot, runs silently in background

**Beta Signup Simplification (Completed)**:
- One-click beta signup when email is already provided in game forms (Singles or Regular)
- Two UI states: (1) Pre-filled email shows "Using your email: [email]" with "Join Now" button, (2) No email shows email input field with "Join" button
- Email validation enforced in both states: regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` prevents invalid submissions
- Pre-filled state only requires optional name input, streamlining signup flow
- Backend validates email in mutation to ensure data integrity
- Duplicate email detection returns 409 conflict with "Already registered" toast message
- Test coverage verifies both UI states and validation across signup flows