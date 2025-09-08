import pool from './config';

const seedData = [
  { name: 'Standard Pricing' },
  { name: 'Premium Pricing' },
  { name: 'Wholesale Pricing' },
  { name: 'Seasonal Pricing' }
];

const insertQuery = `
  INSERT INTO price_lists (name) 
  VALUES ($1)
`;

async function seed(): Promise<void> {
  try {
    console.log('🌱 Starting database seeding...');
    
    for (const item of seedData) {
      await pool.query(insertQuery, [item.name]);
      console.log(`✅ Seeded: ${item.name}`);
    }
    
    console.log('🎉 Database seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

seed();
