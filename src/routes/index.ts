import { Router } from 'express';
import aiRoutes from './ai.routes';
import systemRoutes from './system.routes';
import dbRoutes from './db.routes';
import revenueRoutes from './revenue.routes';

const router = Router();

// Aggregate all route segments
router.use('/ai', aiRoutes);
router.use('/system', systemRoutes);
router.use('/db', dbRoutes);
router.use('/revenue', revenueRoutes);

export default router;
