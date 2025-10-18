import cron, { type ScheduledTask } from "node-cron";
import { broadcastDailyEmail } from "./email-broadcast";

// Configuration
const CRON_EXPRESSION = process.env.BROADCAST_CRON || "57 18 * * *"; // Default: 6:57pm PT (using server time, adjust as needed)
const BASE_URL = process.env.BROADCAST_JOIN_URL || "https://cocktailparty.replit.app";
const APP_VERSION = "2.0.0"; // Update this when deploying new versions
const JOIN_URL = `${BASE_URL}?v=${APP_VERSION}`; // Cache-busting parameter
const ENABLED = process.env.BROADCAST_ENABLED !== "false"; // Default: enabled

let scheduledTask: ScheduledTask | null = null;

// Initialize and start the scheduler
export function startScheduler() {
  if (!ENABLED) {
    console.log("📭 Email broadcast scheduler is disabled (BROADCAST_ENABLED=false)");
    return;
  }

  if (scheduledTask) {
    console.log("⚠️  Scheduler already running");
    return;
  }

  console.log(`📅 Scheduling daily email broadcast with cron: ${CRON_EXPRESSION}`);
  console.log(`📍 Timezone: ${process.env.TZ || "UTC (set TZ env var to change)"}`);
  console.log(`🔗 Join URL: ${JOIN_URL}`);

  // Schedule the task
  // Cron expression: "57 18 * * *" means 6:57 PM every day
  // Minute Hour Day Month DayOfWeek
  scheduledTask = cron.schedule(
    CRON_EXPRESSION, 
    async () => {
      console.log("\n⏰ Scheduled broadcast triggered!");
      console.log(`📆 Time: ${new Date().toISOString()}`);
      
      try {
        const result = await broadcastDailyEmail(JOIN_URL);
        
        if (result.success) {
          console.log(`✅ Broadcast completed successfully!`);
          console.log(`   Total emails: ${result.totalEmails}`);
          console.log(`   Successful: ${result.successfulSends}`);
          console.log(`   Failed: ${result.failedSends}`);
        } else {
          console.error(`❌ Broadcast completed with errors:`);
          console.error(`   Total emails: ${result.totalEmails}`);
          console.error(`   Successful: ${result.successfulSends}`);
          console.error(`   Failed: ${result.failedSends}`);
          console.error(`   Errors:`, result.errors);
        }
      } catch (error: any) {
        console.error("❌ Fatal error during scheduled broadcast:", error.message);
      }
    },
    {
      timezone: "America/Los_Angeles", // Pacific Time (PT) timezone
    }
  );

  console.log("✅ Email broadcast scheduler started successfully");
}

// Stop the scheduler
export function stopScheduler() {
  if (!scheduledTask) {
    console.log("⚠️  No scheduler running");
    return;
  }

  scheduledTask.stop();
  scheduledTask = null;
  console.log("⏹️  Email broadcast scheduler stopped");
}

// Get scheduler status
export function getSchedulerStatus(): { running: boolean; enabled: boolean; config: any } {
  return {
    running: scheduledTask !== null,
    enabled: ENABLED,
    config: {
      cronExpression: CRON_EXPRESSION,
      joinUrl: JOIN_URL,
      timezone: "America/Los_Angeles",
    },
  };
}

// Manual trigger (for testing)
export async function triggerBroadcastNow(): Promise<any> {
  console.log("🚀 Manual broadcast triggered");
  return await broadcastDailyEmail(JOIN_URL);
}
