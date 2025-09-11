export interface User {
  id: number;
  email: string;
  password_hash: string;
  name?: string;
  verified: boolean;
  verification_code?: string;
  verification_code_expires?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  name?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface VerifyEmailRequest {
  email: string;
  code: string;
}

export interface AuthResponse {
  user: Omit<User, 'password_hash' | 'verification_code'>;
  token: string;
}

export interface UserResponse {
  id: number;
  email: string;
  name?: string;
  verified: boolean;
  created_at: Date;
  updated_at: Date;
}