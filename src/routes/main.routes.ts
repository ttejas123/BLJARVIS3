import { Router } from 'express';
import { MainController } from '../controllers/main.controller';

const router = Router();

/**
 * All routes here start with /api/main
 */
router.get('/tables', MainController.listTables);
router.get('/schema/:tableName', MainController.getSchema);
router.get('/snapshot/:tableName', MainController.getSnapshot);

export default router;
