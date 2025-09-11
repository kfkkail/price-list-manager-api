import { Resend } from 'resend';
import dotenv from 'dotenv';

dotenv.config();

export class EmailService {
  private resend: Resend;
  private fromEmail: string;
  private appName: string;
  private isDevelopment: boolean;

  constructor() {
    const apiKey = process.env['RESEND_API_KEY'];
    if (!apiKey) {
      throw new Error('RESEND_API_KEY is required');
    }

    this.resend = new Resend(apiKey);
    this.fromEmail = process.env['FROM_EMAIL'] || 'noreply@yourdomain.com';
    this.appName = process.env['APP_NAME'] || 'Price List Manager';
    this.isDevelopment = process.env['NODE_ENV'] === 'development';
  }

  /**
   * Send verification code email to user
   */
  async sendVerificationCode(email: string, code: string): Promise<boolean> {
    const subject = `${this.appName} - Verification Code`;
    
    const htmlContent = this.generateVerificationCodeHTML(code);
    const textContent = this.generateVerificationCodeText(code);

    // In development mode, log to console instead of sending
    if (this.isDevelopment) {
      console.log('📧 [DEVELOPMENT MODE] Verification email would be sent:');
      console.log(`To: ${email}`);
      console.log(`Subject: ${subject}`);
      console.log(`Code: ${code}`);
      console.log('HTML Content:', htmlContent);
      console.log('Text Content:', textContent);
      return true;
    }

    try {
      const { error } = await this.resend.emails.send({
        from: this.fromEmail,
        to: [email],
        subject,
        html: htmlContent,
        text: textContent,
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

  /**
   * Send welcome email to new user
   */
  async sendWelcomeEmail(email: string, userName?: string): Promise<boolean> {
    const subject = `Welcome to ${this.appName}!`;
    
    const htmlContent = this.generateWelcomeEmailHTML(userName);
    const textContent = this.generateWelcomeEmailText(userName);

    // In development mode, log to console instead of sending
    if (this.isDevelopment) {
      console.log('📧 [DEVELOPMENT MODE] Welcome email would be sent:');
      console.log(`To: ${email}`);
      console.log(`Subject: ${subject}`);
      console.log('HTML Content:', htmlContent);
      console.log('Text Content:', textContent);
      return true;
    }

    try {
      const { error } = await this.resend.emails.send({
        from: this.fromEmail,
        to: [email],
        subject,
        html: htmlContent,
        text: textContent,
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

  /**
   * Generate HTML content for verification code email
   */
  private generateVerificationCodeHTML(code: string): string {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verification Code</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .code-container {
            background-color: #f8f9fa;
            border: 2px solid #e9ecef;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            margin: 20px 0;
          }
          .code {
            font-size: 32px;
            font-weight: bold;
            color: #007bff;
            letter-spacing: 8px;
            margin: 10px 0;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e9ecef;
            font-size: 14px;
            color: #6c757d;
            text-align: center;
          }
          .warning {
            background-color: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 4px;
            padding: 15px;
            margin: 20px 0;
            color: #856404;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${this.appName}</h1>
          <h2>Email Verification</h2>
        </div>
        
        <p>Hello,</p>
        
        <p>You've requested to verify your email address. Please use the verification code below:</p>
        
        <div class="code-container">
          <div class="code">${code}</div>
        </div>
        
        <div class="warning">
          <strong>Important:</strong> This code will expire in 10 minutes. If you didn't request this verification, please ignore this email.
        </div>
        
        <p>If you're having trouble, please contact our support team.</p>
        
        <div class="footer">
          <p>Best regards,<br>The ${this.appName} Team</p>
          <p><small>This is an automated email. Please do not reply to this message.</small></p>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate text content for verification code email
   */
  private generateVerificationCodeText(code: string): string {
    return `
${this.appName} - Email Verification

Hello,

You've requested to verify your email address. Please use the verification code below:

Verification Code: ${code}

IMPORTANT: This code will expire in 10 minutes. If you didn't request this verification, please ignore this email.

If you're having trouble, please contact our support team.

Best regards,
The ${this.appName} Team

This is an automated email. Please do not reply to this message.
    `.trim();
  }

  /**
   * Generate HTML content for welcome email
   */
  private generateWelcomeEmailHTML(userName?: string): string {
    const greeting = userName ? `Hello ${userName}` : 'Hello';
    
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .welcome-banner {
            background: linear-gradient(135deg, #007bff, #0056b3);
            color: white;
            padding: 30px;
            border-radius: 8px;
            text-align: center;
            margin: 20px 0;
          }
          .welcome-banner h1 {
            margin: 0;
            font-size: 28px;
          }
          .features {
            background-color: #f8f9fa;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
          }
          .features ul {
            margin: 0;
            padding-left: 20px;
          }
          .features li {
            margin: 8px 0;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e9ecef;
            font-size: 14px;
            color: #6c757d;
            text-align: center;
          }
          .cta-button {
            display: inline-block;
            background-color: #007bff;
            color: white;
            padding: 12px 24px;
            text-decoration: none;
            border-radius: 4px;
            margin: 20px 0;
          }
        </style>
      </head>
      <body>
        <div class="welcome-banner">
          <h1>Welcome to ${this.appName}!</h1>
        </div>
        
        <p>${greeting},</p>
        
        <p>Welcome to ${this.appName}! We're excited to have you on board.</p>
        
        <div class="features">
          <h3>What you can do with ${this.appName}:</h3>
          <ul>
            <li>Create and manage multiple price lists</li>
            <li>Organize your pricing data efficiently</li>
            <li>Access your data via our secure API</li>
            <li>Update prices in real-time</li>
          </ul>
        </div>
        
        <p>Your account is now ready to use. You can start by creating your first price list!</p>
        
        <p>If you have any questions or need assistance, don't hesitate to reach out to our support team.</p>
        
        <div class="footer">
          <p>Best regards,<br>The ${this.appName} Team</p>
          <p><small>This is an automated email. Please do not reply to this message.</small></p>
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Generate text content for welcome email
   */
  private generateWelcomeEmailText(userName?: string): string {
    const greeting = userName ? `Hello ${userName}` : 'Hello';
    
    return `
Welcome to ${this.appName}!

${greeting},

Welcome to ${this.appName}! We're excited to have you on board.

What you can do with ${this.appName}:
- Create and manage multiple price lists
- Organize your pricing data efficiently
- Access your data via our secure API
- Update prices in real-time

Your account is now ready to use. You can start by creating your first price list!

If you have any questions or need assistance, don't hesitate to reach out to our support team.

Best regards,
The ${this.appName} Team

This is an automated email. Please do not reply to this message.
    `.trim();
  }
}

// Export a singleton instance factory
let emailServiceInstance: EmailService | null = null;

export const emailService = {
  getInstance(): EmailService {
    if (!emailServiceInstance) {
      emailServiceInstance = new EmailService();
    }
    return emailServiceInstance;
  },
  
  // For testing - allow resetting the instance
  resetInstance(): void {
    emailServiceInstance = null;
  },
  
  // Proxy methods to maintain backward compatibility
  async sendVerificationCode(email: string, code: string): Promise<boolean> {
    return this.getInstance().sendVerificationCode(email, code);
  },
  
  async sendWelcomeEmail(email: string, userName?: string): Promise<boolean> {
    return this.getInstance().sendWelcomeEmail(email, userName);
  }
};