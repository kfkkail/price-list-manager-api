import { Request, Response } from 'express';
import { PriceList } from '../models/PriceList';
import { CreatePriceListRequest, UpdatePriceListRequest, ApiResponse } from '../types/PriceList';

export const priceListController = {
  // Get all price lists
  async getAllPriceLists(_req: Request, res: Response<ApiResponse<any>>): Promise<void> {
    try {
      const priceLists = await PriceList.findAll();
      res.json({
        success: true,
        data: priceLists,
        count: priceLists.length
      });
    } catch (error) {
      console.error('Error fetching price lists:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Get a single price list by ID
  async getPriceListById(req: Request, res: Response<ApiResponse<any>>): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID parameter is required'
        });
        return;
      }
      const priceList = await PriceList.findById(parseInt(id));
      
      if (!priceList) {
        res.status(404).json({
          success: false,
          message: 'Price list not found'
        });
        return;
      }
      
      res.json({
        success: true,
        data: priceList
      });
    } catch (error) {
      console.error('Error fetching price list:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Create a new price list
  async createPriceList(req: Request<{}, {}, CreatePriceListRequest>, res: Response<ApiResponse<any>>): Promise<void> {
    try {
      const { name } = req.body;
      
      if (!name || typeof name !== 'string' || name.trim().length === 0) {
        res.status(400).json({
          success: false,
          message: 'Name is required and must be a non-empty string'
        });
        return;
      }
      
      const priceList = await PriceList.create(name.trim());
      
      res.status(201).json({
        success: true,
        message: 'Price list created successfully',
        data: priceList
      });
    } catch (error) {
      console.error('Error creating price list:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Update a price list
  async updatePriceList(req: Request<{ id: string }, {}, UpdatePriceListRequest>, res: Response<ApiResponse<any>>): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID parameter is required'
        });
        return;
      }
      const { name } = req.body;
      
      if (!name || typeof name !== 'string' || name.trim().length === 0) {
        res.status(400).json({
          success: false,
          message: 'Name is required and must be a non-empty string'
        });
        return;
      }
      
      const priceList = await PriceList.update(parseInt(id), name.trim());
      
      if (!priceList) {
        res.status(404).json({
          success: false,
          message: 'Price list not found'
        });
        return;
      }
      
      res.json({
        success: true,
        message: 'Price list updated successfully',
        data: priceList
      });
    } catch (error) {
      console.error('Error updating price list:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Delete a price list
  async deletePriceList(req: Request<{ id: string }>, res: Response<ApiResponse<any>>): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({
          success: false,
          message: 'ID parameter is required'
        });
        return;
      }
      const priceList = await PriceList.delete(parseInt(id));
      
      if (!priceList) {
        res.status(404).json({
          success: false,
          message: 'Price list not found'
        });
        return;
      }
      
      res.json({
        success: true,
        message: 'Price list deleted successfully',
        data: priceList
      });
    } catch (error) {
      console.error('Error deleting price list:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
};
