import { Router } from 'express';
import { DbController } from '../controllers/db.controller';

const router = Router();

/**
 * All routes here start with /api/db/:dbType
 * where :dbType can be 'main' or 'ai'
 */
router.get('/:dbType/tables', DbController.listTables.bind(DbController));
router.get('/:dbType/schema/:tableName', DbController.getSchema.bind(DbController));
router.get('/:dbType/snapshot/:tableName', DbController.getSnapshot.bind(DbController));

export default router;
