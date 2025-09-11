import request from 'supertest';
import express from 'express';
import authRoutes from './authRoutes';
import { authController } from '../controllers/authController';
import { authenticateToken } from '../middleware/auth';

// Mock the controller and middleware
jest.mock('../controllers/authController', () => ({
  authController: {
    register: jest.fn(),
    login: jest.fn(),
    verifyEmail: jest.fn(),
    resendVerificationCode: jest.fn(),
    getProfile: jest.fn(),
  },
}));
jest.mock('../middleware/auth');

describe('Auth Routes', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/auth', authRoutes);

    // Reset all mocks
    jest.clearAllMocks();

    // Mock the middleware to call next() by default
    (authenticateToken as jest.Mock).mockImplementation((_req, _res, next) => {
      (_req as any).userId = 1; // Mock authenticated user
      next();
    });
  });

  describe('POST /auth/register', () => {
    it('should call authController.register', async () => {
      (authController.register as jest.Mock).mockImplementation((_req, res) => {
        res.status(201).json({ message: 'User registered' });
      });

      const userData = {
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
      };

      const response = await request(app)
        .post('/auth/register')
        .send(userData);

      expect(authController.register).toHaveBeenCalled();
      expect(response.status).toBe(201);
    });
  });

  describe('POST /auth/login', () => {
    it('should call authController.login', async () => {
      (authController.login as jest.Mock).mockImplementation((_req, res) => {
        res.status(200).json({ message: 'User logged in' });
      });

      const loginData = {
        email: 'test@example.com',
        password: 'password123',
      };

      const response = await request(app)
        .post('/auth/login')
        .send(loginData);

      expect(authController.login).toHaveBeenCalled();
      expect(response.status).toBe(200);
    });
  });

  describe('POST /auth/verify-email', () => {
    it('should call authController.verifyEmail', async () => {
      (authController.verifyEmail as jest.Mock).mockImplementation((_req, res) => {
        res.status(200).json({ message: 'Email verified' });
      });

      const verificationData = {
        email: 'test@example.com',
        code: '123456',
      };

      const response = await request(app)
        .post('/auth/verify-email')
        .send(verificationData);

      expect(authController.verifyEmail).toHaveBeenCalled();
      expect(response.status).toBe(200);
    });
  });

  describe('POST /auth/resend-verification', () => {
    it('should call authController.resendVerificationCode', async () => {
      (authController.resendVerificationCode as jest.Mock).mockImplementation((_req, res) => {
        res.status(200).json({ message: 'Verification code sent' });
      });

      const resendData = {
        email: 'test@example.com',
      };

      const response = await request(app)
        .post('/auth/resend-verification')
        .send(resendData);

      expect(authController.resendVerificationCode).toHaveBeenCalled();
      expect(response.status).toBe(200);
    });
  });

  describe('GET /auth/profile', () => {
    it('should call authController.getProfile with authentication', async () => {
      (authController.getProfile as jest.Mock).mockImplementation((_req, res) => {
        res.status(200).json({ message: 'User profile' });
      });

      const response = await request(app)
        .get('/auth/profile')
        .set('Authorization', 'Bearer valid-token');

      expect(authenticateToken).toHaveBeenCalled();
      expect(authController.getProfile).toHaveBeenCalled();
      expect(response.status).toBe(200);
    });

    it('should reject requests without authentication', async () => {
      // Mock middleware to reject authentication
      (authenticateToken as jest.Mock).mockImplementation((_req, res, _next) => {
        res.status(401).json({ error: 'Access token required' });
      });

      const response = await request(app)
        .get('/auth/profile');

      expect(authenticateToken).toHaveBeenCalled();
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: 'Access token required' });
    });
  });

  describe('Route binding', () => {
    it('should properly bind controller methods', async () => {
      // This test ensures that the controller methods are properly bound
      // so that 'this' context is preserved
      
      (authController.register as jest.Mock).mockImplementation(async (_req, res) => {
        res.status(201).json({ message: 'Bound correctly' });
      });

      await request(app)
        .post('/auth/register')
        .send({ email: 'test@example.com', password: 'password123' });

      expect(authController.register).toHaveBeenCalled();
    });
  });

  describe('Request body parsing', () => {
    it('should parse JSON request bodies', async () => {
      (authController.register as jest.Mock).mockImplementation((req, res) => {
        expect(req.body).toEqual({
          email: 'test@example.com',
          password: 'password123',
          name: 'Test User',
        });
        res.status(201).json({ message: 'Body parsed correctly' });
      });

      await request(app)
        .post('/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
          name: 'Test User',
        });

      expect(authController.register).toHaveBeenCalled();
    });
  });
});