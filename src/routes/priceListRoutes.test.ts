import request from 'supertest';
import express from 'express';
import priceListRoutes from './priceListRoutes';

// Mock the controller
jest.mock('../controllers/priceListController', () => ({
  priceListController: {
    getAllPriceLists: jest.fn((_req, res) => res.json({ success: true, data: [] })),
    getPriceListById: jest.fn((_req, res) => res.json({ success: true, data: { id: 1, name: 'Test' } })),
    createPriceList: jest.fn((_req, res) => res.status(201).json({ success: true, message: 'Created' })),
    updatePriceList: jest.fn((_req, res) => res.json({ success: true, message: 'Updated' })),
    deletePriceList: jest.fn((_req, res) => res.json({ success: true, message: 'Deleted' })),
  }
}));

// Mock the authentication middleware
jest.mock('../middleware/auth', () => ({
  authenticateToken: jest.fn((req, _res, next) => {
    req.user = { id: 1, email: 'test@example.com', created_at: new Date(), updated_at: new Date() };
    next();
  }),
}));

describe('Price List Routes', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api/price-lists', priceListRoutes);
  });

  it('should handle GET /api/price-lists', async () => {
    const response = await request(app)
      .get('/api/price-lists')
      .expect(200);

    expect(response.body.success).toBe(true);
  });

  it('should handle GET /api/price-lists/:id', async () => {
    const response = await request(app)
      .get('/api/price-lists/1')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.id).toBe(1);
  });

  it('should handle POST /api/price-lists', async () => {
    const response = await request(app)
      .post('/api/price-lists')
      .send({ name: 'Test List' })
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Created');
  });

  it('should handle PUT /api/price-lists/:id', async () => {
    const response = await request(app)
      .put('/api/price-lists/1')
      .send({ name: 'Updated List' })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Updated');
  });

  it('should handle DELETE /api/price-lists/:id', async () => {
    const response = await request(app)
      .delete('/api/price-lists/1')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Deleted');
  });
});
