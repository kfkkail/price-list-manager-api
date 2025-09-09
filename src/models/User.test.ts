import { UserModel } from './User';
import pool from '../database/config';

// Mock the database pool
jest.mock('../database/config', () => ({
  query: jest.fn(),
}));

const mockPool = pool as jest.Mocked<typeof pool>;

describe('UserModel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findByEmail', () => {
    it('should return user when found', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockPool.query.mockResolvedValueOnce({ rows: [mockUser] } as never);

      const result = await UserModel.findByEmail('test@example.com');

      expect(result).toEqual(mockUser);
      expect(mockPool.query).toHaveBeenCalledWith(
        'SELECT * FROM users WHERE email = $1',
        ['test@example.com']
      );
    });

    it('should return null when user not found', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] } as never);

      const result = await UserModel.findByEmail('nonexistent@example.com');

      expect(result).toBeNull();
    });
  });

  describe('findById', () => {
    it('should return user when found', async () => {
      const mockUser = {
        id: 1,
        email: 'test@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockPool.query.mockResolvedValueOnce({ rows: [mockUser] } as never);

      const result = await UserModel.findById(1);

      expect(result).toEqual(mockUser);
      expect(mockPool.query).toHaveBeenCalledWith(
        'SELECT * FROM users WHERE id = $1',
        [1]
      );
    });

    it('should return null when user not found', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] } as never);

      const result = await UserModel.findById(999);

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create and return new user', async () => {
      const mockUser = {
        id: 1,
        email: 'new@example.com',
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockPool.query.mockResolvedValueOnce({ rows: [mockUser] } as never);

      const result = await UserModel.create('new@example.com');

      expect(result).toEqual(mockUser);
      expect(mockPool.query).toHaveBeenCalledWith(
        'INSERT INTO users (email) VALUES ($1) RETURNING *',
        ['new@example.com']
      );
    });
  });

  describe('createVerificationCode', () => {
    it('should create verification code', async () => {
      const mockCode = {
        id: 1,
        user_id: 1,
        code: '123456',
        expires_at: new Date(),
        used: false,
        created_at: new Date(),
      };

      mockPool.query.mockResolvedValueOnce({ rows: [mockCode] } as never);

      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
      const result = await UserModel.createVerificationCode(1, '123456', expiresAt);

      expect(result).toEqual(mockCode);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO verification_codes'),
        [1, '123456', expiresAt]
      );
    });
  });

  describe('findValidVerificationCode', () => {
    it('should return valid verification code', async () => {
      const mockCode = {
        id: 1,
        user_id: 1,
        code: '123456',
        expires_at: new Date(Date.now() + 5 * 60 * 1000),
        used: false,
        created_at: new Date(),
      };

      mockPool.query.mockResolvedValueOnce({ rows: [mockCode] } as never);

      const result = await UserModel.findValidVerificationCode(1, '123456');

      expect(result).toEqual(mockCode);
      expect(mockPool.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT * FROM verification_codes'),
        [1, '123456']
      );
    });

    it('should return null when no valid code found', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] } as never);

      const result = await UserModel.findValidVerificationCode(1, '999999');

      expect(result).toBeNull();
    });
  });

  describe('markVerificationCodeAsUsed', () => {
    it('should mark verification code as used', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] } as never);

      await UserModel.markVerificationCodeAsUsed(1);

      expect(mockPool.query).toHaveBeenCalledWith(
        'UPDATE verification_codes SET used = TRUE WHERE id = $1',
        [1]
      );
    });
  });

  describe('cleanupExpiredVerificationCodes', () => {
    it('should delete expired verification codes', async () => {
      mockPool.query.mockResolvedValueOnce({ rows: [] } as never);

      await UserModel.cleanupExpiredVerificationCodes();

      expect(mockPool.query).toHaveBeenCalledWith(
        'DELETE FROM verification_codes WHERE expires_at < NOW()'
      );
    });
  });
});
