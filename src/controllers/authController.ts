import { Request, Response } from 'express';
import { UserModel } from '../models/User';
import { EmailService } from '../services/emailService';
import { JwtService } from '../services/jwtService';
import { LoginRequest, VerifyCodeRequest, AuthResponse } from '../types/User';

export const authController = {
  // Send verification code to email
  async sendVerificationCode(req: Request<{}, AuthResponse, LoginRequest>, res: Response<AuthResponse>): Promise<void> {
    try {
      const { email } = req.body;

      // Validate email
      if (!email || typeof email !== 'string' || !email.trim()) {
        res.status(400).json({
          success: false,
          message: 'Valid email address is required'
        });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();

      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) {
        res.status(400).json({
          success: false,
          message: 'Please provide a valid email address'
        });
        return;
      }

      // Find or create user
      let user = await UserModel.findByEmail(normalizedEmail);
      if (!user) {
        user = await UserModel.create(normalizedEmail);
        console.log(`✅ New user created: ${normalizedEmail}`);
      }

      // Generate 6-digit verification code
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      
      // Set expiration time (10 minutes from now)
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      // Create verification code in database
      await UserModel.createVerificationCode(user.id, code, expiresAt);

      // Send verification code via email
      const emailSent = await EmailService.sendVerificationCode(normalizedEmail, code);
      
      if (!emailSent) {
        res.status(500).json({
          success: false,
          message: 'Failed to send verification code. Please try again.'
        });
        return;
      }

      res.json({
        success: true,
        message: 'Verification code sent to your email address'
      });
    } catch (error) {
      console.error('Error sending verification code:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // Verify code and return JWT token
  async verifyCode(req: Request<{}, AuthResponse, VerifyCodeRequest>, res: Response<AuthResponse>): Promise<void> {
    try {
      const { email, code } = req.body;

      // Validate input
      if (!email || typeof email !== 'string' || !email.trim()) {
        res.status(400).json({
          success: false,
          message: 'Valid email address is required'
        });
        return;
      }

      if (!code || typeof code !== 'string' || !code.trim()) {
        res.status(400).json({
          success: false,
          message: 'Verification code is required'
        });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const normalizedCode = code.trim();

      // Find user
      const user = await UserModel.findByEmail(normalizedEmail);
      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User not found'
        });
        return;
      }

      // Find valid verification code
      const verificationCode = await UserModel.findValidVerificationCode(user.id, normalizedCode);
      if (!verificationCode) {
        res.status(400).json({
          success: false,
          message: 'Invalid or expired verification code'
        });
        return;
      }

      // Mark verification code as used
      await UserModel.markVerificationCodeAsUsed(verificationCode.id);

      // Generate JWT token
      const token = JwtService.generateToken(user);

      // Clean up expired verification codes
      await UserModel.cleanupExpiredVerificationCodes();

      res.json({
        success: true,
        message: 'Login successful',
        token,
        user: {
          id: user.id,
          email: user.email,
          created_at: user.created_at,
          updated_at: user.updated_at
        }
      });
    } catch (error) {
      console.error('Error verifying code:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // Get current user profile
  async getProfile(req: Request, res: Response<AuthResponse>): Promise<void> {
    try {
      const user = (req as any).user; // User attached by auth middleware

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      res.json({
        success: true,
        message: 'Profile retrieved successfully',
        user: {
          id: user.id,
          email: user.email,
          created_at: user.created_at,
          updated_at: user.updated_at
        }
      });
    } catch (error) {
      console.error('Error getting profile:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  },

  // Logout (client-side token removal, but we can add token blacklisting here if needed)
  async logout(_req: Request, res: Response<AuthResponse>): Promise<void> {
    try {
      // For now, logout is handled client-side by removing the token
      // In the future, we could implement token blacklisting here
      res.json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error) {
      console.error('Error during logout:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
};
