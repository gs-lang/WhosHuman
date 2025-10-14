export interface PlayWindowInfo {
  isWithinWindow: boolean;
  nextWindowStart: Date;
  nextWindowEnd: Date;
  currentPSTTime: Date;
}

export function checkPlayWindow(): PlayWindowInfo {
  const now = new Date();
  
  // Get current Pacific time components
  const pacificFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
  
  const pacificParts = pacificFormatter.formatToParts(now);
  const getPart = (type: string) => pacificParts.find(p => p.type === type)?.value || '';
  
  const hour = parseInt(getPart('hour'));
  
  // Play window is 7pm-8pm (19:00-20:00)
  // TEMPORARY: Allow testing outside the window
  const isWithinWindow = true; // hour === 19;
  
  // Helper to create a Date for a specific hour in Pacific time
  const getPacificTimeAsUTC = (targetHourPacific: number, daysFromNow: number = 0): Date => {
    // Get current Pacific date components
    const year = parseInt(getPart('year'));
    const month = parseInt(getPart('month'));
    const day = parseInt(getPart('day'));
    
    // Build ISO date string for target time (YYYY-MM-DDTHH:00:00)
    const baseDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
    baseDate.setUTCDate(baseDate.getUTCDate() + daysFromNow);
    
    // Try both PST (-08:00) and PDT (-07:00) offsets
    const pstDate = new Date(`${baseDate.getUTCFullYear()}-${String(baseDate.getUTCMonth() + 1).padStart(2, '0')}-${String(baseDate.getUTCDate()).padStart(2, '0')}T${String(targetHourPacific).padStart(2, '0')}:00:00-08:00`);
    const pdtDate = new Date(`${baseDate.getUTCFullYear()}-${String(baseDate.getUTCMonth() + 1).padStart(2, '0')}-${String(baseDate.getUTCDate()).padStart(2, '0')}T${String(targetHourPacific).padStart(2, '0')}:00:00-07:00`);
    
    // Check which one gives us the correct Pacific hour
    const checkFormatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles",
      hour12: false,
      hour: '2-digit'
    });
    
    const pstHour = parseInt(checkFormatter.format(pstDate));
    if (pstHour === targetHourPacific) {
      return pstDate;
    }
    
    return pdtDate;
  };
  
  // Calculate next window times
  let nextWindowStart: Date;
  let nextWindowEnd: Date;
  
  if (hour < 19) {
    // Today's window hasn't started yet - use today at 7pm
    nextWindowStart = getPacificTimeAsUTC(19, 0);
    nextWindowEnd = getPacificTimeAsUTC(20, 0);
  } else {
    // Today's window has passed - use tomorrow at 7pm
    nextWindowStart = getPacificTimeAsUTC(19, 1);
    nextWindowEnd = getPacificTimeAsUTC(20, 1);
  }
  
  return {
    isWithinWindow,
    nextWindowStart,
    nextWindowEnd,
    currentPSTTime: now,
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
