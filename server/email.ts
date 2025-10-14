import { Resend } from 'resend';
import type { Game, Player } from '@shared/schema';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendBetaTesterWelcomeEmail(email: string, name?: string) {
  try {
    const { data, error } = await resend.emails.send({
      from: 'COCKTAIL PARTY <onboarding@cocktailparty.live>',
      to: [email],
      bcc: ['gregsilverman1@me.com'],
      subject: 'Welcome to COCKTAIL PARTY Beta!',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%); padding: 40px 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 32px;">COCKTAIL PARTY</h1>
              <p style="color: rgba(255, 255, 255, 0.9); margin: 10px 0 0 0; font-size: 18px;">Welcome to the Beta!</p>
            </div>
            
            <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              <p style="font-size: 16px; margin-top: 0;">
                ${name ? `Hi ${name},` : 'Hi there,'}
              </p>
              
              <p style="font-size: 16px;">
                Thank you for joining the COCKTAIL PARTY Founders Beta! We're thrilled to have you as one of our earliest supporters who will help us shape the world's most unpredictable social game.
              </p>
              
              <div style="background: #f9fafb; border-left: 4px solid #8b5cf6; padding: 20px; margin: 30px 0; border-radius: 4px;">
                <h2 style="margin: 0 0 10px 0; font-size: 20px; color: #8b5cf6;">Your Founders Token</h2>
                <p style="margin: 0 0 10px 0; font-size: 16px;">
                  As a Founders Beta participant, you'll receive a <strong>Founders Token</strong> — a digital collectible that marks your place in our origin story. Founders Tokens are our way of saying thank you to the earliest voices who help us test, break, and build COCKTAIL PARTY.
                </p>
                <p style="margin: 0; font-size: 14px; color: #6b7280;">
                  Note: Founders Tokens are digital acknowledgments of early participation. They are not securities, stock, cryptocurrency, or investment instruments, and carry no monetary value.
                </p>
              </div>
              
              <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 20px; margin: 30px 0; border-radius: 4px;">
                <h3 style="margin: 0 0 10px 0; font-size: 18px; color: #3b82f6;">Future Community Equity Offering</h3>
                <p style="margin: 0; font-size: 16px;">
                  When we open our community equity offering under U.S. Regulation Crowdfunding, <strong>Founders Token holders will receive first access</strong> and exclusive early invitations to invest and own a piece of the movement you helped start.
                </p>
              </div>
              
              <h3 style="font-size: 18px; margin: 30px 0 15px 0;">What's Next?</h3>
              <ul style="font-size: 16px; padding-left: 20px;">
                <li style="margin-bottom: 10px;">Start playing free games at <a href="https://cocktailparty.live" style="color: #8b5cf6; text-decoration: none;">cocktailparty.live</a></li>
                <li style="margin-bottom: 10px;">Test the AI detection gameplay and provide feedback</li>
                <li style="margin-bottom: 10px;">Share with friends so they can join the Founders Beta too!</li>
              </ul>
              
              <div style="background: #fef3c7; border: 1px solid #fde68a; padding: 20px; margin: 30px 0; border-radius: 4px; text-align: center;">
                <p style="margin: 0 0 15px 0; font-size: 16px; font-weight: 600; color: #92400e;">
                  Invite Your Friends to the Founders Beta
                </p>
                <p style="margin: 0 0 15px 0; font-size: 14px; color: #78350f;">
                  Share <a href="https://cocktailparty.live" style="color: #8b5cf6; text-decoration: none; font-weight: 600;">cocktailparty.live</a> with your friends so they can join the Founders Beta and receive their own Founders Token!
                </p>
              </div>
              
              <p style="font-size: 16px; margin-bottom: 0;">
                Thank you for being part of our founding community. We can't wait to see you in the game!
              </p>
              
              <p style="font-size: 16px; margin-top: 30px; margin-bottom: 0;">
                Best,<br>
                <strong>The COCKTAIL PARTY Team</strong>
              </p>
            </div>
            
            <div style="text-align: center; padding: 20px; color: #6b7280; font-size: 14px;">
              <p style="margin: 0;">
                © ${new Date().getFullYear()} COCKTAIL PARTY. All rights reserved.
              </p>
            </div>
          </body>
        </html>
      `,
    });

    if (error) {
      console.error('Error sending welcome email:', error);
      return { success: false, error };
    }

    console.log('Welcome email sent successfully:', data);
    return { success: true, data };
  } catch (error) {
    console.error('Failed to send welcome email:', error);
    return { success: false, error };
  }
}

export async function sendMatchNotificationEmail(player1: Player, player2: Player) {
  if (!player1.email || !player2.email) {
    console.log('Cannot send match notification - missing email addresses');
    return { success: false, error: 'Missing email addresses' };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: 'COCKTAIL PARTY <onboarding@cocktailparty.live>',
      to: [player1.email, player2.email],
      bcc: ['gregsilverman1@me.com'],
      subject: 'You matched on COCKTAIL PARTY!',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%); padding: 40px 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 32px;">COCKTAIL PARTY</h1>
              <p style="color: rgba(255, 255, 255, 0.9); margin: 10px 0 0 0; font-size: 18px;">You have a match!</p>
            </div>
            
            <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              <p style="font-size: 16px; margin-top: 0;">
                Great news!
              </p>
              
              <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 20px; margin: 30px 0; border-radius: 4px;">
                <h2 style="margin: 0 0 10px 0; font-size: 20px; color: #10b981;">It's a Match!</h2>
                <p style="margin: 0; font-size: 16px;">
                  You both liked each other during your recent COCKTAIL PARTY game!
                </p>
              </div>
              
              <div style="background: #f9fafb; padding: 20px; margin: 30px 0; border-radius: 4px;">
                <h3 style="margin: 0 0 15px 0; font-size: 18px;">Match Details</h3>
                <p style="margin: 0 0 10px 0; font-size: 16px;">
                  <strong>${player1.name}</strong> from ${player1.city || 'Unknown City'}
                </p>
                <p style="margin: 0; font-size: 16px;">
                  <strong>${player2.name}</strong> from ${player2.city || 'Unknown City'}
                </p>
              </div>
              
              <p style="font-size: 16px;">
                You're both receiving this email so you can connect! Feel free to reply all to start the conversation.
              </p>
              
              <p style="font-size: 16px; margin-top: 30px; margin-bottom: 0;">
                Best,<br>
                <strong>The COCKTAIL PARTY Team</strong>
              </p>
            </div>
            
            <div style="text-align: center; padding: 20px; color: #6b7280; font-size: 14px;">
              <p style="margin: 0;">
                © ${new Date().getFullYear()} COCKTAIL PARTY. All rights reserved.
              </p>
            </div>
          </body>
        </html>
      `,
    });

    if (error) {
      console.error('Error sending match notification:', error);
      return { success: false, error };
    }

    console.log('Match notification sent successfully:', data);
    return { success: true, data };
  } catch (error) {
    console.error('Failed to send match notification:', error);
    return { success: false, error };
  }
}

export function detectMutualMatches(game: Game): Array<[Player, Player]> {
  const matches: Array<[Player, Player]> = [];
  const processedPairs = new Set<string>();

  for (const [voterId, selectedPlayerIds] of Object.entries(game.meetIRLSelections)) {
    const voter = game.players.find(p => p.id === voterId);
    if (!voter || voter.isAI) continue;

    for (const selectedId of selectedPlayerIds) {
      const selected = game.players.find(p => p.id === selectedId);
      if (!selected || selected.isAI) continue;

      const selectedPlayerSelections = game.meetIRLSelections[selectedId] || [];
      if (selectedPlayerSelections.includes(voterId)) {
        const pairKey = [voterId, selectedId].sort().join('-');
        if (!processedPairs.has(pairKey)) {
          matches.push([voter, selected]);
          processedPairs.add(pairKey);
        }
      }
    }
  }

  return matches;
}

export async function sendFeedbackEmail(feedback: string, userEmail?: string, userName?: string) {
  try {
    const { data, error } = await resend.emails.send({
      from: 'COCKTAIL PARTY <feedback@cocktailparty.live>',
      to: ['gregsilverman1@me.com'],
      replyTo: userEmail || undefined,
      subject: 'COCKTAIL PARTY Beta Feedback',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%); padding: 40px 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 32px;">COCKTAIL PARTY</h1>
              <p style="color: rgba(255, 255, 255, 0.9); margin: 10px 0 0 0; font-size: 18px;">Beta Feedback</p>
            </div>
            
            <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              ${userName || userEmail ? `
                <div style="background: #f9fafb; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
                  <p style="margin: 0; font-size: 14px; color: #6b7280;"><strong>From:</strong></p>
                  ${userName ? `<p style="margin: 5px 0 0 0; font-size: 16px;">${userName}</p>` : ''}
                  ${userEmail ? `<p style="margin: 5px 0 0 0; font-size: 16px;"><a href="mailto:${userEmail}" style="color: #8b5cf6; text-decoration: none;">${userEmail}</a></p>` : ''}
                </div>
              ` : ''}
              
              <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 20px; margin: 20px 0; border-radius: 4px;">
                <h2 style="margin: 0 0 15px 0; font-size: 18px; color: #10b981;">Feedback</h2>
                <p style="margin: 0; font-size: 16px; white-space: pre-wrap;">${feedback}</p>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 30px;">
                Submitted: ${new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles', dateStyle: 'full', timeStyle: 'short' })}
              </p>
            </div>
          </body>
        </html>
      `,
    });

    if (error) {
      console.error('Error sending feedback email:', error);
      return { success: false, error };
    }

    console.log('Feedback email sent successfully:', data);
    return { success: true, data };
  } catch (error) {
    console.error('Failed to send feedback email:', error);
    return { success: false, error };
  }
}

export async function sendWaitlistNotification(email: string, name: string | undefined, gameUrl: string) {
  try {
    const { data, error } = await resend.emails.send({
      from: 'COCKTAIL PARTY <onboarding@cocktailparty.live>',
      to: [email],
      bcc: ['gregsilverman1@me.com'],
      subject: 'A game is waiting for you on COCKTAIL PARTY!',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%); padding: 40px 20px; text-align: center; border-radius: 8px 8px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 32px;">COCKTAIL PARTY</h1>
              <p style="color: rgba(255, 255, 255, 0.9); margin: 10px 0 0 0; font-size: 18px;">A game needs players!</p>
            </div>
            
            <div style="background: #ffffff; padding: 40px 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
              <p style="font-size: 16px; margin-top: 0;">
                ${name ? `Hi ${name},` : 'Hi there,'}
              </p>
              
              <div style="background: #f0fdf4; border-left: 4px solid #10b981; padding: 20px; margin: 30px 0; border-radius: 4px;">
                <h2 style="margin: 0 0 10px 0; font-size: 20px; color: #10b981;">Game Available Now!</h2>
                <p style="margin: 0; font-size: 16px;">
                  A new COCKTAIL PARTY game is waiting for players. Join now to start playing!
                </p>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${gameUrl}" style="display: inline-block; background: #8b5cf6; color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                  Join Game Now
                </a>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; text-align: center;">
                Or copy this link: <a href="${gameUrl}" style="color: #8b5cf6; text-decoration: none;">${gameUrl}</a>
              </p>
              
              <p style="font-size: 16px; margin-top: 30px; margin-bottom: 0;">
                See you in the game!<br>
                <strong>The COCKTAIL PARTY Team</strong>
              </p>
            </div>
            
            <div style="text-align: center; padding: 20px; color: #6b7280; font-size: 14px;">
              <p style="margin: 0;">
                © ${new Date().getFullYear()} COCKTAIL PARTY. All rights reserved.
              </p>
            </div>
          </body>
        </html>
      `,
    });

    if (error) {
      console.error('Error sending waitlist notification:', error);
      return { success: false, error };
    }

    console.log('Waitlist notification sent successfully:', data);
    return { success: true, data };
  } catch (error) {
    console.error('Failed to send waitlist notification:', error);
    return { success: false, error };
  }
}
