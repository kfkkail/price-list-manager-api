import { Response, NextFunction } from 'express';
import { authenticateToken, optionalAuth } from './auth';
import { JwtService } from '../services/jwtService';
import { UserModel } from '../models/User';
import { AuthenticatedRequest } from '../types/User';

// Mock dependencies
jest.mock('../services/jwtService');
jest.mock('../models/User');

const mockJwtService = JwtService as jest.Mocked<typeof JwtService>;
const mockUserModel = UserModel as jest.Mocked<typeof UserModel>;

describe('Authentication Middleware', () => {
  let mockRequest: Partial<AuthenticatedRequest>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    
    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnValue({ json: mockJson });
    mockNext = jest.fn();
    
    mockRequest = {
      headers: {},
    };
    
    mockResponse = {
      json: mockJson,
      status: mockStatus,
    };
  });

  describe('authenticateToken', () => {
    it('should authenticate valid token and attach user', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const mockPayload = {
        userId: 1,
        email: 'test@example.com',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      };

      mockRequest.headers = {
        authorization: 'Bearer valid-token',
      };

      mockJwtService.extractTokenFromHeader.mockReturnValue('valid-token');
      mockJwtService.verifyToken.mockReturnValue(mockPayload);
      mockJwtService.isTokenExpired.mockReturnValue(false);
      mockUserModel.findById.mockResolvedValue(mockUser);

      await authenticateToken(
        mockRequest as any,
        mockResponse as Response,
        mockNext
      );

      expect(mockJwtService.extractTokenFromHeader).toHaveBeenCalledWith('Bearer valid-token');
      expect(mockJwtService.verifyToken).toHaveBeenCalledWith('valid-token');
      expect(mockUserModel.findById).toHaveBeenCalledWith(1);
      expect(mockRequest.user).toEqual(mockUser);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should return 401 when no token provided', async () => {
      mockRequest.headers = {};

      mockJwtService.extractTokenFromHeader.mockReturnValue(null);

      await authenticateToken(
        mockRequest as any,
        mockResponse as Response,
        mockNext
      );

      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'Access token required',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token is invalid', async () => {
      mockRequest.headers = {
        authorization: 'Bearer invalid-token',
      };

      mockJwtService.extractTokenFromHeader.mockReturnValue('invalid-token');
      mockJwtService.verifyToken.mockReturnValue(null);

      await authenticateToken(
        mockRequest as any,
        mockResponse as Response,
        mockNext
      );

      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'Invalid or expired token',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when token is expired', async () => {
      const mockPayload = {
        userId: 1,
        email: 'test@example.com',
        iat: Math.floor(Date.now() / 1000) - 3600,
        exp: Math.floor(Date.now() / 1000) - 1800,
      };

      mockRequest.headers = {
        authorization: 'Bearer expired-token',
      };

      mockJwtService.extractTokenFromHeader.mockReturnValue('expired-token');
      mockJwtService.verifyToken.mockReturnValue(mockPayload);
      mockJwtService.isTokenExpired.mockReturnValue(true);

      await authenticateToken(
        mockRequest as any,
        mockResponse as Response,
        mockNext
      );

      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'Token has expired',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 when user not found', async () => {
      const mockPayload = {
        userId: 999,
        email: 'nonexistent@example.com',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      };

      mockRequest.headers = {
        authorization: 'Bearer valid-token',
      };

      mockJwtService.extractTokenFromHeader.mockReturnValue('valid-token');
      mockJwtService.verifyToken.mockReturnValue(mockPayload);
      mockJwtService.isTokenExpired.mockReturnValue(false);
      mockUserModel.findById.mockResolvedValue(null);

      await authenticateToken(
        mockRequest as any,
        mockResponse as Response,
        mockNext
      );

      expect(mockStatus).toHaveBeenCalledWith(401);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'User not found',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('optionalAuth', () => {
    it('should continue without authentication when no token provided', async () => {
      mockRequest.headers = {};

      await optionalAuth(
        mockRequest as any,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
    });

    it('should authenticate and attach user when valid token provided', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const mockPayload = {
        userId: 1,
        email: 'test@example.com',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      };

      mockRequest.headers = {
        authorization: 'Bearer valid-token',
      };

      mockJwtService.extractTokenFromHeader.mockReturnValue('valid-token');
      mockJwtService.verifyToken.mockReturnValue(mockPayload);
      mockJwtService.isTokenExpired.mockReturnValue(false);
      mockUserModel.findById.mockResolvedValue(mockUser);

      await optionalAuth(
        mockRequest as any,
        mockResponse as Response,
        mockNext
      );

      expect(mockRequest.user).toEqual(mockUser);
      expect(mockNext).toHaveBeenCalled();
    });

    it('should continue without authentication when token is invalid', async () => {
      mockRequest.headers = {
        authorization: 'Bearer invalid-token',
      };

      mockJwtService.extractTokenFromHeader.mockReturnValue('invalid-token');
      mockJwtService.verifyToken.mockReturnValue(null);

      await optionalAuth(
        mockRequest as any,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
    });

    it('should continue without authentication when user not found', async () => {
      const mockPayload = {
        userId: 999,
        email: 'nonexistent@example.com',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      };

      mockRequest.headers = {
        authorization: 'Bearer valid-token',
      };

      mockJwtService.extractTokenFromHeader.mockReturnValue('valid-token');
      mockJwtService.verifyToken.mockReturnValue(mockPayload);
      mockJwtService.isTokenExpired.mockReturnValue(false);
      mockUserModel.findById.mockResolvedValue(null);

      await optionalAuth(
        mockRequest as any,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalled();
      expect(mockRequest.user).toBeUndefined();
    });
  });
});
