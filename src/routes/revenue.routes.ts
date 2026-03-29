import { Router } from 'express';
import { RevenueController } from '../controllers/revenue.controller';

const router = Router();

/**
 * All routes here start with /api/revenue
 */
router.post('/sync-day', RevenueController.syncDay);
router.post('/sync-range', RevenueController.syncRange);

export default router;
