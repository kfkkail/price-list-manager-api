import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authController } from '../controllers/authController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// Rate limiting for authentication endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 verification attempts per windowMs
  message: {
    success: false,
    message: 'Too many verification attempts, please try again later'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/login - Send verification code
router.post('/login', authLimiter, authController.sendVerificationCode);

// POST /api/auth/verify - Verify code and get token
router.post('/verify', verificationLimiter, authController.verifyCode);

// GET /api/auth/profile - Get current user profile (protected)
router.get('/profile', authenticateToken, authController.getProfile);

// POST /api/auth/logout - Logout (protected)
router.post('/logout', authenticateToken, authController.logout);

export default router;
