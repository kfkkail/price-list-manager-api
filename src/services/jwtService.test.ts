import { JwtService } from './jwtService';
import { User } from '../types/User';

// Mock environment variables
const originalEnv = process.env;

describe('JwtService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...originalEnv };
    process.env['JWT_SECRET'] = 'test-secret-key';
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('generateToken', () => {
    it('should generate a valid JWT token', () => {
      const user: User = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const token = JwtService.generateToken(user);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3); // JWT has 3 parts
    });
  });

  describe('verifyToken', () => {
    it('should verify a valid token', () => {
      const user: User = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const token = JwtService.generateToken(user);
      const payload = JwtService.verifyToken(token);

      expect(payload).toBeDefined();
      expect(payload?.userId).toBe(1);
      expect(payload?.email).toBe('test@example.com');
    });

    it('should return null for invalid token', () => {
      const payload = JwtService.verifyToken('invalid-token');

      expect(payload).toBeNull();
    });

    it('should return null for token with wrong secret', () => {
      const user: User = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      // Generate token with one secret (not used in this test)
      JwtService.generateToken(user);

      // Create a new JWT service instance with different secret
      const differentSecret = 'different-secret';
      const differentToken = require('jsonwebtoken').sign(
        { userId: user.id, email: user.email },
        differentSecret,
        { expiresIn: '24h' }
      );

      // Try to verify token with original secret
      const payload = JwtService.verifyToken(differentToken);

      expect(payload).toBeNull();
    });
  });

  describe('extractTokenFromHeader', () => {
    it('should extract token from valid Bearer header', () => {
      const token = JwtService.extractTokenFromHeader('Bearer valid-token');

      expect(token).toBe('valid-token');
    });

    it('should return null for invalid header format', () => {
      const token = JwtService.extractTokenFromHeader('Invalid valid-token');

      expect(token).toBeNull();
    });

    it('should return null for missing header', () => {
      const token = JwtService.extractTokenFromHeader(undefined);

      expect(token).toBeNull();
    });

    it('should return null for empty header', () => {
      const token = JwtService.extractTokenFromHeader('');

      expect(token).toBeNull();
    });
  });

  describe('isTokenExpired', () => {
    it('should return true for expired token', () => {
      const expiredPayload = {
        userId: 1,
        email: 'test@example.com',
        iat: Math.floor(Date.now() / 1000) - 3600, // 1 hour ago
        exp: Math.floor(Date.now() / 1000) - 1800, // 30 minutes ago
      };

      const isExpired = JwtService.isTokenExpired(expiredPayload);

      expect(isExpired).toBe(true);
    });

    it('should return false for valid token', () => {
      const validPayload = {
        userId: 1,
        email: 'test@example.com',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
      };

      const isExpired = JwtService.isTokenExpired(validPayload);

      expect(isExpired).toBe(false);
    });
  });

  describe('getTokenExpirationTime', () => {
    it('should return expiration time 24 hours from now', () => {
      const expirationTime = JwtService.getTokenExpirationTime();
      const expectedTime = Math.floor(Date.now() / 1000) + (24 * 60 * 60);

      expect(expirationTime).toBeCloseTo(expectedTime, -2); // Within 100 seconds
    });
  });

  describe('decodeTokenWithoutVerification', () => {
    it('should decode token without verification', () => {
      const user: User = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      const token = JwtService.generateToken(user);
      const payload = JwtService.decodeTokenWithoutVerification(token);

      expect(payload).toBeDefined();
      expect(payload?.userId).toBe(1);
      expect(payload?.email).toBe('test@example.com');
    });

    it('should return null for invalid token', () => {
      const payload = JwtService.decodeTokenWithoutVerification('invalid-token');

      expect(payload).toBeNull();
    });
  });
});
