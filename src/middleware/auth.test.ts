import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticateToken } from './auth';

// Mock jsonwebtoken
jest.mock('jsonwebtoken');

describe('authenticateToken middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;

  beforeEach(() => {
    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnValue({ json: mockJson });
    
    mockRequest = {
      headers: {},
    };
    
    mockResponse = {
      json: mockJson,
      status: mockStatus,
    };
    
    mockNext = jest.fn();

    jest.clearAllMocks();
  });

  it('should authenticate valid token successfully', () => {
    mockRequest.headers = {
      authorization: 'Bearer valid-token',
    };

    const mockDecoded = { userId: 1 };
    (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

    authenticateToken(mockRequest as Request, mockResponse as Response, mockNext);

    expect(jwt.verify).toHaveBeenCalledWith('valid-token', expect.any(String));
    expect((mockRequest as any).userId).toBe(1);
    expect(mockNext).toHaveBeenCalled();
    expect(mockStatus).not.toHaveBeenCalled();
  });

  it('should return 401 if no authorization header', () => {
    mockRequest.headers = {};

    authenticateToken(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockStatus).toHaveBeenCalledWith(401);
    expect(mockJson).toHaveBeenCalledWith({ error: 'Access token required' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 401 if authorization header has no token', () => {
    mockRequest.headers = {
      authorization: 'Bearer',
    };

    authenticateToken(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockStatus).toHaveBeenCalledWith(401);
    expect(mockJson).toHaveBeenCalledWith({ error: 'Access token required' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 401 if authorization header format is invalid', () => {
    mockRequest.headers = {
      authorization: 'invalid-format',
    };

    authenticateToken(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockStatus).toHaveBeenCalledWith(401);
    expect(mockJson).toHaveBeenCalledWith({ error: 'Access token required' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 401 if token is expired', () => {
    mockRequest.headers = {
      authorization: 'Bearer expired-token',
    };

    const expiredError = new jwt.TokenExpiredError('Token expired', new Date());
    (jwt.verify as jest.Mock).mockImplementation(() => {
      throw expiredError;
    });

    authenticateToken(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockStatus).toHaveBeenCalledWith(401);
    expect(mockJson).toHaveBeenCalledWith({ error: 'Token expired' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 401 if token is invalid', () => {
    mockRequest.headers = {
      authorization: 'Bearer invalid-token',
    };

    const invalidError = new jwt.JsonWebTokenError('Invalid token');
    (jwt.verify as jest.Mock).mockImplementation(() => {
      throw invalidError;
    });

    authenticateToken(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockStatus).toHaveBeenCalledWith(401);
    expect(mockJson).toHaveBeenCalledWith({ error: 'Invalid token' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 500 for other JWT errors', () => {
    mockRequest.headers = {
      authorization: 'Bearer some-token',
    };

    const genericError = new Error('Some other error');
    (jwt.verify as jest.Mock).mockImplementation(() => {
      throw genericError;
    });

    authenticateToken(mockRequest as Request, mockResponse as Response, mockNext);

    expect(mockStatus).toHaveBeenCalledWith(500);
    expect(mockJson).toHaveBeenCalledWith({ error: 'Token verification failed' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should use JWT_SECRET from environment', () => {
    const originalEnv = process.env['JWT_SECRET'];
    process.env['JWT_SECRET'] = 'test-secret';

    mockRequest.headers = {
      authorization: 'Bearer valid-token',
    };

    const mockDecoded = { userId: 1 };
    (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

    authenticateToken(mockRequest as Request, mockResponse as Response, mockNext);

    expect(jwt.verify).toHaveBeenCalledWith('valid-token', 'test-secret');

    // Restore original environment
    if (originalEnv) {
      process.env['JWT_SECRET'] = originalEnv;
    } else {
      delete process.env['JWT_SECRET'];
    }
  });

  it('should use default secret if JWT_SECRET not set', () => {
    const originalEnv = process.env['JWT_SECRET'];
    delete process.env['JWT_SECRET'];

    mockRequest.headers = {
      authorization: 'Bearer valid-token',
    };

    const mockDecoded = { userId: 1 };
    (jwt.verify as jest.Mock).mockReturnValue(mockDecoded);

    authenticateToken(mockRequest as Request, mockResponse as Response, mockNext);

    expect(jwt.verify).toHaveBeenCalledWith('valid-token', 'default-secret-change-in-production');

    // Restore original environment
    if (originalEnv) {
      process.env['JWT_SECRET'] = originalEnv;
    }
  });
});