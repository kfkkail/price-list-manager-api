import { PriceList } from './PriceList';

// Mock the database pool
jest.mock('../database/config', () => ({
  __esModule: true,
  default: {
    query: jest.fn(),
    end: jest.fn(),
  },
}));

describe('PriceList Model', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return all price lists', async () => {
      const mockPriceLists = [
        { id: 1, name: 'Test List 1', created_at: new Date(), updated_at: new Date() },
        { id: 2, name: 'Test List 2', created_at: new Date(), updated_at: new Date() }
      ];

      const mockPool = require('../database/config').default;
      mockPool.query.mockResolvedValue({ rows: mockPriceLists });

      const result = await PriceList.findAll();

      expect(result).toEqual(mockPriceLists);
      expect(mockPool.query).toHaveBeenCalledWith(
        'SELECT * FROM price_lists ORDER BY created_at DESC'
      );
    });
  });

  describe('findById', () => {
    it('should return a price list by id', async () => {
      const mockPriceList = { id: 1, name: 'Test List', created_at: new Date(), updated_at: new Date() };

      const mockPool = require('../database/config').default;
      mockPool.query.mockResolvedValue({ rows: [mockPriceList] });

      const result = await PriceList.findById(1);

      expect(result).toEqual(mockPriceList);
      expect(mockPool.query).toHaveBeenCalledWith(
        'SELECT * FROM price_lists WHERE id = $1',
        [1]
      );
    });

    it('should return null when price list not found', async () => {
      const mockPool = require('../database/config').default;
      mockPool.query.mockResolvedValue({ rows: [] });

      const result = await PriceList.findById(999);

      expect(result).toBeNull();
    });
  });
});
