export interface EmailTemplate {
  key: string;
  subject: string;
  getHtml: (joinUrl: string) => string;
  getText: (joinUrl: string) => string;
}

export const emailTemplates: EmailTemplate[] = [
  {
    key: "template1",
    subject: "🍸 COCKTAIL PARTY starts in 3 minutes!",
    getHtml: (joinUrl: string) => `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px; margin-bottom: 20px; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 10px; margin-bottom: 20px; }
          .cta-button { display: inline-block; background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
          .footer { text-align: center; color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🍸 Party Time!</h1>
          <p style="font-size: 18px; margin: 10px 0;">The games are about to begin</p>
        </div>
        <div class="content">
          <p><strong>COCKTAIL PARTY is LIVE right now!</strong></p>
          <p>For the next hour (7pm-8pm PST), you can:</p>
          <ul>
            <li>Chat with real people and AI in real-time</li>
            <li>Test your social deduction skills</li>
            <li>Meet interesting people (Singles mode available!)</li>
            <li>Win points and climb the leaderboard</li>
          </ul>
          <p style="text-align: center;">
            <a href="${joinUrl}" class="cta-button">JOIN A GAME NOW</a>
          </p>
          <p><strong>Pro tip:</strong> Share this with friends! The more players, the more fun. Forward this email or send them the link directly:</p>
          <p style="background: white; padding: 15px; border-radius: 5px; word-break: break-all;">
            ${joinUrl}
          </p>
        </div>
        <div class="footer">
          <p>COCKTAIL PARTY runs daily from 7pm-8pm PST</p>
        </div>
      </body>
      </html>
    `,
    getText: (joinUrl: string) => `
🍸 COCKTAIL PARTY is LIVE right now!

The games are happening for the next hour (7pm-8pm PST).

Join now to:
- Chat with real people and AI in real-time
- Test your social deduction skills  
- Meet interesting people (Singles mode available!)
- Win points and climb the leaderboard

JOIN A GAME: ${joinUrl}

Pro tip: Share this with friends! The more players, the more fun.
Forward this email or send them the link: ${joinUrl}

COCKTAIL PARTY runs daily from 7pm-8pm PST
    `,
  },
  {
    key: "template2",
    subject: "🎭 Can you spot the AI? Games start NOW",
    getHtml: (joinUrl: string) => `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 30px; text-align: center; border-radius: 10px; margin-bottom: 20px; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 10px; margin-bottom: 20px; }
          .cta-button { display: inline-block; background: #f5576c; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
          .footer { text-align: center; color: #666; font-size: 14px; }
          .stat { background: white; padding: 15px; border-radius: 5px; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🎭 The AI Are Among Us</h1>
          <p style="font-size: 18px; margin: 10px 0;">Time to play detective</p>
        </div>
        <div class="content">
          <p><strong>Your mission: Identify the AI players hiding in plain sight.</strong></p>
          <p>Right now, players are chatting, laughing, and trying to figure out who's real and who's not.</p>
          <div class="stat">
            <strong>🎯 Tonight's Challenge:</strong> Some players have a 70%+ detection rate. Can you beat them?
          </div>
          <p style="text-align: center;">
            <a href="${joinUrl}" class="cta-button">PLAY NOW (7pm-8pm PST)</a>
          </p>
          <p><strong>Bring your crew:</strong> Games are better with friends. Send them this link and jump into a game together:</p>
          <p style="background: white; padding: 15px; border-radius: 5px; word-break: break-all;">
            ${joinUrl}
          </p>
          <p style="font-size: 14px; color: #666;">Don't forget: Singles mode is available if you're looking to meet someone special while playing!</p>
        </div>
        <div class="footer">
          <p>Daily games: 7pm-8pm PST</p>
        </div>
      </body>
      </html>
    `,
    getText: (joinUrl: string) => `
🎭 The AI Are Among Us

Your mission: Identify the AI players hiding in plain sight.

Right now, players are chatting, laughing, and trying to figure out who's real and who's not.

🎯 Tonight's Challenge: Some players have a 70%+ detection rate. Can you beat them?

PLAY NOW (7pm-8pm PST): ${joinUrl}

Bring your crew: Games are better with friends. Send them this link: ${joinUrl}

P.S. Singles mode is available if you're looking to meet someone special while playing!

Daily games: 7pm-8pm PST
    `,
  },
  {
    key: "template3",
    subject: "💬 Your hourly social experiment awaits",
    getHtml: (joinUrl: string) => `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); color: white; padding: 30px; text-align: center; border-radius: 10px; margin-bottom: 20px; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 10px; margin-bottom: 20px; }
          .cta-button { display: inline-block; background: #4facfe; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
          .footer { text-align: center; color: #666; font-size: 14px; }
          .highlight { background: white; padding: 15px; border-left: 4px solid #4facfe; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>💬 Think You Can Tell?</h1>
          <p style="font-size: 18px; margin: 10px 0;">Human or AI? Let's find out</p>
        </div>
        <div class="content">
          <p>Welcome to today's COCKTAIL PARTY - where conversations are real, but not everyone is.</p>
          <div class="highlight">
            <strong>What makes tonight special?</strong><br>
            Real-time chat. Real stakes. Real connections. And yes, some AI trying their best to blend in.
          </div>
          <p>Whether you're here to test your intuition or meet new people (hello, Singles mode!), the next hour is your window.</p>
          <p style="text-align: center;">
            <a href="${joinUrl}" class="cta-button">JOIN THE CONVERSATION</a>
          </p>
          <p><strong>Better together:</strong> Invite friends and see who's better at spotting AI. Share this link with your group:</p>
          <p style="background: white; padding: 15px; border-radius: 5px; word-break: break-all;">
            ${joinUrl}
          </p>
        </div>
        <div class="footer">
          <p>Open for play: 7pm-8pm PST every day</p>
        </div>
      </body>
      </html>
    `,
    getText: (joinUrl: string) => `
💬 Think You Can Tell? Human or AI?

Welcome to today's COCKTAIL PARTY - where conversations are real, but not everyone is.

What makes tonight special?
Real-time chat. Real stakes. Real connections. And yes, some AI trying their best to blend in.

Whether you're here to test your intuition or meet new people (hello, Singles mode!), the next hour is your window.

JOIN THE CONVERSATION: ${joinUrl}

Better together: Invite friends and see who's better at spotting AI.
Share this link: ${joinUrl}

Open for play: 7pm-8pm PST every day
    `,
  },
  {
    key: "template4",
    subject: "🎪 Tonight's lineup: You vs AI (and maybe love?)",
    getHtml: (joinUrl: string) => `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #fa709a 0%, #fee140 100%); color: white; padding: 30px; text-align: center; border-radius: 10px; margin-bottom: 20px; text-shadow: 1px 1px 2px rgba(0,0,0,0.2); }
          .content { background: #f9f9f9; padding: 30px; border-radius: 10px; margin-bottom: 20px; }
          .cta-button { display: inline-block; background: #fa709a; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
          .footer { text-align: center; color: #666; font-size: 14px; }
          .modes { display: flex; gap: 10px; margin: 20px 0; }
          .mode { flex: 1; background: white; padding: 15px; border-radius: 5px; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>🎪 It's Show Time!</h1>
          <p style="font-size: 18px; margin: 10px 0;">COCKTAIL PARTY is now open</p>
        </div>
        <div class="content">
          <p><strong>The bar is open. The AI are lurking. And everyone's trying to figure out who's who.</strong></p>
          <p>For the next 60 minutes, you can:</p>
          <div class="modes">
            <div class="mode">
              <strong>🎮 Regular Mode</strong><br>
              Pure deduction game
            </div>
            <div class="mode">
              <strong>💕 Singles Mode</strong><br>
              Find AI AND maybe a date
            </div>
          </div>
          <p style="text-align: center;">
            <a href="${joinUrl}" class="cta-button">START PLAYING NOW</a>
          </p>
          <p><strong>Make it a party:</strong> The best games happen when you bring friends. Copy this link and send it to your crew:</p>
          <p style="background: white; padding: 15px; border-radius: 5px; word-break: break-all;">
            ${joinUrl}
          </p>
          <p style="font-size: 14px; color: #666; font-style: italic;">Quick tip: The AI have gotten smarter. Some players swear they're getting harder to spot each day...</p>
        </div>
        <div class="footer">
          <p>Game window: 7pm-8pm PST daily</p>
        </div>
      </body>
      </html>
    `,
    getText: (joinUrl: string) => `
🎪 It's Show Time! COCKTAIL PARTY is now open

The bar is open. The AI are lurking. And everyone's trying to figure out who's who.

For the next 60 minutes, choose your mode:
🎮 Regular Mode - Pure deduction game
💕 Singles Mode - Find AI AND maybe a date

START PLAYING NOW: ${joinUrl}

Make it a party: The best games happen when you bring friends.
Copy and share this link: ${joinUrl}

Quick tip: The AI have gotten smarter. Some players swear they're getting harder to spot each day...

Game window: 7pm-8pm PST daily
    `,
  },
];

// Get template by key
export function getTemplateByKey(key: string): EmailTemplate | undefined {
  return emailTemplates.find(t => t.key === key);
}

// Get next template (cycles through templates)
export function getNextTemplateKey(currentKey: string): string {
  const currentIndex = emailTemplates.findIndex(t => t.key === currentKey);
  const nextIndex = (currentIndex + 1) % emailTemplates.length;
  return emailTemplates[nextIndex].key;
}

// Check if template should rotate (every 2 days)
export function shouldRotateTemplate(lastChangeDate: Date): boolean {
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - lastChangeDate.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  return diffDays >= 2;
}
