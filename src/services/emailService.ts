import { Resend } from 'resend';
import dotenv from 'dotenv';

dotenv.config();

const resend = new Resend(process.env['RESEND_API_KEY'] || 'dummy-key-for-testing');

export class EmailService {
  private static readonly FROM_EMAIL = process.env['FROM_EMAIL'] || 'noreply@yourdomain.com';
  private static readonly APP_NAME = process.env['APP_NAME'] || 'Price List Manager';

  static async sendVerificationCode(email: string, code: string): Promise<boolean> {
    try {
      // In development, log the code instead of sending email
      if (process.env['NODE_ENV'] === 'development') {
        console.log(`🔐 Verification code for ${email}: ${code}`);
        return true;
      }

      const { error } = await resend.emails.send({
        from: this.FROM_EMAIL,
        to: [email],
        subject: `Your ${this.APP_NAME} verification code`,
        html: this.generateVerificationEmailHTML(code),
        text: this.generateVerificationEmailText(code),
      });

      if (error) {
        console.error('Failed to send verification email:', error);
        return false;
      }

      console.log(`✅ Verification code sent to ${email}`);
      return true;
    } catch (error) {
      console.error('Error sending verification email:', error);
      return false;
    }
  }

  private static generateVerificationEmailHTML(code: string): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Verification Code</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #f8f9fa; padding: 20px; text-align: center; border-radius: 8px; }
            .code { font-size: 32px; font-weight: bold; color: #007bff; letter-spacing: 8px; text-align: center; margin: 30px 0; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 14px; color: #666; }
            .warning { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 4px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${this.APP_NAME}</h1>
              <h2>Your Verification Code</h2>
            </div>
            
            <p>Hello!</p>
            <p>You requested to log in to ${this.APP_NAME}. Use the verification code below to complete your login:</p>
            
            <div class="code">${code}</div>
            
            <div class="warning">
              <strong>⚠️ Important:</strong> This code will expire in 10 minutes and can only be used once.
            </div>
            
            <p>If you didn't request this code, please ignore this email.</p>
            
            <div class="footer">
              <p>This is an automated message from ${this.APP_NAME}. Please do not reply to this email.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private static generateVerificationEmailText(code: string): string {
    return `
${this.APP_NAME} - Verification Code

Hello!

You requested to log in to ${this.APP_NAME}. Use the verification code below to complete your login:

${code}

⚠️ Important: This code will expire in 10 minutes and can only be used once.

If you didn't request this code, please ignore this email.

This is an automated message from ${this.APP_NAME}. Please do not reply to this email.
    `.trim();
  }

  static async sendWelcomeEmail(email: string, userName?: string): Promise<boolean> {
    try {
      // In development, just log
      if (process.env['NODE_ENV'] === 'development') {
        console.log(`🎉 Welcome email would be sent to ${email}`);
        return true;
      }

      const { error } = await resend.emails.send({
        from: this.FROM_EMAIL,
        to: [email],
        subject: `Welcome to ${this.APP_NAME}!`,
        html: this.generateWelcomeEmailHTML(userName),
        text: this.generateWelcomeEmailText(userName),
      });

      if (error) {
        console.error('Failed to send welcome email:', error);
        return false;
      }

      console.log(`✅ Welcome email sent to ${email}`);
      return true;
    } catch (error) {
      console.error('Error sending welcome email:', error);
      return false;
    }
  }

  private static generateWelcomeEmailHTML(userName?: string): string {
    const greeting = userName ? `Hello ${userName}!` : 'Hello!';
    
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #f8f9fa; padding: 20px; text-align: center; border-radius: 8px; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 14px; color: #666; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${this.APP_NAME}</h1>
              <h2>Welcome!</h2>
            </div>
            
            <p>${greeting}</p>
            <p>Welcome to ${this.APP_NAME}! You can now access all the features of our platform.</p>
            
            <p>If you have any questions, feel free to reach out to our support team.</p>
            
            <div class="footer">
              <p>Thank you for using ${this.APP_NAME}!</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  private static generateWelcomeEmailText(userName?: string): string {
    const greeting = userName ? `Hello ${userName}!` : 'Hello!';
    
    return `
${this.APP_NAME} - Welcome!

${greeting}

Welcome to ${this.APP_NAME}! You can now access all the features of our platform.

If you have any questions, feel free to reach out to our support team.

Thank you for using ${this.APP_NAME}!
    `.trim();
  }
}
