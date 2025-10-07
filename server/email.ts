import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendBetaTesterWelcomeEmail(email: string, name?: string) {
  try {
    const { data, error } = await resend.emails.send({
      from: 'COCKTAIL PARTY <onboarding@resend.dev>',
      to: ['gs@stampedeventures.com'],
      subject: `New Beta Signup: ${email} - Welcome to COCKTAIL PARTY! 🎉`,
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
              <div style="background: #fef3c7; border: 1px solid #fde68a; padding: 15px; margin-bottom: 20px; border-radius: 4px;">
                <p style="margin: 0; font-size: 14px; color: #92400e;">
                  <strong>Testing Mode:</strong> This email is being sent to you (gregsilverman1@me.com) because Resend is in testing mode. Once you verify your domain, emails will be sent directly to beta testers.
                </p>
                <p style="margin: 10px 0 0 0; font-size: 14px; color: #92400e;">
                  <strong>Beta Tester Email:</strong> ${email}${name ? ` (${name})` : ''}
                </p>
              </div>
              
              <p style="font-size: 16px; margin-top: 0;">
                ${name ? `Hi ${name},` : 'Hi there,'}
              </p>
              
              <p style="font-size: 16px;">
                Thank you for joining the COCKTAIL PARTY beta program! We're thrilled to have you as one of our early supporters.
              </p>
              
              <div style="background: #f9fafb; border-left: 4px solid #8b5cf6; padding: 20px; margin: 30px 0; border-radius: 4px;">
                <h2 style="margin: 0 0 10px 0; font-size: 20px; color: #8b5cf6;">Your Equity Grant</h2>
                <p style="margin: 0; font-size: 16px;">
                  As one of our first 5,000 beta testers, you'll receive <strong>$100 in equity</strong> in COCKTAIL PARTY! 
                  We'll reach out to this email address to complete the equity grant once all 5,000 spots are filled.
                </p>
              </div>
              
              <h3 style="font-size: 18px; margin: 30px 0 15px 0;">What's Next?</h3>
              <ul style="font-size: 16px; padding-left: 20px;">
                <li style="margin-bottom: 10px;">Start playing free games at <a href="https://cocktailparty.live" style="color: #8b5cf6; text-decoration: none;">cocktailparty.live</a></li>
                <li style="margin-bottom: 10px;">Test the AI detection gameplay and provide feedback</li>
                <li style="margin-bottom: 10px;">Share with friends to help them get equity too!</li>
              </ul>
              
              <div style="background: #fef3c7; border: 1px solid #fde68a; padding: 20px; margin: 30px 0; border-radius: 4px; text-align: center;">
                <p style="margin: 0 0 15px 0; font-size: 16px; font-weight: 600; color: #92400e;">
                  🎁 Help Your Friends Get Equity
                </p>
                <p style="margin: 0 0 15px 0; font-size: 14px; color: #78350f;">
                  Share <a href="https://cocktailparty.live" style="color: #8b5cf6; text-decoration: none; font-weight: 600;">cocktailparty.live</a> with your friends so they can join the beta and receive $100 in equity too!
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
