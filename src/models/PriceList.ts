import pool from '../database/config';
import { PriceList as PriceListType } from '../types/PriceList';

export class PriceList {
  static async findAll(): Promise<PriceListType[]> {
    const query = 'SELECT * FROM price_lists ORDER BY created_at DESC';
    const result = await pool.query(query);
    return result.rows;
  }

  static async findById(id: number): Promise<PriceListType | null> {
    const query = 'SELECT * FROM price_lists WHERE id = $1';
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }

  static async create(name: string): Promise<PriceListType> {
    const query = 'INSERT INTO price_lists (name) VALUES ($1) RETURNING *';
    const result = await pool.query(query, [name]);
    return result.rows[0];
  }

  static async update(id: number, name: string): Promise<PriceListType | null> {
    const query = 'UPDATE price_lists SET name = $1 WHERE id = $2 RETURNING *';
    const result = await pool.query(query, [name, id]);
    return result.rows[0] || null;
  }

  static async delete(id: number): Promise<PriceListType | null> {
    const query = 'DELETE FROM price_lists WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    return result.rows[0] || null;
  }
}
