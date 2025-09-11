import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AuthController } from './authController';
import { userModel } from '../models/User';
import { emailService } from '../services/emailService';

// Mock dependencies
jest.mock('../models/User');
jest.mock('../services/emailService');
jest.mock('jsonwebtoken');

describe('AuthController', () => {
  let authController: AuthController;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;

  const mockUser = {
    id: 1,
    email: 'test@example.com',
    password_hash: 'hashed_password',
    name: 'Test User',
    verified: true,
    created_at: new Date(),
    updated_at: new Date(),
  };

  const mockUserResponse = {
    id: 1,
    email: 'test@example.com',
    name: 'Test User',
    verified: true,
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeEach(() => {
    authController = new AuthController();
    
    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnValue({ json: mockJson });
    
    mockRequest = {
      body: {},
    };
    
    mockResponse = {
      json: mockJson,
      status: mockStatus,
    };

    // Reset all mocks
    jest.clearAllMocks();
    
    // Setup default mock implementations
    (jwt.sign as jest.Mock).mockReturnValue('mock-jwt-token');
    (userModel.findByEmail as jest.Mock).mockResolvedValue(null);
    (userModel.create as jest.Mock).mockResolvedValue(mockUserResponse);
    (userModel.getVerificationCode as jest.Mock).mockResolvedValue('123456');
    (emailService.sendVerificationCode as jest.Mock).mockResolvedValue(true);
    (emailService.sendWelcomeEmail as jest.Mock).mockResolvedValue(true);
  });

  describe('register', () => {
    const validRegistrationData = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
    };

    it('should register a new user successfully', async () => {
      mockRequest.body = validRegistrationData;

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(userModel.create).toHaveBeenCalledWith(validRegistrationData);
      expect(emailService.sendVerificationCode).toHaveBeenCalledWith('test@example.com', '123456');
      expect(jwt.sign).toHaveBeenCalledWith({ userId: 1 }, expect.any(String), { expiresIn: '24h' });
      expect(mockStatus).toHaveBeenCalledWith(201);
      expect(mockJson).toHaveBeenCalledWith({
        user: mockUserResponse,
        token: 'mock-jwt-token',
      });
    });

    it('should return 400 if email is missing', async () => {
      mockRequest.body = { password: 'password123' };

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Email and password are required' });
    });

    it('should return 400 if password is missing', async () => {
      mockRequest.body = { email: 'test@example.com' };

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Email and password are required' });
    });

    it('should return 400 if password is too short', async () => {
      mockRequest.body = { email: 'test@example.com', password: '123' };

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Password must be at least 8 characters long' });
    });

    it('should return 400 if email format is invalid', async () => {
      mockRequest.body = { email: 'invalid-email', password: 'password123' };

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Invalid email format' });
    });

    it('should return 409 if user already exists', async () => {
      mockRequest.body = validRegistrationData;
      (userModel.findByEmail as jest.Mock).mockResolvedValue(mockUser);

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(409);
      expect(mockJson).toHaveBeenCalledWith({ error: 'User with this email already exists' });
    });

    it('should handle email sending failure gracefully', async () => {
      mockRequest.body = validRegistrationData;
      (emailService.sendVerificationCode as jest.Mock).mockResolvedValue(false);
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(consoleSpy).toHaveBeenCalledWith('Failed to send verification email to test@example.com');
      expect(mockStatus).toHaveBeenCalledWith(201); // Should still succeed
      
      consoleSpy.mockRestore();
    });

    it('should handle database errors', async () => {
      mockRequest.body = validRegistrationData;
      (userModel.create as jest.Mock).mockRejectedValue(new Error('Database error'));
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Internal server error' });
      
      consoleSpy.mockRestore();
    });
  });

  describe('login', () => {
    const validLoginData = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should login user successfully', async () => {
      mockRequest.body = validLoginData;
      (userModel.findByEmail as jest.Mock).mockResolvedValue(mockUser);
      (userModel.verifyPassword as jest.Mock).mockResolvedValue(true);

      await authController.login(mockRequest as Request, mockResponse as Response);

      expect(userModel.verifyPassword).toHaveBeenCalledWith('password123', 'hashed_password');
      expect(jwt.sign).toHaveBeenCalledWith({ userId: 1 }, expect.any(String), { expiresIn: '24h' });
      expect(mockJson).toHaveBeenCalledWith({
        user: expect.objectContaining({
          id: 1,
          email: 'test@example.com',
          verified: true,
        }),
        token: 'mock-jwt-token',
      });
    });

    it('should return 400 if email is missing', async () => {
      mockRequest.body = { password: 'password123' };

      await authController.login(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Email and password are required' });
    });

    it('should return 401 if user not found', async () => {
      mockRequest.body = validLoginData;
      (userModel.findByEmail as jest.Mock).mockResolvedValue(null);

      await authController.login(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Invalid credentials' });
    });

    it('should return 401 if password is incorrect', async () => {
      mockRequest.body = validLoginData;
      (userModel.findByEmail as jest.Mock).mockResolvedValue(mockUser);
      (userModel.verifyPassword as jest.Mock).mockResolvedValue(false);

      await authController.login(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Invalid credentials' });
    });

    it('should send verification code if user is not verified', async () => {
      mockRequest.body = validLoginData;
      const unverifiedUser = { ...mockUser, verified: false };
      (userModel.findByEmail as jest.Mock).mockResolvedValue(unverifiedUser);
      (userModel.verifyPassword as jest.Mock).mockResolvedValue(true);
      (userModel.updateVerificationCode as jest.Mock).mockResolvedValue('654321');

      await authController.login(mockRequest as Request, mockResponse as Response);

      expect(userModel.updateVerificationCode).toHaveBeenCalledWith('test@example.com');
      expect(emailService.sendVerificationCode).toHaveBeenCalledWith('test@example.com', '654321');
      expect(mockStatus).toHaveBeenCalledWith(403);
      expect(mockJson).toHaveBeenCalledWith({ 
        error: 'Email not verified. A new verification code has been sent to your email.' 
      });
    });

    it('should not include sensitive data in response', async () => {
      mockRequest.body = validLoginData;
      (userModel.findByEmail as jest.Mock).mockResolvedValue(mockUser);
      (userModel.verifyPassword as jest.Mock).mockResolvedValue(true);

      await authController.login(mockRequest as Request, mockResponse as Response);

      const responseCall = mockJson.mock.calls[0][0];
      expect(responseCall.user).not.toHaveProperty('password_hash');
      expect(responseCall.user).not.toHaveProperty('verification_code');
    });
  });

  describe('verifyEmail', () => {
    const validVerificationData = {
      email: 'test@example.com',
      code: '123456',
    };

    it('should verify email successfully', async () => {
      mockRequest.body = validVerificationData;
      (userModel.verifyEmail as jest.Mock).mockResolvedValue(true);
      (userModel.findByEmail as jest.Mock).mockResolvedValue(mockUser);

      await authController.verifyEmail(mockRequest as Request, mockResponse as Response);

      expect(userModel.verifyEmail).toHaveBeenCalledWith('test@example.com', '123456');
      expect(emailService.sendWelcomeEmail).toHaveBeenCalledWith('test@example.com', 'Test User');
      expect(jwt.sign).toHaveBeenCalledWith({ userId: 1 }, expect.any(String), { expiresIn: '24h' });
      expect(mockJson).toHaveBeenCalledWith({
        user: expect.objectContaining({
          id: 1,
          email: 'test@example.com',
        }),
        token: 'mock-jwt-token',
      });
    });

    it('should return 400 if email is missing', async () => {
      mockRequest.body = { code: '123456' };

      await authController.verifyEmail(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Email and verification code are required' });
    });

    it('should return 400 if verification code is invalid', async () => {
      mockRequest.body = validVerificationData;
      (userModel.verifyEmail as jest.Mock).mockResolvedValue(false);

      await authController.verifyEmail(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Invalid or expired verification code' });
    });

    it('should handle welcome email sending failure gracefully', async () => {
      mockRequest.body = validVerificationData;
      (userModel.verifyEmail as jest.Mock).mockResolvedValue(true);
      (userModel.findByEmail as jest.Mock).mockResolvedValue(mockUser);
      (emailService.sendWelcomeEmail as jest.Mock).mockResolvedValue(false);
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      await authController.verifyEmail(mockRequest as Request, mockResponse as Response);

      expect(consoleSpy).toHaveBeenCalledWith('Failed to send welcome email to test@example.com');
      expect(mockJson).toHaveBeenCalledWith(expect.objectContaining({
        user: expect.any(Object),
        token: 'mock-jwt-token',
      }));
      
      consoleSpy.mockRestore();
    });
  });

  describe('resendVerificationCode', () => {
    it('should resend verification code successfully', async () => {
      mockRequest.body = { email: 'test@example.com' };
      const unverifiedUser = { ...mockUser, verified: false };
      (userModel.findByEmail as jest.Mock).mockResolvedValue(unverifiedUser);
      (userModel.updateVerificationCode as jest.Mock).mockResolvedValue('654321');

      await authController.resendVerificationCode(mockRequest as Request, mockResponse as Response);

      expect(userModel.updateVerificationCode).toHaveBeenCalledWith('test@example.com');
      expect(emailService.sendVerificationCode).toHaveBeenCalledWith('test@example.com', '654321');
      expect(mockJson).toHaveBeenCalledWith({ message: 'Verification code sent successfully' });
    });

    it('should return 400 if email is missing', async () => {
      mockRequest.body = {};

      await authController.resendVerificationCode(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Email is required' });
    });

    it('should return 404 if user not found', async () => {
      mockRequest.body = { email: 'test@example.com' };
      (userModel.findByEmail as jest.Mock).mockResolvedValue(null);

      await authController.resendVerificationCode(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(404);
      expect(mockJson).toHaveBeenCalledWith({ error: 'User not found' });
    });

    it('should return 400 if user is already verified', async () => {
      mockRequest.body = { email: 'test@example.com' };
      (userModel.findByEmail as jest.Mock).mockResolvedValue(mockUser); // verified: true

      await authController.resendVerificationCode(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Email is already verified' });
    });

    it('should return 500 if email sending fails', async () => {
      mockRequest.body = { email: 'test@example.com' };
      const unverifiedUser = { ...mockUser, verified: false };
      (userModel.findByEmail as jest.Mock).mockResolvedValue(unverifiedUser);
      (userModel.updateVerificationCode as jest.Mock).mockResolvedValue('654321');
      (emailService.sendVerificationCode as jest.Mock).mockResolvedValue(false);

      await authController.resendVerificationCode(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith({ error: 'Failed to send verification email' });
    });
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      (mockRequest as any).userId = 1;
      (userModel.findById as jest.Mock).mockResolvedValue(mockUserResponse);

      await authController.getProfile(mockRequest as Request, mockResponse as Response);

      expect(userModel.findById).toHaveBeenCalledWith(1);
      expect(mockJson).toHaveBeenCalledWith(mockUserResponse);
    });

    it('should return 404 if user not found', async () => {
      (mockRequest as any).userId = 999;
      (userModel.findById as jest.Mock).mockResolvedValue(null);

      await authController.getProfile(mockRequest as Request, mockResponse as Response);

      expect(mockStatus).toHaveBeenCalledWith(404);
      expect(mockJson).toHaveBeenCalledWith({ error: 'User not found' });
    });
  });
});