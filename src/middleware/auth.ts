import { Response, NextFunction } from 'express';
import { JwtService } from '../services/jwtService';
import { UserModel } from '../models/User';
import { AuthenticatedRequest } from '../types/User';

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = JwtService.extractTokenFromHeader(authHeader);

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access token required'
      });
      return;
    }

    const payload = JwtService.verifyToken(token);
    if (!payload) {
      res.status(401).json({
        success: false,
        message: 'Invalid or expired token'
      });
      return;
    }

    // Check if token is expired
    if (JwtService.isTokenExpired(payload)) {
      res.status(401).json({
        success: false,
        message: 'Token has expired'
      });
      return;
    }

    // Fetch user from database to ensure they still exist
    const user = await UserModel.findById(payload.userId);
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'User not found'
      });
      return;
    }

    // Attach user to request object
    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({
      success: false,
      message: 'Authentication failed'
    });
  }
};

export const optionalAuth = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = JwtService.extractTokenFromHeader(authHeader);

    if (!token) {
      // No token provided, continue without authentication
      next();
      return;
    }

    const payload = JwtService.verifyToken(token);
    if (!payload || JwtService.isTokenExpired(payload)) {
      // Invalid or expired token, continue without authentication
      next();
      return;
    }

    // Fetch user from database
    const user = await UserModel.findById(payload.userId);
    if (user) {
      req.user = user;
    }

    next();
  } catch (error) {
    console.error('Optional authentication error:', error);
    // Continue without authentication on error
    next();
  }
};
