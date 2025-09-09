import { Request } from 'express';

export interface User {
  id: number;
  email: string;
  created_at: Date;
  updated_at: Date;
}

export interface VerificationCode {
  id: number;
  user_id: number;
  code: string;
  expires_at: Date;
  used: boolean;
  created_at: Date;
}

export interface LoginRequest {
  email: string;
}

export interface VerifyCodeRequest {
  email: string;
  code: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: User;
}

export interface JwtPayload {
  userId: number;
  email: string;
  iat: number;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  user?: User;
}
