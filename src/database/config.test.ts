// Mock the pg module before importing
const mockPool = {
  on: jest.fn(),
  query: jest.fn(),
  end: jest.fn(),
};

jest.mock('pg', () => ({
  Pool: jest.fn().mockImplementation(() => mockPool),
}));

// Mock dotenv
jest.mock('dotenv', () => ({
  config: jest.fn(),
}));

describe('Database Config', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should create a pool with correct configuration', () => {
    const { Pool } = require('pg');
    
    // Import the config after mocking
    require('./config');
    
    expect(Pool).toHaveBeenCalledWith({
      host: 'localhost',
      port: 5432,
      database: 'price_list_db',
      user: 'postgres',
      password: 'your_password',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  });

  it('should export a pool instance', () => {
    const pool = require('./config').default;
    expect(pool).toBeDefined();
    expect(pool).toBe(mockPool);
  });
});
