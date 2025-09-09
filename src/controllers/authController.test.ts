import { Request, Response } from 'express';
import { authController } from './authController';
import { UserModel } from '../models/User';
import { EmailService } from '../services/emailService';
import { JwtService } from '../services/jwtService';
import { AuthenticatedRequest } from '../types/User';

// Mock dependencies
jest.mock('../models/User');
jest.mock('../services/emailService');
jest.mock('../services/jwtService');

const mockUserModel = UserModel as jest.Mocked<typeof UserModel>;
const mockEmailService = EmailService as jest.Mocked<typeof EmailService>;
const mockJwtService = JwtService as jest.Mocked<typeof JwtService>;

describe('authController', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnValue({ json: mockJson });
    
    mockResponse = {
      json: mockJson,
      status: mockStatus,
    };
  });

  describe('sendVerificationCode', () => {
    it('should send verification code for existing user', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockRequest = {
        body: { email: 'test@example.com' },
      };

      mockUserModel.findByEmail.mockResolvedValue(mockUser);
      mockUserModel.createVerificationCode.mockResolvedValue({
        id: 1,
        user_id: 1,
        code: '123456',
        expires_at: new Date(),
        used: false,
        created_at: new Date(),
      });
      mockEmailService.sendVerificationCode.mockResolvedValue(true);

      await authController.sendVerificationCode(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockUserModel.findByEmail).toHaveBeenCalledWith('test@example.com');
      expect(mockUserModel.createVerificationCode).toHaveBeenCalled();
      expect(mockEmailService.sendVerificationCode).toHaveBeenCalledWith('test@example.com', expect.any(String));
      expect(mockJson).toHaveBeenCalledWith({
        success: true,
        message: 'Verification code sent to your email address',
      });
    });

    it('should create new user and send verification code', async () => {
      const mockUser = {
        id: 1,
        email: 'new@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockRequest = {
        body: { email: 'new@example.com' },
      };

      mockUserModel.findByEmail.mockResolvedValue(null);
      mockUserModel.create.mockResolvedValue(mockUser);
      mockUserModel.createVerificationCode.mockResolvedValue({
        id: 1,
        user_id: 1,
        code: '123456',
        expires_at: new Date(),
        used: false,
        created_at: new Date(),
      });
      mockEmailService.sendVerificationCode.mockResolvedValue(true);

      await authController.sendVerificationCode(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockUserModel.findByEmail).toHaveBeenCalledWith('new@example.com');
      expect(mockUserModel.create).toHaveBeenCalledWith('new@example.com');
      expect(mockJson).toHaveBeenCalledWith({
        success: true,
        message: 'Verification code sent to your email address',
      });
    });

    it('should return error for invalid email', async () => {
      mockRequest = {
        body: { email: 'invalid-email' },
      };

      await authController.sendVerificationCode(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'Please provide a valid email address',
      });
    });

    it('should return error when email sending fails', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockRequest = {
        body: { email: 'test@example.com' },
      };

      mockUserModel.findByEmail.mockResolvedValue(mockUser);
      mockUserModel.createVerificationCode.mockResolvedValue({
        id: 1,
        user_id: 1,
        code: '123456',
        expires_at: new Date(),
        used: false,
        created_at: new Date(),
      });
      mockEmailService.sendVerificationCode.mockResolvedValue(false);

      await authController.sendVerificationCode(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'Failed to send verification code. Please try again.',
      });
    });
  });

  describe('verifyCode', () => {
    it('should verify code and return token', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const mockVerificationCode = {
        id: 1,
        user_id: 1,
        code: '123456',
        expires_at: new Date(Date.now() + 5 * 60 * 1000),
        used: false,
        created_at: new Date(),
      };

      mockRequest = {
        body: { email: 'test@example.com', code: '123456' },
      };

      mockUserModel.findByEmail.mockResolvedValue(mockUser);
      mockUserModel.findValidVerificationCode.mockResolvedValue(mockVerificationCode);
      mockUserModel.markVerificationCodeAsUsed.mockResolvedValue();
      mockUserModel.cleanupExpiredVerificationCodes.mockResolvedValue();
      mockJwtService.generateToken.mockReturnValue('mock-jwt-token');

      await authController.verifyCode(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockUserModel.findByEmail).toHaveBeenCalledWith('test@example.com');
      expect(mockUserModel.findValidVerificationCode).toHaveBeenCalledWith(1, '123456');
      expect(mockUserModel.markVerificationCodeAsUsed).toHaveBeenCalledWith(1);
      expect(mockJwtService.generateToken).toHaveBeenCalledWith(mockUser);
      expect(mockJson).toHaveBeenCalledWith({
        success: true,
        message: 'Login successful',
        token: 'mock-jwt-token',
        user: mockUser,
      });
    });

    it('should return error for invalid verification code', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockRequest = {
        body: { email: 'test@example.com', code: '999999' },
      };

      mockUserModel.findByEmail.mockResolvedValue(mockUser);
      mockUserModel.findValidVerificationCode.mockResolvedValue(null);

      await authController.verifyCode(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'Invalid or expired verification code',
      });
    });

    it('should return error for non-existent user', async () => {
      mockRequest = {
        body: { email: 'nonexistent@example.com', code: '123456' },
      };

      mockUserModel.findByEmail.mockResolvedValue(null);

      await authController.verifyCode(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockStatus).toHaveBeenCalledWith(404);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'User not found',
      });
    });
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockRequest = {
        user: mockUser,
      } as AuthenticatedRequest;

      await authController.getProfile(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockJson).toHaveBeenCalledWith({
        success: true,
        message: 'Profile retrieved successfully',
        user: mockUser,
      });
    });

    it('should return error when user not authenticated', async () => {
      mockRequest = {};

      await authController.getProfile(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'User not authenticated',
      });
    });
  });

  describe('logout', () => {
    it('should return success message', async () => {
      await authController.logout(
        mockRequest as Request,
        mockResponse as Response
      );

      expect(mockJson).toHaveBeenCalledWith({
        success: true,
        message: 'Logged out successfully',
      });
    });
  });
});
