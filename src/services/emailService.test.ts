import { EmailService } from './emailService';

// Mock Resend
jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: {
      send: jest.fn(),
    },
  })),
}));

// Mock environment variables
const originalEnv = process.env;

describe('EmailService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    process.env['NODE_ENV'] = 'test';
    process.env['FROM_EMAIL'] = 'test@example.com';
    process.env['APP_NAME'] = 'Test App';
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('sendVerificationCode', () => {
    it('should log code in development mode', async () => {
      process.env['NODE_ENV'] = 'development';
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      const result = await EmailService.sendVerificationCode('test@example.com', '123456');

      expect(result).toBe(true);
      expect(consoleSpy).toHaveBeenCalledWith('🔐 Verification code for test@example.com: 123456');

      consoleSpy.mockRestore();
    });

    it('should return false when no API key in production', async () => {
      process.env['NODE_ENV'] = 'production';
      process.env['RESEND_API_KEY'] = '';

      const result = await EmailService.sendVerificationCode('test@example.com', '123456');

      expect(result).toBe(false);
    });
  });

  describe('sendWelcomeEmail', () => {
    it('should log welcome message in development mode', async () => {
      process.env['NODE_ENV'] = 'development';
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      const result = await EmailService.sendWelcomeEmail('test@example.com', 'John Doe');

      expect(result).toBe(true);
      expect(consoleSpy).toHaveBeenCalledWith('🎉 Welcome email would be sent to test@example.com');

      consoleSpy.mockRestore();
    });

    it('should return false when no API key in production', async () => {
      process.env['NODE_ENV'] = 'production';
      process.env['RESEND_API_KEY'] = '';

      const result = await EmailService.sendWelcomeEmail('test@example.com', 'John Doe');

      expect(result).toBe(false);
    });
  });

  describe('email template generation', () => {
    it('should generate HTML verification email with code', () => {
      // Access private method through any type
      const emailService = EmailService as any;
      const html = emailService.generateVerificationEmailHTML('123456');

      expect(html).toContain('123456');
      expect(html).toContain('Price List Manager');
      expect(html).toContain('10 minutes');
    });

    it('should generate text verification email with code', () => {
      const emailService = EmailService as any;
      const text = emailService.generateVerificationEmailText('123456');

      expect(text).toContain('123456');
      expect(text).toContain('Price List Manager');
      expect(text).toContain('10 minutes');
    });

    it('should generate HTML welcome email', () => {
      const emailService = EmailService as any;
      const html = emailService.generateWelcomeEmailHTML('John Doe');

      expect(html).toContain('Hello John Doe!');
      expect(html).toContain('Price List Manager');
    });

    it('should generate text welcome email', () => {
      const emailService = EmailService as any;
      const text = emailService.generateWelcomeEmailText('John Doe');

      expect(text).toContain('Hello John Doe!');
      expect(text).toContain('Price List Manager');
    });
  });
});
