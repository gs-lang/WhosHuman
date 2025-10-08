# COCKTAIL PARTY - Social Deduction Game

## Overview

"COCKTAIL PARTY" is a real-time multiplayer social deduction game where players compete to identify AI players hidden among humans in a live chat environment. The game supports two modes:

- **Free Games**: Players compete for points (starting at 100 pts per player) in a risk-free environment (default during beta)
- **Paid Games**: Players pay a buy-in to join game sessions and compete for real money (temporarily disabled during beta)

Players participate in topic-based conversations, vote to identify AI players, and can indicate which players they liked best. Winners who correctly identify the AI players share the pot (either points or money based on game mode).

The application is built as a full-stack TypeScript application with a React frontend, Express backend, and real-time WebSocket communication for live gameplay.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React 18 with TypeScript using Vite as the build tool and development server.

**Routing**: Client-side routing implemented with Wouter, a lightweight alternative to React Router. Routes include:
- Home/Lobby (`/`)
- Game Room (`/game/:id`)
- Voting Phase (`/vote/:id`)
- Results Screen (`/results/:id`)
- Feedback Dashboard (`/feedback`)
- Beta Tester Dashboard (`/beta-testers`)

**State Management**: 
- WebSocket context provider manages real-time game state and player connection
- React Query handles REST API data fetching and caching for game lists
- Local component state for UI interactions

**UI Component Library**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS styling. Uses the "new-york" style variant with a custom design system featuring:
- Dark mode as primary theme with light mode support
- Purple primary brand color (#8b5cf6) for mystery/AI theme
- Game-specific color palette for different states (voting, results, AI reveal)
- Custom fonts: Inter for body text, Space Grotesk for headers

**Real-time Communication**: WebSocket connection managed through React Context, providing:
- Automatic reconnection logic with exponential backoff
- Game state synchronization across all connected clients
- Real-time message broadcasting during chat phase
- Live voting updates

### Backend Architecture

**Server Framework**: Express.js with TypeScript, compiled using esbuild for production.

**API Design**: 
- REST endpoints for initial game queries (`/api/games`)
- WebSocket server on `/ws` path for all real-time game interactions
- Hybrid approach: REST for read-only operations, WebSocket for stateful gameplay

**Game Flow Engine**: Event-driven game state machine handling:
- Lobby → Chat → Voting → Results phase transitions
- AI player turn scheduling and response generation
- Vote tallying and winner calculation
- Automatic game progression with configurable timing

**Storage Layer**: PostgreSQL database using Drizzle ORM with a `DbStorage` class implementing `IStorage` interface. Stores:
- Active games with full state (players, messages, votes, player preferences, phase)
- Player assignments and colors
- Real-time message history
- Vote records and player preferences
- Beta tester signups (email, name, timestamp)
- User feedback submissions
- All storage operations use async/await pattern for database interactions

**AI Player System**: Integration with OpenAI GPT-4o-mini for AI player responses:
- Context-aware message generation using conversation history
- Topic adherence enforcement
- Natural language patterns to mimic human chat behavior
- **Adaptive writing style**: Analyzes and matches human players' grammar, punctuation, capitalization, and formality level to blend in more effectively
- Configurable AI player count based on lobby size

### External Dependencies

**AI Service**: OpenAI API (GPT-4o-mini model)
- Purpose: Generate conversational responses for AI players
- Configuration: API key via environment variable `OPENAI_API_KEY`
- Usage: Creating believable AI player messages that blend with human chat

**Database**: PostgreSQL via Neon serverless driver
- Configuration: Connection string via `DATABASE_URL` environment variable
- ORM: Drizzle ORM with schema defined in `shared/schema.ts`
- Schema: Uses JSONB columns for complex game state (players, messages, votes, player preferences)
- Active Usage: All game data is persisted to PostgreSQL using async/await storage operations

**Payment Processing**: Stripe (React Stripe.js and Stripe.js SDKs)
- Purpose: Handle buy-in payments and pot distribution
- Implementation status: SDKs imported but payment flow not fully implemented in provided code

**WebSocket Library**: `ws` package for WebSocket server implementation
- Handles real-time bidirectional communication
- Custom message protocol for game events (game_created, joined_game, game_updated, new_message, game_results)

**Development Tools**:
- Vite plugins for Replit-specific features (cartographer, dev banner, runtime error overlay)
- TypeScript for type safety across shared schema
- ESBuild for optimized production builds

**Session Management**: `connect-pg-simple` for PostgreSQL-backed session storage (configured but not actively used in current implementation)

**UI Dependencies**:
- Radix UI primitives for accessible components
- Tailwind CSS for utility-first styling
- React Hook Form with Zod resolvers for form validation
- Lucide React for icons
- date-fns for timestamp formatting

## Recent Changes

### Beta Tester Equity Program (October 2025)
Implemented a comprehensive beta tester signup system offering equity to early users:

**Implementation Details**:
- **Database Schema**: Added `beta_testers` table with fields: `id`, `email` (unique), `name` (optional), `createdAt`
- **Storage Layer**: Added `createBetaTester()` and `getAllBetaTesters()` methods to both storage implementations
- **API Routes**: 
  - POST `/api/beta-testers` - Creates new beta tester signup with email validation and duplicate prevention (409 error)
  - GET `/api/beta-testers` - Returns all beta tester signups for admin dashboard
- **Frontend Components**:
  - **Home Page**: Prominent signup card with gradient background and equity messaging ($100 for first 5,000 beta testers)
  - **Admin Dashboard** (`/beta-testers`): Grid layout displaying all beta tester signups with email, name, and timestamp
- **User Flow**: Users enter email (required) and name (optional), receive success toast confirmation, form clears on success
- **Error Handling**: PostgreSQL unique constraint validation (23505), Zod schema validation, sanitized user-friendly error messages
- **Welcome Emails**: Automated email sent to beta testers via Resend API
  - Professional HTML template with COCKTAIL PARTY branding
  - Personalized greeting using beta tester's name
  - Information about $100 equity grant for first 5,000 beta testers
  - Explanation that they'll be contacted when equity grant happens (after 5,000 signups)
  - Encourages sharing cocktailparty.live with friends to help them get equity
  - BCC to gregsilverman1@me.com on all emails

**Technical Notes**:
- Email uniqueness enforced at database level
- Proper error handling prevents information leakage
- Toast notifications for success and error states
- Admin dashboard accessible at `/beta-testers` route
- Email sending uses Resend API with RESEND_API_KEY environment variable
- **Domain Verification Required**: To send emails, verify a domain at resend.com/domains and update the `from` address in `server/email.ts` to use the verified domain (e.g., `onboarding@cocktailparty.live`)

### Player Preference Feature (October 2025)
Players can now indicate which player they liked best during the voting phase:

**Implementation Details**:
- **Database Schema**: Added `meetIRLSelections` JSONB field to store player preferences (format: `{ voterId: [selectedPlayerIds] }`)
- **Storage Layer**: Added `addMeetIRLSelections()` method to both `MemStorage` and `DbStorage` classes
- **WebSocket Protocol**: Vote message now includes optional `meetIRLSelections` array (player preferences) alongside `votedForId`
- **Frontend UI**: Voting page (`VoteConnected.tsx`) includes two sections:
  1. AI player selection (multiple choice with checkboxes, required)
  2. Player preference selection (checkbox list, single/multiple choice, optional with "None" option)
- **User Flow**: Players select AI votes (required), optionally select player(s) they liked best, then submit both selections together
- **"None" Option**: Added explicit "None" option in player preference section that:
  - Appears at the top of the list
  - Automatically checked when no players are selected
  - Clears all selections when clicked
  - Provides clear opt-out mechanism for users

**Technical Notes**:
- Player preferences are stored per game but not currently displayed on results page (future enhancement)
- Selections are persisted to PostgreSQL alongside vote data
- Frontend uses local state to track checkbox selections before submission
- "None" checkbox is automatically checked when no player preferences are selected

### Mutual Match Notifications (October 2025)
When two players both select each other as the player they liked best, the system automatically detects the mutual match and emails both players to connect:

**Implementation Details**:
- **Email Collection**: Players must provide email address when creating or joining a game
- **Player Schema**: Added optional `email` field to player schema for contact information
- **Match Detection**: `detectMutualMatches()` function analyzes player preferences to find mutual matches
  - Iterates through all player preference selections
  - Checks if player A selected player B AND player B selected player A
  - Excludes AI players from matching
  - Uses Set to prevent duplicate pair notifications
- **Email Notification**: `sendMatchNotificationEmail()` sends notification to both matched players
  - Professional HTML template with match details (names, cities)
  - Sends single email to both players (both in "to" field)
  - BCC to gregsilverman1@me.com on all match emails
  - "Reply all" enables direct conversation between matched players
- **Integration**: Match detection runs automatically in `calculateResults()` after game ends

**Technical Notes**:
- Email delivery requires Resend domain verification (cocktailparty.live must be verified at resend.com/domains)
- Match detection logs to console: "Match found: [player1] and [player2]"
- Email errors are logged but don't block game completion
- Players without email addresses are excluded from match notifications

### Two-Round Matching System (October 2025)
Implemented a comprehensive two-round matching system where players must match twice before being asked for consent to connect:

**Implementation Details**:
- **Database Schema**: Added `matches` table tracking match progression across rounds
  - Fields: `player1Id`, `player2Id`, `player1SecondRoundId`, `player2SecondRoundId`, `firstGameId`, `secondGameId`
  - Status progression: `first_match` → `second_round_pending` → `second_match` → `consent_pending` → `connected`
  - Consent fields: `consentPlayer1`, `consentPlayer2` ("yes" | "no" | null)
- **Match Context**: Games have optional `matchContext` field with `matchId` and `phase` to identify second-round games
- **Match Orchestrator** (`server/match-orchestrator.ts`): Handles complete match lifecycle
  - Detects first-round mutual matches
  - Automatically creates second-round games with matched players + new AI players
  - Tracks player ID changes across rounds (new IDs in second round to avoid conflicts)
  - Detects second-round matches and requests consent
  - Sends email only when both players consent
- **WebSocket Integration**:
  - `consent_request` message sent to both players when they match in second round
  - `consent_response` message from players with yes/no decision
  - Robust ID handling supports both original and second-round player IDs
- **Frontend UI**:
  - Voting page shows "Do you still like [name]?" for second-round games instead of generic text
  - Consent dialog (`ConsentDialog.tsx`) appears globally when consent requested
  - Clear messaging: "You and [name] both liked each other in two games! Would you like to share contact information?"
  - Two buttons: "No thanks" and "Yes, connect us!"

**User Flow**:
1. First round: Players match mutually → system creates match record and second-round game
2. Players notified about second-round game
3. Second round: Same players play again with new AI players
4. Voting shows personalized "Do you still like [name]?" text
5. If they select each other again → consent dialog appears for both players
6. Both must click "Yes, connect us!" → email sent with contact information

**Technical Notes**:
- Player IDs change between rounds to avoid database conflicts
- Match record stores both first-round and second-round player IDs for robust tracking
- Consent handling works regardless of which player ID is used (original or second-round)
- No email sent if either player declines consent
- All match orchestration happens server-side automatically

**Critical Fix (October 2025)**:
- **Problem**: Second-round player IDs weren't being tracked because ws.playerId was undefined during join processing
- **Solution**: 
  - Server sends `second_round_created` message with `originalPlayerId` to each matched player
  - Frontend stores `originalPlayerId` when receiving notification
  - Frontend passes `originalPlayerId` in join message when joining second-round game
  - Backend uses `originalPlayerId` to identify which player in the match this is and updates match record
- **Result**: Player IDs now properly tracked, AI players added when both join, match status progresses correctly through consent flow