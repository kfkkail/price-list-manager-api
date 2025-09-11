import { UserModel } from './User';
import { CreateUserRequest } from '../types/User';
import pool from '../database/config';

// Mock the database config
jest.mock('../database/config', () => ({
  query: jest.fn(),
}));

// Mock bcrypt
jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

import bcrypt from 'bcryptjs';

describe('UserModel', () => {
  let userModel: UserModel;
  let mockQuery: jest.Mock;
  let mockHash: jest.Mock;
  let mockCompare: jest.Mock;

  beforeEach(() => {
    userModel = new UserModel();
    mockQuery = pool.query as jest.Mock;
    mockHash = bcrypt.hash as jest.Mock;
    mockCompare = bcrypt.compare as jest.Mock;

    jest.clearAllMocks();
  });

  describe('create', () => {
    const userData: CreateUserRequest = {
      email: 'test@example.com',
      password: 'password123',
      name: 'Test User',
    };

    const mockUserResponse = {
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      verified: false,
      created_at: new Date(),
      updated_at: new Date(),
    };

    beforeEach(() => {
      mockHash.mockResolvedValue('hashed_password');
      mockQuery.mockResolvedValue({ rows: [mockUserResponse] });
    });

    it('should create a new user successfully', async () => {
      const result = await userModel.create(userData);

      expect(mockHash).toHaveBeenCalledWith('password123', 12);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO users'),
        expect.arrayContaining([
          'test@example.com',
          'hashed_password',
          'Test User',
          false,
          expect.any(String), // verification_code
          expect.any(Date), // verification_code_expires
        ])
      );
      expect(result).toEqual(mockUserResponse);
    });

    it('should create user without name', async () => {
      const userDataWithoutName = { ...userData };
      delete userDataWithoutName.name;

      await userModel.create(userDataWithoutName);

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO users'),
        expect.arrayContaining([
          'test@example.com',
          'hashed_password',
          undefined,
          false,
          expect.any(String),
          expect.any(Date),
        ])
      );
    });

    it('should throw error for duplicate email', async () => {
      const duplicateError = new Error('Duplicate key error');
      (duplicateError as any).code = '23505';
      mockQuery.mockRejectedValue(duplicateError);

      await expect(userModel.create(userData)).rejects.toThrow(
        'User with this email already exists'
      );
    });

    it('should throw other database errors', async () => {
      const dbError = new Error('Database connection failed');
      mockQuery.mockRejectedValue(dbError);

      await expect(userModel.create(userData)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should generate 6-digit verification code', async () => {
      await userModel.create(userData);

      const callArgs = mockQuery.mock.calls[0][1];
      const verificationCode = callArgs[4]; // verification_code is 5th parameter (index 4)
      
      expect(verificationCode).toMatch(/^\d{6}$/);
    });

    it('should set verification code expiry to 10 minutes from now', async () => {
      const beforeCall = Date.now();
      await userModel.create(userData);
      const afterCall = Date.now();

      const callArgs = mockQuery.mock.calls[0][1];
      const expiryTime = callArgs[5].getTime(); // verification_code_expires is 6th parameter (index 5)
      
      expect(expiryTime).toBeGreaterThanOrEqual(beforeCall + 9 * 60 * 1000); // At least 9 minutes
      expect(expiryTime).toBeLessThanOrEqual(afterCall + 10 * 60 * 1000); // At most 10 minutes
    });
  });

  describe('findByEmail', () => {
    const mockUser = {
      id: 1,
      email: 'test@example.com',
      password_hash: 'hashed_password',
      name: 'Test User',
      verified: true,
      verification_code: null,
      verification_code_expires: null,
      created_at: new Date(),
      updated_at: new Date(),
    };

    it('should find user by email', async () => {
      mockQuery.mockResolvedValue({ rows: [mockUser] });

      const result = await userModel.findByEmail('test@example.com');

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT id, email, password_hash'),
        ['test@example.com']
      );
      expect(result).toEqual(mockUser);
    });

    it('should return null if user not found', async () => {
      mockQuery.mockResolvedValue({ rows: [] });

      const result = await userModel.findByEmail('nonexistent@example.com');

      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    const mockUserResponse = {
      id: 1,
      email: 'test@example.com',
      name: 'Test User',
      verified: true,
      created_at: new Date(),
      updated_at: new Date(),
    };

    it('should find user by ID', async () => {
      mockQuery.mockResolvedValue({ rows: [mockUserResponse] });

      const result = await userModel.findById(1);

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT id, email, name, verified'),
        [1]
      );
      expect(result).toEqual(mockUserResponse);
    });

    it('should return null if user not found', async () => {
      mockQuery.mockResolvedValue({ rows: [] });

      const result = await userModel.findById(999);

      expect(result).toBeNull();
    });
  });

  describe('verifyPassword', () => {
    it('should verify correct password', async () => {
      mockCompare.mockResolvedValue(true);

      const result = await userModel.verifyPassword('password123', 'hashed_password');

      expect(mockCompare).toHaveBeenCalledWith('password123', 'hashed_password');
      expect(result).toBe(true);
    });

    it('should reject incorrect password', async () => {
      mockCompare.mockResolvedValue(false);

      const result = await userModel.verifyPassword('wrongpassword', 'hashed_password');

      expect(result).toBe(false);
    });
  });

  describe('verifyEmail', () => {
    it('should verify email with correct code', async () => {
      mockQuery.mockResolvedValue({ rows: [{ id: 1 }] });

      const result = await userModel.verifyEmail('test@example.com', '123456');

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        ['test@example.com', '123456']
      );
      expect(result).toBe(true);
    });

    it('should reject verification with incorrect code', async () => {
      mockQuery.mockResolvedValue({ rows: [] });

      const result = await userModel.verifyEmail('test@example.com', '000000');

      expect(result).toBe(false);
    });
  });

  describe('updateVerificationCode', () => {
    it('should update verification code for existing user', async () => {
      mockQuery.mockResolvedValue({ rows: [{ id: 1 }] });

      const result = await userModel.updateVerificationCode('test@example.com');

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE users'),
        [
          expect.stringMatching(/^\d{6}$/), // 6-digit code
          expect.any(Date), // expiry date
          'test@example.com'
        ]
      );
      expect(result).toMatch(/^\d{6}$/);
    });

    it('should throw error for non-existent user', async () => {
      mockQuery.mockResolvedValue({ rows: [] });

      await expect(
        userModel.updateVerificationCode('nonexistent@example.com')
      ).rejects.toThrow('User not found');
    });
  });

  describe('getVerificationCode', () => {
    it('should return verification code for user with valid code', async () => {
      mockQuery.mockResolvedValue({ rows: [{ verification_code: '123456' }] });

      const result = await userModel.getVerificationCode('test@example.com');

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT verification_code'),
        ['test@example.com']
      );
      expect(result).toBe('123456');
    });

    it('should return null if no valid code found', async () => {
      mockQuery.mockResolvedValue({ rows: [] });

      const result = await userModel.getVerificationCode('test@example.com');

      expect(result).toBeNull();
    });
  });

  describe('delete', () => {
    it('should delete user successfully', async () => {
      mockQuery.mockResolvedValue({ rowCount: 1 });

      const result = await userModel.delete('test@example.com');

      expect(mockQuery).toHaveBeenCalledWith(
        'DELETE FROM users WHERE email = $1',
        ['test@example.com']
      );
      expect(result).toBe(true);
    });

    it('should return false if user not found', async () => {
      mockQuery.mockResolvedValue({ rowCount: 0 });

      const result = await userModel.delete('nonexistent@example.com');

      expect(result).toBe(false);
    });

    it('should handle null rowCount', async () => {
      mockQuery.mockResolvedValue({ rowCount: null });

      const result = await userModel.delete('test@example.com');

      expect(result).toBe(false);
    });
  });
});