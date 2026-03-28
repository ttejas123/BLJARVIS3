import { Router } from 'express';
import { SystemController } from '../controllers/system.controller';

const router = Router();

/**
 * All routes here start with /api/system
 */
router.get('/health', SystemController.checkHealth);

export default router;
