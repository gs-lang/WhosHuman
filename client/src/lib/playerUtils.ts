import type { Player } from "@shared/schema";

/**
 * Get the display name for a player
 * Returns "Player X" for anonymous display, or real name if revealed
 * Names are only revealed when two players mutually select each other
 */
export function getPlayerDisplayName(player: Player, revealedPlayerIds: Set<string> = new Set()): string {
  // If player is in the revealed set, show real name
  if (revealedPlayerIds.has(player.id)) {
    return player.name;
  }
  
  // Otherwise show player number
  return `Player ${player.playerNumber || '?'}`;
}

/**
 * Check if a player's name should be revealed
 * Names are revealed only in match/consent contexts
 */
export function shouldRevealPlayerName(playerId: string, revealedPlayerIds: Set<string>): boolean {
  return revealedPlayerIds.has(playerId);
}
