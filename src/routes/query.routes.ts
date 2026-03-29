import { Router } from 'express';
import { QueryController } from '../controllers/query.controller';

const router = Router();
const controller = new QueryController();

/**
 * @route POST /api/query/execute-stream
 * @description Translate natural language to SQL and execute it with self-correction.
 */
router.post('/execute-stream', (req, res) => controller.executeStreaming(req, res));

/**
 * @route POST /api/query/execute
 * @description Translate natural language to SQL and execute it.
 */
router.post('/execute', (req, res) => controller.executeNaturalQuery(req, res));

/**
 * @route POST /api/query/translate
 * @description Only translate natural language to SQL.
 */
router.post('/translate', (req, res) => controller.translateToSql(req, res));

export default router;
