import { Router } from 'express';
import aiRoutes from './ai.routes';
import systemRoutes from './system.routes';

const router = Router();

// Aggregate all route segments
router.use('/ai', aiRoutes);
router.use('/system', systemRoutes);

export default router;
