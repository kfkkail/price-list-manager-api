import pool from './config';

const createTableQuery = `
  CREATE TABLE IF NOT EXISTS price_lists (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  );
`;

const createUpdatedAtTrigger = `
  CREATE OR REPLACE FUNCTION update_updated_at_column()
  RETURNS TRIGGER AS $$
  BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
  END;
  $$ language 'plpgsql';

  DROP TRIGGER IF EXISTS update_price_lists_updated_at ON price_lists;
  
  CREATE TRIGGER update_price_lists_updated_at
    BEFORE UPDATE ON price_lists
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
`;

async function migrate(): Promise<void> {
  try {
    console.log('🚀 Starting database migration...');
    
    // Create the price_lists table
    await pool.query(createTableQuery);
    console.log('✅ Created price_lists table');
    
    // Create the updated_at trigger
    await pool.query(createUpdatedAtTrigger);
    console.log('✅ Created updated_at trigger');
    
    console.log('🎉 Database migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

migrate();
