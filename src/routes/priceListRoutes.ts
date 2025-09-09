import { Router } from 'express';
import { priceListController } from '../controllers/priceListController';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// All price list routes require authentication
router.use(authenticateToken);

// GET /api/price-lists - Get all price lists
router.get('/', priceListController.getAllPriceLists);

// GET /api/price-lists/:id - Get a single price list
router.get('/:id', priceListController.getPriceListById);

// POST /api/price-lists - Create a new price list
router.post('/', priceListController.createPriceList);

// PUT /api/price-lists/:id - Update a price list
router.put('/:id', priceListController.updatePriceList);

// DELETE /api/price-lists/:id - Delete a price list
router.delete('/:id', priceListController.deletePriceList);

export default router;
