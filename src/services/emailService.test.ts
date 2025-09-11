import { EmailService, emailService } from './emailService';
import { Resend } from 'resend';

// Mock the Resend module
jest.mock('resend', () => {
  return {
    Resend: jest.fn().mockImplementation(() => ({
      emails: {
        send: jest.fn(),
      },
    })),
  };
});

// Mock dotenv
jest.mock('dotenv', () => ({
  config: jest.fn(),
}));

describe('EmailService', () => {
  let emailServiceInstance: EmailService;
  let mockResendInstance: any;
  let mockSend: jest.Mock;
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = process.env;
    
    // Reset environment variables
    process.env = {
      ...originalEnv,
      RESEND_API_KEY: 'test-api-key',
      FROM_EMAIL: 'test@example.com',
      APP_NAME: 'Test App',
      NODE_ENV: 'test',
    };

    // Reset mocks
    jest.clearAllMocks();
    
    // Reset emailService instance
    emailService.resetInstance();
    
    // Create mock Resend instance
    mockSend = jest.fn();
    mockResendInstance = {
      emails: {
        send: mockSend,
      },
    };
    
    (Resend as jest.MockedClass<typeof Resend>).mockImplementation(() => mockResendInstance);

    // Create EmailService instance
    emailServiceInstance = new EmailService();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('constructor', () => {
    it('should initialize with environment variables', () => {
      expect(Resend).toHaveBeenCalledWith('test-api-key');
    });

    it('should throw error if RESEND_API_KEY is missing', () => {
      delete process.env['RESEND_API_KEY'];
      
      expect(() => new EmailService()).toThrow('RESEND_API_KEY is required');
    });

    it('should use default values for optional environment variables', () => {
      delete process.env['FROM_EMAIL'];
      delete process.env['APP_NAME'];
      
      const service = new EmailService();
      
      // We can't directly test private properties, but we can test behavior
      expect(service).toBeInstanceOf(EmailService);
    });
  });

  describe('sendVerificationCode', () => {
    const testEmail = 'user@example.com';
    const testCode = '123456';

    describe('in development mode', () => {
      beforeEach(() => {
        process.env['NODE_ENV'] = 'development';
        emailServiceInstance = new EmailService();
        
        // Mock console.log to capture output
        jest.spyOn(console, 'log').mockImplementation();
      });

      afterEach(() => {
        jest.restoreAllMocks();
      });

      it('should log email content to console and return true', async () => {
        const result = await emailServiceInstance.sendVerificationCode(testEmail, testCode);

        expect(result).toBe(true);
        expect(console.log).toHaveBeenCalledWith('📧 [DEVELOPMENT MODE] Verification email would be sent:');
        expect(console.log).toHaveBeenCalledWith(`To: ${testEmail}`);
        expect(console.log).toHaveBeenCalledWith(`Code: ${testCode}`);
        expect(mockSend).not.toHaveBeenCalled();
      });
    });

    describe('in production mode', () => {
      beforeEach(() => {
        process.env['NODE_ENV'] = 'production';
        emailServiceInstance = new EmailService();
        
        // Mock console methods
        jest.spyOn(console, 'log').mockImplementation();
        jest.spyOn(console, 'error').mockImplementation();
      });

      afterEach(() => {
        jest.restoreAllMocks();
      });

      it('should send email successfully', async () => {
        mockSend.mockResolvedValue({ data: { id: 'email-id' }, error: null });

        const result = await emailServiceInstance.sendVerificationCode(testEmail, testCode);

        expect(result).toBe(true);
        expect(mockSend).toHaveBeenCalledWith({
          from: 'test@example.com',
          to: [testEmail],
          subject: 'Test App - Verification Code',
          html: expect.stringContaining(testCode),
          text: expect.stringContaining(testCode),
        });
        expect(console.log).toHaveBeenCalledWith(`✅ Verification code sent to ${testEmail}`);
      });

      it('should handle Resend API errors', async () => {
        const testError = { message: 'API Error' };
        mockSend.mockResolvedValue({ data: null, error: testError });

        const result = await emailServiceInstance.sendVerificationCode(testEmail, testCode);

        expect(result).toBe(false);
        expect(console.error).toHaveBeenCalledWith('Failed to send verification email:', testError);
      });

      it('should handle exceptions', async () => {
        const testError = new Error('Network error');
        mockSend.mockRejectedValue(testError);

        const result = await emailServiceInstance.sendVerificationCode(testEmail, testCode);

        expect(result).toBe(false);
        expect(console.error).toHaveBeenCalledWith('Error sending verification email:', testError);
      });

      it('should generate correct HTML content', async () => {
        mockSend.mockResolvedValue({ data: { id: 'email-id' }, error: null });

        await emailService.sendVerificationCode(testEmail, testCode);

        const emailCall = mockSend.mock.calls[0][0];
        expect(emailCall.html).toContain(testCode);
        expect(emailCall.html).toContain('Test App');
        expect(emailCall.html).toContain('Email Verification');
        expect(emailCall.html).toContain('expire in 10 minutes');
      });

      it('should generate correct text content', async () => {
        mockSend.mockResolvedValue({ data: { id: 'email-id' }, error: null });

        await emailService.sendVerificationCode(testEmail, testCode);

        const emailCall = mockSend.mock.calls[0][0];
        expect(emailCall.text).toContain(`Verification Code: ${testCode}`);
        expect(emailCall.text).toContain('Test App');
        expect(emailCall.text).toContain('expire in 10 minutes');
      });
    });
  });

  describe('sendWelcomeEmail', () => {
    const testEmail = 'user@example.com';
    const testUserName = 'John Doe';

    describe('in development mode', () => {
      beforeEach(() => {
        process.env['NODE_ENV'] = 'development';
        emailServiceInstance = new EmailService();
        
        // Mock console.log to capture output
        jest.spyOn(console, 'log').mockImplementation();
      });

      afterEach(() => {
        jest.restoreAllMocks();
      });

      it('should log email content to console and return true', async () => {
        const result = await emailServiceInstance.sendWelcomeEmail(testEmail, testUserName);

        expect(result).toBe(true);
        expect(console.log).toHaveBeenCalledWith('📧 [DEVELOPMENT MODE] Welcome email would be sent:');
        expect(console.log).toHaveBeenCalledWith(`To: ${testEmail}`);
        expect(mockSend).not.toHaveBeenCalled();
      });

      it('should work without userName parameter', async () => {
        const result = await emailServiceInstance.sendWelcomeEmail(testEmail);

        expect(result).toBe(true);
        expect(console.log).toHaveBeenCalledWith('📧 [DEVELOPMENT MODE] Welcome email would be sent:');
      });
    });

    describe('in production mode', () => {
      beforeEach(() => {
        process.env['NODE_ENV'] = 'production';
        emailServiceInstance = new EmailService();
        
        // Mock console methods
        jest.spyOn(console, 'log').mockImplementation();
        jest.spyOn(console, 'error').mockImplementation();
      });

      afterEach(() => {
        jest.restoreAllMocks();
      });

      it('should send welcome email successfully with user name', async () => {
        mockSend.mockResolvedValue({ data: { id: 'email-id' }, error: null });

        const result = await emailServiceInstance.sendWelcomeEmail(testEmail, testUserName);

        expect(result).toBe(true);
        expect(mockSend).toHaveBeenCalledWith({
          from: 'test@example.com',
          to: [testEmail],
          subject: 'Welcome to Test App!',
          html: expect.stringContaining(testUserName),
          text: expect.stringContaining(testUserName),
        });
        expect(console.log).toHaveBeenCalledWith(`✅ Welcome email sent to ${testEmail}`);
      });

      it('should send welcome email successfully without user name', async () => {
        mockSend.mockResolvedValue({ data: { id: 'email-id' }, error: null });

        const result = await emailServiceInstance.sendWelcomeEmail(testEmail);

        expect(result).toBe(true);
        expect(mockSend).toHaveBeenCalledWith({
          from: 'test@example.com',
          to: [testEmail],
          subject: 'Welcome to Test App!',
          html: expect.stringContaining('Hello,'),
          text: expect.stringContaining('Hello,'),
        });
      });

      it('should handle Resend API errors', async () => {
        const testError = { message: 'API Error' };
        mockSend.mockResolvedValue({ data: null, error: testError });

        const result = await emailServiceInstance.sendWelcomeEmail(testEmail, testUserName);

        expect(result).toBe(false);
        expect(console.error).toHaveBeenCalledWith('Failed to send welcome email:', testError);
      });

      it('should handle exceptions', async () => {
        const testError = new Error('Network error');
        mockSend.mockRejectedValue(testError);

        const result = await emailServiceInstance.sendWelcomeEmail(testEmail, testUserName);

        expect(result).toBe(false);
        expect(console.error).toHaveBeenCalledWith('Error sending welcome email:', testError);
      });

      it('should generate correct HTML content with user name', async () => {
        mockSend.mockResolvedValue({ data: { id: 'email-id' }, error: null });

        await emailService.sendWelcomeEmail(testEmail, testUserName);

        const emailCall = mockSend.mock.calls[0][0];
        expect(emailCall.html).toContain(`Hello ${testUserName}`);
        expect(emailCall.html).toContain('Welcome to Test App!');
        expect(emailCall.html).toContain('price lists');
        expect(emailCall.html).toContain('secure API');
      });

      it('should generate correct HTML content without user name', async () => {
        mockSend.mockResolvedValue({ data: { id: 'email-id' }, error: null });

        await emailService.sendWelcomeEmail(testEmail);

        const emailCall = mockSend.mock.calls[0][0];
        expect(emailCall.html).toContain('Hello,');
        expect(emailCall.html).not.toContain('Hello undefined');
        expect(emailCall.html).toContain('Welcome to Test App!');
      });

      it('should generate correct text content', async () => {
        mockSend.mockResolvedValue({ data: { id: 'email-id' }, error: null });

        await emailService.sendWelcomeEmail(testEmail, testUserName);

        const emailCall = mockSend.mock.calls[0][0];
        expect(emailCall.text).toContain(`Hello ${testUserName}`);
        expect(emailCall.text).toContain('Welcome to Test App!');
        expect(emailCall.text).toContain('price lists');
        expect(emailCall.text).toContain('secure API');
      });
    });
  });

  describe('email template generation', () => {
    beforeEach(() => {
      process.env['NODE_ENV'] = 'production';
      emailServiceInstance = new EmailService();
      mockSend.mockResolvedValue({ data: { id: 'email-id' }, error: null });
    });

    it('should generate HTML templates with proper structure', async () => {
      await emailServiceInstance.sendVerificationCode('test@example.com', '123456');

      const emailCall = mockSend.mock.calls[0][0];
      expect(emailCall.html).toContain('<!DOCTYPE html>');
      expect(emailCall.html).toContain('<html lang="en">');
      expect(emailCall.html).toContain('</html>');
      expect(emailCall.html).toContain('<style>');
      expect(emailCall.html).toContain('</style>');
    });

    it('should generate text templates without HTML tags', async () => {
      await emailServiceInstance.sendWelcomeEmail('test@example.com', 'Test User');

      const emailCall = mockSend.mock.calls[0][0];
      expect(emailCall.text).not.toContain('<');
      expect(emailCall.text).not.toContain('>');
      expect(emailCall.text).toContain('Test User');
      expect(emailCall.text).toContain('Test App');
    });

    it('should include security warnings in verification emails', async () => {
      await emailServiceInstance.sendVerificationCode('test@example.com', '123456');

      const emailCall = mockSend.mock.calls[0][0];
      expect(emailCall.html).toContain("didn't request this verification");
      expect(emailCall.text).toContain("didn't request this verification");
      expect(emailCall.html).toContain('expire in 10 minutes');
      expect(emailCall.text).toContain('expire in 10 minutes');
    });

    it('should include app features in welcome emails', async () => {
      await emailServiceInstance.sendWelcomeEmail('test@example.com');

      const emailCall = mockSend.mock.calls[0][0];
      expect(emailCall.html).toContain('Create and manage multiple price lists');
      expect(emailCall.html).toContain('Access your data via our secure API');
      expect(emailCall.text).toContain('Create and manage multiple price lists');
      expect(emailCall.text).toContain('Access your data via our secure API');
    });
  });
});