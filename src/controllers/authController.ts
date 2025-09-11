import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { userModel } from '../models/User';
import { emailService } from '../services/emailService';
import { CreateUserRequest, LoginRequest, VerifyEmailRequest, AuthResponse } from '../types/User';

export class AuthController {
  private jwtSecret: string;

  constructor() {
    this.jwtSecret = process.env['JWT_SECRET'] || 'default-secret-change-in-production';
  }

  /**
   * Register a new user
   */
  async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password, name }: CreateUserRequest = req.body;

      // Validate input
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required' });
        return;
      }

      if (password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters long' });
        return;
      }

      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        res.status(400).json({ error: 'Invalid email format' });
        return;
      }

      // Check if user already exists
      const existingUser = await userModel.findByEmail(email);
      if (existingUser) {
        res.status(409).json({ error: 'User with this email already exists' });
        return;
      }

      // Create user
      const createUserData: CreateUserRequest = { email, password };
      if (name) {
        createUserData.name = name;
      }
      const user = await userModel.create(createUserData);

      // Get verification code and send email
      const verificationCode = await userModel.getVerificationCode(email);
      if (verificationCode) {
        const emailSent = await emailService.sendVerificationCode(email, verificationCode);
        if (!emailSent) {
          console.warn(`Failed to send verification email to ${email}`);
        }
      }

      // Generate JWT token
      const token = jwt.sign({ userId: user.id }, this.jwtSecret, { expiresIn: '24h' });

      const authResponse: AuthResponse = {
        user,
        token,
      };

      res.status(201).json(authResponse);
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  /**
   * Login user
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password }: LoginRequest = req.body;

      // Validate input
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required' });
        return;
      }

      // Find user
      const user = await userModel.findByEmail(email);
      if (!user) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }

      // Verify password
      const isPasswordValid = await userModel.verifyPassword(password, user.password_hash);
      if (!isPasswordValid) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }

      // If user is not verified, send new verification code
      if (!user.verified) {
        try {
          const verificationCode = await userModel.updateVerificationCode(email);
          const emailSent = await emailService.sendVerificationCode(email, verificationCode);
          if (!emailSent) {
            console.warn(`Failed to send verification email to ${email}`);
          }
        } catch (error) {
          console.error('Error sending verification code:', error);
        }

        res.status(403).json({ 
          error: 'Email not verified. A new verification code has been sent to your email.' 
        });
        return;
      }

      // Generate JWT token
      const token = jwt.sign({ userId: user.id }, this.jwtSecret, { expiresIn: '24h' });

      // Remove sensitive data from user object
      const { password_hash, verification_code, ...userResponse } = user;

      const authResponse: AuthResponse = {
        user: userResponse,
        token,
      };

      res.json(authResponse);
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  /**
   * Verify email with verification code
   */
  async verifyEmail(req: Request, res: Response): Promise<void> {
    try {
      const { email, code }: VerifyEmailRequest = req.body;

      // Validate input
      if (!email || !code) {
        res.status(400).json({ error: 'Email and verification code are required' });
        return;
      }

      // Verify email
      const verified = await userModel.verifyEmail(email, code);
      if (!verified) {
        res.status(400).json({ error: 'Invalid or expired verification code' });
        return;
      }

      // Get updated user data
      const user = await userModel.findByEmail(email);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      // Send welcome email
      try {
        const emailSent = await emailService.sendWelcomeEmail(email, user.name);
        if (!emailSent) {
          console.warn(`Failed to send welcome email to ${email}`);
        }
      } catch (error) {
        console.error('Error sending welcome email:', error);
      }

      // Generate JWT token
      const token = jwt.sign({ userId: user.id }, this.jwtSecret, { expiresIn: '24h' });

      // Remove sensitive data from user object
      const { password_hash, verification_code, ...userResponse } = user;

      const authResponse: AuthResponse = {
        user: userResponse,
        token,
      };

      res.json(authResponse);
    } catch (error) {
      console.error('Email verification error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  /**
   * Resend verification code
   */
  async resendVerificationCode(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;

      // Validate input
      if (!email) {
        res.status(400).json({ error: 'Email is required' });
        return;
      }

      // Find user
      const user = await userModel.findByEmail(email);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      // Check if user is already verified
      if (user.verified) {
        res.status(400).json({ error: 'Email is already verified' });
        return;
      }

      // Update verification code
      const verificationCode = await userModel.updateVerificationCode(email);

      // Send verification email
      const emailSent = await emailService.sendVerificationCode(email, verificationCode);
      if (!emailSent) {
        res.status(500).json({ error: 'Failed to send verification email' });
        return;
      }

      res.json({ message: 'Verification code sent successfully' });
    } catch (error) {
      console.error('Resend verification code error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  /**
   * Get current user profile
   */
  async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).userId; // Set by auth middleware

      const user = await userModel.findById(userId);
      if (!user) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      res.json(user);
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}

export const authController = new AuthController();