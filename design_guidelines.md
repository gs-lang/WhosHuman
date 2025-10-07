# Design Guidelines: "COCKTAIL PARTY" Social Deduction Game

## Design Approach
**Reference-Based Gaming Platform**: Drawing inspiration from Among Us (social deduction mechanics), Discord (chat interface), and Jackbox Games (party game presentation). This creates an engaging, social gaming experience that feels modern and approachable.

## Core Design Principles
1. **Clarity in Chaos**: Clear visual hierarchy despite real-time message flow
2. **Playful Tension**: Balance fun aesthetics with competitive edge
3. **Instant Recognition**: Game states immediately identifiable through color and layout
4. **Social Connection**: Design promotes interaction and player personality

## Color Palette

### Dark Mode (Primary)
- **Background Base**: 220 15% 12% (deep slate)
- **Surface Elevated**: 220 15% 18% (chat containers, cards)
- **Primary Brand**: 280 70% 60% (vibrant purple - mystery/AI theme)
- **Success/Human**: 150 60% 50% (green - human player indicator)
- **Warning/AI**: 15 85% 60% (orange-red - AI reveal)
- **Accent Interactive**: 200 90% 55% (cyan - voting/actions)
- **Text Primary**: 0 0% 95%
- **Text Secondary**: 220 10% 70%

### Game State Colors
- **Lobby**: Purple gradients (280 70% 60% to 250 60% 50%)
- **Chat Active**: Neutral dark with colored player badges
- **Voting Phase**: Cyan highlights (200 90% 55%)
- **Results**: Green (winners) / Orange-red (AI revealed)

## Typography
- **Primary**: 'Inter' (Google Fonts) - clean, modern, excellent readability
- **Display/Headers**: 'Space Grotesk' (Google Fonts) - geometric, gaming feel
- **Chat Messages**: 'Inter' - consistent, fast scanning

**Hierarchy**:
- Game Title/Logo: Space Grotesk, font-bold, text-4xl to text-6xl
- Phase Headers: Space Grotesk, font-semibold, text-2xl to text-3xl
- Player Names: Inter, font-semibold, text-sm
- Chat Messages: Inter, font-normal, text-base
- UI Labels: Inter, font-medium, text-sm

## Layout System
**Tailwind Spacing**: Primarily use units of 2, 4, 6, 8, and 12 for consistency
- Component padding: p-4, p-6
- Section spacing: gap-4, gap-6, gap-8
- Container margins: m-4, m-6, m-8
- Chat message spacing: space-y-2, space-y-3

**Grid Structure**:
- Lobby: Centered single column, max-w-6xl
- Active Game: Two-column split (2/3 chat area + 1/3 player sidebar)
- Mobile: Stack to single column, priority on chat feed

## Component Library

### Navigation
- **Top Bar**: Sticky header with game logo, pot total, round timer, exit button
- **Player Count Badge**: Floating indicator showing X/10 players
- **Phase Indicator**: Prominent banner showing current game state

### Chat Interface
- **Message Bubbles**: Rounded-lg, p-3, with colored left border (player color)
- **Player Avatar**: 32px circle with initial or icon, colored background
- **Timestamp**: Subtle, text-xs, text-secondary
- **Host Messages**: Full-width, centered, bg-purple/10, border, italic
- **Input Field**: Fixed bottom, bg-surface, rounded-full, with send button

### Game Components
- **Topic Reveal Card**: Large card with gradient background, centered text, dramatic entry animation
- **Player List Panel**: Vertical stack showing avatars, names, status (active/eliminated/voted)
- **Voting Cards**: Grid of player cards with hover states, checkbox/radio selection
- **Pot Display**: Large, prominent counter with currency symbol, subtle pulse animation
- **Elimination Banner**: Red overlay slide-in for rule violations

### Buttons & Actions
- **Primary CTA**: bg-primary (purple), hover:brightness-110, rounded-lg, px-6, py-3
- **Vote Submit**: bg-cyan, prominent, disabled state until vote selected
- **Message Send**: Icon button, circular, bg-primary
- **Secondary Actions**: Outline style with border-2, hover:bg-surface

### Data Displays
- **Scoreboard**: Table showing players, votes, results with color-coded rows
- **Round Timer**: Circular progress indicator, countdown numbers
- **Rule Summary**: Collapsible panel, bg-surface, border-l-4 border-primary

## Visual Enhancements

### Micro-Interactions (Minimal)
- **Message Send**: Smooth slide-in from bottom
- **Vote Selection**: Scale-105 on hover, checkmark animation on click
- **Phase Transitions**: Subtle fade between game states
- **Elimination**: Quick shake + fade-out
- NO DISTRACTING ANIMATIONS - focus on game flow

### Player Differentiation
- **Color Assignment**: Each player gets unique hue (10 colors cycling)
- **Avatar Backgrounds**: Use assigned colors at 50% saturation
- **Message Borders**: 3px left border in player color

### Game State Visual Hierarchy
1. **Lobby**: Purple gradient hero, centered game title, join button, active games list
2. **Chat Phase**: Full screen chat with player sidebar, topic banner at top
3. **Voting Phase**: Dim chat area, spotlight voting grid, countdown prominent
4. **Results**: Full-screen results overlay, confetti for winners (subtle), pot distribution

## Responsive Behavior
- **Desktop (1024px+)**: Side-by-side chat and player list
- **Tablet (768px-1023px)**: Collapsible player panel, full-width chat
- **Mobile (<768px)**: Single column, sticky player count, swipe for player list

## Accessibility
- **Contrast**: All text meets WCAA AA (4.5:1 minimum)
- **Focus States**: 2px ring offset in accent color
- **Screen Reader**: Proper labels for game state, player actions, vote counts
- **Keyboard Navigation**: Tab through voting options, enter to submit

## Images
- **Hero Image (Lobby)**: Illustrated scene showing diverse players around devices with speech bubbles containing "?" and "!" - represents mystery and conversation. Full-width hero, h-96, subtle overlay for text readability
- **Empty State**: Illustration of chat bubbles with AI circuit pattern overlay - used when waiting for players
- **Results Screen**: Subtle confetti/celebration graphic for winners (SVG animation)

This design creates an engaging, mysterious gaming atmosphere that emphasizes social interaction while maintaining clarity during fast-paced gameplay.