import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import { User, CreateUserRequest, UserResponse } from '../types/User';
import pool from '../database/config';

export class UserModel {
  private pool: Pool;

  constructor() {
    this.pool = pool;
  }

  /**
   * Create a new user
   */
  async create(userData: CreateUserRequest): Promise<UserResponse> {
    const { email, password, name } = userData;
    
    // Hash the password
    const saltRounds = 12;
    const password_hash = await bcrypt.hash(password, saltRounds);

    // Generate verification code
    const verification_code = this.generateVerificationCode();
    const verification_code_expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const query = `
      INSERT INTO users (email, password_hash, name, verified, verification_code, verification_code_expires)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, email, name, verified, created_at, updated_at
    `;

    const values = [email, password_hash, name, false, verification_code, verification_code_expires];

    try {
      const result = await this.pool.query(query, values);
      return result.rows[0];
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === '23505') {
        throw new Error('User with this email already exists');
      }
      throw error;
    }
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    const query = `
      SELECT id, email, password_hash, name, verified, verification_code, verification_code_expires, created_at, updated_at
      FROM users
      WHERE email = $1
    `;

    const result = await this.pool.query(query, [email]);
    return result.rows[0] || null;
  }

  /**
   * Find user by ID
   */
  async findById(id: number): Promise<UserResponse | null> {
    const query = `
      SELECT id, email, name, verified, created_at, updated_at
      FROM users
      WHERE id = $1
    `;

    const result = await this.pool.query(query, [id]);
    return result.rows[0] || null;
  }

  /**
   * Verify user's password
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Update user's verification status
   */
  async verifyEmail(email: string, code: string): Promise<boolean> {
    const query = `
      UPDATE users
      SET verified = true, verification_code = NULL, verification_code_expires = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE email = $1 AND verification_code = $2 AND verification_code_expires > CURRENT_TIMESTAMP
      RETURNING id
    `;

    const result = await this.pool.query(query, [email, code]);
    return result.rows.length > 0;
  }

  /**
   * Update verification code for existing user
   */
  async updateVerificationCode(email: string): Promise<string> {
    const verification_code = this.generateVerificationCode();
    const verification_code_expires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const query = `
      UPDATE users
      SET verification_code = $1, verification_code_expires = $2, updated_at = CURRENT_TIMESTAMP
      WHERE email = $3
      RETURNING id
    `;

    const result = await this.pool.query(query, [verification_code, verification_code_expires, email]);
    
    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    return verification_code;
  }

  /**
   * Generate 6-digit verification code
   */
  private generateVerificationCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Get user's verification code (for testing purposes)
   */
  async getVerificationCode(email: string): Promise<string | null> {
    const query = `
      SELECT verification_code
      FROM users
      WHERE email = $1 AND verification_code_expires > CURRENT_TIMESTAMP
    `;

    const result = await this.pool.query(query, [email]);
    return result.rows[0]?.verification_code || null;
  }

  /**
   * Delete user (for testing cleanup)
   */
  async delete(email: string): Promise<boolean> {
    const query = 'DELETE FROM users WHERE email = $1';
    const result = await this.pool.query(query, [email]);
    return result.rowCount !== null && result.rowCount > 0;
  }
}

export const userModel = new UserModel();