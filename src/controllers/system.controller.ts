import { Request, Response } from 'express';
import { AiRepository } from '../repositories/ai.repository';
import { MainRepository } from '../repositories/main.repository';

export class SystemController {
  /**
   * Health check and DB connection verification.
   */
  static async checkHealth(req: Request, res: Response) {
    try {
      const aiTime = await AiRepository.checkHealth();
      const mainTime = await MainRepository.checkHealth();

      return res.json({
        status: 'success',
        message: 'System is healthy',
        databases: {
          ai: { status: 'connected', time: aiTime },
          main: { status: 'connected', time: mainTime },
        },
      });
    } catch (error) {
      console.error('[SystemController] Health check error:', (error as Error).message);
      return res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  }
}
