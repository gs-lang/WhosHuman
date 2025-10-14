import { Resend } from "resend";
import { storage } from "./storage";
import { emailTemplates, getTemplateByKey, getNextTemplateKey, shouldRotateTemplate } from "./email-templates";

const resend = new Resend(process.env.RESEND_API_KEY);

const BATCH_SIZE = parseInt(process.env.BROADCAST_BATCH_SIZE || "50"); // Resend allows up to 100, but we'll use 50 for safety
const RETRY_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2000;
const INTER_BATCH_DELAY_MS = parseInt(process.env.BROADCAST_INTER_BATCH_DELAY_MS || "1000"); // Delay between batches

interface BroadcastResult {
  success: boolean;
  totalEmails: number;
  successfulSends: number;
  failedSends: number;
  errors: string[];
}

// Sleep helper for retry delays
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Send a batch of emails with retry logic
async function sendBatch(
  emails: string[], 
  subject: string, 
  htmlContent: string, 
  textContent: string,
  attempt: number = 1
): Promise<{ success: number; failed: number; errors: string[] }> {
  try {
    // Resend batch API sends to multiple recipients
    const result = await resend.emails.send({
      from: "COCKTAIL PARTY <onboarding@resend.dev>", // Update with your verified domain
      to: emails,
      subject,
      html: htmlContent,
      text: textContent,
    });

    console.log(`✅ Batch sent successfully to ${emails.length} recipients`);
    return { success: emails.length, failed: 0, errors: [] };
  } catch (error: any) {
    console.error(`❌ Batch send failed (attempt ${attempt}/${RETRY_ATTEMPTS}):`, error.message);

    // Retry logic
    if (attempt < RETRY_ATTEMPTS) {
      console.log(`⏳ Retrying batch in ${RETRY_DELAY_MS}ms...`);
      await sleep(RETRY_DELAY_MS * attempt); // Exponential backoff
      return sendBatch(emails, subject, htmlContent, textContent, attempt + 1);
    }

    // All retries failed
    return { 
      success: 0, 
      failed: emails.length, 
      errors: [`Failed to send to ${emails.length} recipients: ${error.message}`] 
    };
  }
}

// Main broadcast function
export async function broadcastDailyEmail(joinUrl: string = "https://cocktailparty.replit.app"): Promise<BroadcastResult> {
  console.log("🚀 Starting email broadcast...");
  
  try {
    // 1. Get or create campaign state
    const campaignState = await storage.getOrCreateCampaignState();
    
    // 2. Check if broadcast is enabled
    if (!campaignState.enabled) {
      console.log("⏸️  Email broadcast is disabled in campaign state");
      return {
        success: false,
        totalEmails: 0,
        successfulSends: 0,
        failedSends: 0,
        errors: ["Broadcast is disabled"],
      };
    }

    // 3. Check if template should rotate (every 2 days)
    let currentTemplateKey = campaignState.currentTemplateKey;
    const lastChangeDate = new Date(campaignState.lastTemplateChangeAt);
    
    if (shouldRotateTemplate(lastChangeDate)) {
      currentTemplateKey = getNextTemplateKey(currentTemplateKey);
      console.log(`🔄 Rotating template from ${campaignState.currentTemplateKey} to ${currentTemplateKey}`);
      
      await storage.updateCampaignState({
        currentTemplateKey,
        lastTemplateChangeAt: new Date().toISOString(),
      });
    }

    // 4. Get the current template
    const template = getTemplateByKey(currentTemplateKey);
    if (!template) {
      console.error(`❌ Template not found: ${currentTemplateKey}`);
      return {
        success: false,
        totalEmails: 0,
        successfulSends: 0,
        failedSends: 0,
        errors: [`Template not found: ${currentTemplateKey}`],
      };
    }

    console.log(`📧 Using template: ${template.key} - "${template.subject}"`);

    // 5. Collect all unique emails from database
    const allEmails = await storage.getAllEmails();
    console.log(`📬 Found ${allEmails.length} unique email addresses`);

    if (allEmails.length === 0) {
      console.log("⚠️  No emails to send");
      return {
        success: true,
        totalEmails: 0,
        successfulSends: 0,
        failedSends: 0,
        errors: [],
      };
    }

    // 6. Generate email content
    const htmlContent = template.getHtml(joinUrl);
    const textContent = template.getText(joinUrl);

    // 7. Split emails into batches and send
    const batches: string[][] = [];
    for (let i = 0; i < allEmails.length; i += BATCH_SIZE) {
      batches.push(allEmails.slice(i, i + BATCH_SIZE));
    }

    console.log(`📦 Sending ${batches.length} batches...`);

    let totalSuccess = 0;
    let totalFailed = 0;
    const allErrors: string[] = [];

    for (let i = 0; i < batches.length; i++) {
      console.log(`📤 Sending batch ${i + 1}/${batches.length} (${batches[i].length} emails)...`);
      
      const result = await sendBatch(
        batches[i], 
        template.subject, 
        htmlContent, 
        textContent
      );

      totalSuccess += result.success;
      totalFailed += result.failed;
      allErrors.push(...result.errors);

      // Delay between batches to avoid rate limiting
      if (i < batches.length - 1) {
        console.log(`⏳ Waiting ${INTER_BATCH_DELAY_MS}ms before next batch...`);
        await sleep(INTER_BATCH_DELAY_MS);
      }
    }

    // 8. Update campaign state with last sent time
    await storage.updateCampaignState({
      lastSentAt: new Date().toISOString(),
    });

    console.log(`✅ Broadcast complete! Sent: ${totalSuccess}, Failed: ${totalFailed}`);

    return {
      success: totalFailed === 0,
      totalEmails: allEmails.length,
      successfulSends: totalSuccess,
      failedSends: totalFailed,
      errors: allErrors,
    };
  } catch (error: any) {
    console.error("❌ Broadcast error:", error);
    return {
      success: false,
      totalEmails: 0,
      successfulSends: 0,
      failedSends: 0,
      errors: [error.message || "Unknown error"],
    };
  }
}
