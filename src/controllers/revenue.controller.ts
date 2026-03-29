import { Request, Response } from 'express';
import { RevenueService } from '../services/revenue.service';

export class RevenueController {
  /**
   * Process a single day for an account
   * POST /api/revenue/sync-day
   * Body: { account_id, date }
   */
  static async syncDay(req: Request, res: Response) {
    const { account_id, date } = req.body;
    if (!account_id || !date) {
      return res.status(400).json({ status: 'error', message: 'account_id and date are required' });
    }

    try {
      const result = await RevenueService.processSingleDay(Number(account_id), date as string);
      return res.json({ status: 'success', data: result });
    } catch (error) {
      console.error('[RevenueController] syncDay error:', (error as Error).message);
      return res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  }

  /**
   * Process a date range for an account
   * POST /api/revenue/sync-range
   * Body: { account_id, start_date, end_date }
   */
  static async syncRange(req: Request, res: Response) {
    const { account_id, start_date, end_date } = req.body;
    if (!account_id || !start_date || !end_date) {
      return res.status(400).json({ status: 'error', message: 'account_id, start_date, and end_date are required' });
    }

    try {
      const result = await RevenueService.processDateRange(
        Number(account_id), 
        start_date as string, 
        end_date as string
      );
      return res.json({ status: 'success', data: result });
    } catch (error) {
      console.error('[RevenueController] syncRange error:', (error as Error).message);
      return res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  }
}
