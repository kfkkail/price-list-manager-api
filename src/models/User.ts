import pool from '../database/config';
import { User, VerificationCode } from '../types/User';

export class UserModel {
  // User CRUD operations
  static async findByEmail(email: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE email = $1';
    const result = await pool.query(query, [email]);
    return result.rows[0] || null;
  }

  static async findById(id: number): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async create(email: string): Promise<User> {
    const query = 'INSERT INTO users (email) VALUES ($1) RETURNING *';
    const result = await pool.query(query, [email]);
    return result.rows[0];
  }

  static async findAll(): Promise<User[]> {
    const query = 'SELECT * FROM users ORDER BY created_at DESC';
    const result = await pool.query(query);
    return result.rows;
  }

  static async update(id: number, email: string): Promise<User | null> {
    const query = 'UPDATE users SET email = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [email, id]);
    return result.rows[0] || null;
  }

  static async delete(id: number): Promise<User | null> {
    const query = 'DELETE FROM users WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  // Verification Code operations
  static async createVerificationCode(userId: number, code: string, expiresAt: Date): Promise<VerificationCode> {
    const query = `
      INSERT INTO verification_codes (user_id, code, expires_at) 
      VALUES ($1, $2, $3) 
      RETURNING *
    `;
    const result = await pool.query(query, [userId, code, expiresAt]);
    return result.rows[0];
  }

  static async findValidVerificationCode(userId: number, code: string): Promise<VerificationCode | null> {
    const query = `
      SELECT * FROM verification_codes 
      WHERE user_id = $1 AND code = $2 AND expires_at > NOW() AND used = FALSE
      ORDER BY created_at DESC
      LIMIT 1
    `;
    const result = await pool.query(query, [userId, code]);
    return result.rows[0] || null;
  }

  static async markVerificationCodeAsUsed(id: number): Promise<void> {
    const query = 'UPDATE verification_codes SET used = TRUE WHERE id = $1';
    await pool.query(query, [id]);
  }

  static async cleanupExpiredVerificationCodes(): Promise<void> {
    const query = 'DELETE FROM verification_codes WHERE expires_at < NOW()';
    await pool.query(query);
  }

  static async getVerificationCodesByUserId(userId: number): Promise<VerificationCode[]> {
    const query = `
      SELECT * FROM verification_codes 
      WHERE user_id = $1 
      ORDER BY created_at DESC
    `;
    const result = await pool.query(query, [userId]);
    return result.rows;
  }
}
