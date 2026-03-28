import { Router } from 'express';
import { AiController } from '../controllers/ai.controller';

const router = Router();

/**
 * All routes here start with /api/ai
 */
router.post('/embedding', AiController.createEmbedding);
router.post('/general', AiController.generateGeneral);

export default router;
