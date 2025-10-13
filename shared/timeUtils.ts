export interface PlayWindowInfo {
  isWithinWindow: boolean;
  nextWindowStart: Date;
  nextWindowEnd: Date;
  currentPSTTime: Date;
}

export function checkPlayWindow(): PlayWindowInfo {
  const now = new Date();
  
  // Convert to PST/PDT (Pacific Time is UTC-8 in winter, UTC-7 in summer)
  const pstOffset = -8 * 60; // PST is UTC-8
  const pdtOffset = -7 * 60; // PDT is UTC-7
  
  // Determine if we're in DST (rough approximation - second Sunday in March to first Sunday in November)
  const year = now.getUTCFullYear();
  const dstStart = new Date(Date.UTC(year, 2, 1)); // March 1
  dstStart.setUTCDate(1 + (7 - dstStart.getUTCDay() + 7) % 7 + 7); // Second Sunday
  dstStart.setUTCHours(2, 0, 0, 0);
  
  const dstEnd = new Date(Date.UTC(year, 10, 1)); // November 1
  dstEnd.setUTCDate(1 + (7 - dstEnd.getUTCDay()) % 7); // First Sunday
  dstEnd.setUTCHours(2, 0, 0, 0);
  
  const isDST = now >= dstStart && now < dstEnd;
  const pacificOffset = isDST ? pdtOffset : pstOffset;
  
  // Get current Pacific time
  const utcTime = now.getTime();
  const pacificTime = new Date(utcTime + pacificOffset * 60 * 1000);
  
  // Get current hour in Pacific time
  const pacificHour = pacificTime.getUTCHours();
  
  // Play window is 7pm-8pm (19:00-20:00)
  const isWithinWindow = pacificHour === 19;
  
  // Calculate next window start/end
  let nextWindowStart: Date;
  let nextWindowEnd: Date;
  
  if (pacificHour < 19) {
    // Today's window hasn't started yet
    nextWindowStart = new Date(pacificTime);
    nextWindowStart.setUTCHours(19, 0, 0, 0);
    nextWindowEnd = new Date(pacificTime);
    nextWindowEnd.setUTCHours(20, 0, 0, 0);
  } else {
    // Today's window has passed, next is tomorrow
    nextWindowStart = new Date(pacificTime);
    nextWindowStart.setUTCDate(nextWindowStart.getUTCDate() + 1);
    nextWindowStart.setUTCHours(19, 0, 0, 0);
    nextWindowEnd = new Date(pacificTime);
    nextWindowEnd.setUTCDate(nextWindowEnd.getUTCDate() + 1);
    nextWindowEnd.setUTCHours(20, 0, 0, 0);
  }
  
  // Convert back to local/UTC time
  nextWindowStart = new Date(nextWindowStart.getTime() - pacificOffset * 60 * 1000);
  nextWindowEnd = new Date(nextWindowEnd.getTime() - pacificOffset * 60 * 1000);
  
  return {
    isWithinWindow,
    nextWindowStart,
    nextWindowEnd,
    currentPSTTime: pacificTime,
  };
}

export function formatPlayWindowMessage(): string {
  const { isWithinWindow, nextWindowStart } = checkPlayWindow();
  
  if (isWithinWindow) {
    return "Games are open! Play until 8pm PST";
  }
  
  const now = new Date();
  const hoursUntil = Math.floor((nextWindowStart.getTime() - now.getTime()) / (1000 * 60 * 60));
  const minutesUntil = Math.floor(((nextWindowStart.getTime() - now.getTime()) % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hoursUntil < 1) {
    return `Games open in ${minutesUntil} minute${minutesUntil !== 1 ? 's' : ''}`;
  } else if (hoursUntil < 24) {
    return `Games open in ${hoursUntil} hour${hoursUntil !== 1 ? 's' : ''} ${minutesUntil} min`;
  } else {
    const days = Math.floor(hoursUntil / 24);
    const remainingHours = hoursUntil % 24;
    return `Games open in ${days} day${days !== 1 ? 's' : ''} ${remainingHours}h`;
  }
}
