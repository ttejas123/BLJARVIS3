import { Request, Response } from 'express';
import { NaturalQueryService } from '../services/natural_query.service';

export class QueryController {
  /**
   * Translates natural language to SQL and executes it.
   */
  async executeNaturalQuery(req: Request, res: Response) {
    const { query } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Missing query in request body' });
    }

    try {
      const response = await NaturalQueryService.executeNaturalQuery(query);
      return res.status(200).json(response);
    } catch (error: any) {
      console.error(`[QueryController] Error: ${error.message}`);
      return res.status(500).json({ error: 'Internal Server Error', message: error.message });
    }
  }

  /**
   * Translates natural language to SQL and executes it with self-correction and streaming.
   */
  async executeStreaming(req: Request, res: Response) {
    const { query } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Missing query in request body' });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let isAborted = false;
    // req.on('close', () => {
    //   isAborted = true;
    //   console.log('[QueryController] Request aborted by client');
    // });

    try {
      const generator = NaturalQueryService.executeStreaming(query);
      
      for await (const chunk of generator) {
        if (isAborted) break;
        res.write(`${JSON.stringify(chunk)}\n`);
      }
    } catch (error: any) {
      console.error(`[QueryController] Streaming Error: ${error.message}`);
      res.write(`${JSON.stringify({ type: 'error', message: error.message })}\n`);
    } finally {
      res.end();
    }
  }

  /**
   * Only translates natural language to SQL (no execution).
   */
  async translateToSql(req: Request, res: Response) {
    const { query } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Missing query in request body' });
    }

    try {
      const sql = await NaturalQueryService.translateToSql(query);
      return res.status(200).json({ query, sql });
    } catch (error: any) {
      console.error(`[QueryController] Translation Error: ${error.message}`);
      return res.status(500).json({ error: 'Internal Server Error', message: error.message });
    }
  }
}
