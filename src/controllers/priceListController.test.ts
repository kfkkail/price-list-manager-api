import { Request, Response } from 'express';
import { priceListController } from './priceListController';
import { PriceList } from '../models/PriceList';

// Mock the PriceList model
jest.mock('../models/PriceList');

const mockPriceList = PriceList as jest.Mocked<typeof PriceList>;

describe('PriceList Controller', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;

  beforeEach(() => {
    mockJson = jest.fn();
    mockStatus = jest.fn().mockReturnValue({ json: mockJson });
    mockRes = {
      json: mockJson,
      status: mockStatus,
    };
    mockReq = {};
    jest.clearAllMocks();
  });

  describe('getAllPriceLists', () => {
    it('should return all price lists successfully', async () => {
      const mockPriceLists = [
        { id: 1, name: 'Test List 1', created_at: new Date(), updated_at: new Date() },
        { id: 2, name: 'Test List 2', created_at: new Date(), updated_at: new Date() }
      ];

      mockPriceList.findAll.mockResolvedValue(mockPriceLists);

      await priceListController.getAllPriceLists(mockReq as Request, mockRes as Response);

      expect(mockPriceList.findAll).toHaveBeenCalled();
      expect(mockJson).toHaveBeenCalledWith({
        success: true,
        data: mockPriceLists,
        count: 2
      });
    });

    it('should handle errors gracefully', async () => {
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
      const error = new Error('Database error');
      mockPriceList.findAll.mockRejectedValue(error);

      await priceListController.getAllPriceLists(mockReq as Request, mockRes as Response);

      expect(mockStatus).toHaveBeenCalledWith(500);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'Internal server error',
        error: 'Database error'
      });
    expect(consoleErrorSpy).toHaveBeenCalledWith('Error fetching price lists:', error);
    });
  });

  describe('getPriceListById', () => {
    it('should return a price list when found', async () => {
      const mockPriceList = { id: 1, name: 'Test List', created_at: new Date(), updated_at: new Date() };
      mockReq.params = { id: '1' };

      (PriceList.findById as jest.Mock).mockResolvedValue(mockPriceList);

      await priceListController.getPriceListById(mockReq as Request, mockRes as Response);

      expect(PriceList.findById).toHaveBeenCalledWith(1);
      expect(mockJson).toHaveBeenCalledWith({
        success: true,
        data: mockPriceList
      });
    });

    it('should return 404 when price list not found', async () => {
      mockReq.params = { id: '999' };

      (PriceList.findById as jest.Mock).mockResolvedValue(null);

      await priceListController.getPriceListById(mockReq as Request, mockRes as Response);

      expect(mockStatus).toHaveBeenCalledWith(404);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'Price list not found'
      });
    });

    it('should return 400 when id is missing', async () => {
      mockReq.params = {};

      await priceListController.getPriceListById(mockReq as Request, mockRes as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'ID parameter is required'
      });
    });
  });

  describe('createPriceList', () => {
    it('should create a price list successfully', async () => {
      const mockPriceList = { id: 1, name: 'New List', created_at: new Date(), updated_at: new Date() };
      mockReq.body = { name: 'New List' };

      (PriceList.create as jest.Mock).mockResolvedValue(mockPriceList);

      await priceListController.createPriceList(mockReq as Request, mockRes as Response);

      expect(PriceList.create).toHaveBeenCalledWith('New List');
      expect(mockStatus).toHaveBeenCalledWith(201);
      expect(mockJson).toHaveBeenCalledWith({
        success: true,
        message: 'Price list created successfully',
        data: mockPriceList
      });
    });

    it('should return 400 when name is empty', async () => {
      mockReq.body = { name: '' };

      await priceListController.createPriceList(mockReq as Request, mockRes as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'Name is required and must be a non-empty string'
      });
    });

    it('should return 400 when name is missing', async () => {
      mockReq.body = {};

      await priceListController.createPriceList(mockReq as Request, mockRes as Response);

      expect(mockStatus).toHaveBeenCalledWith(400);
      expect(mockJson).toHaveBeenCalledWith({
        success: false,
        message: 'Name is required and must be a non-empty string'
      });
    });
  });
});
