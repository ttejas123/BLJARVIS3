import { Router } from 'express';
import { AccountController } from '../controllers/account.controller';

const router = Router();

// Manual synchronization trigger
router.post('/sync', AccountController.triggerSync);

export default router;
