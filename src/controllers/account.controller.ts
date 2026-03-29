import { Request, Response } from 'express';
import { AccountSyncService } from '../services/account_sync.service';
import { AccountRepository } from '../repositories/account.repository';

export class AccountController {
  /**
   * Manually trigger account synchronization.
   */
  static async triggerSync(req: Request, res: Response): Promise<void> {
    try {
      const result = await AccountSyncService.syncAccounts();
      
      res.status(200).json({
        status: 'success',
        message: 'Account synchronization completed.',
        data: result
      });
    } catch (error) {
      console.error('[AccountController] Account sync failed:', error);
      res.status(500).json({
        status: 'error',
        message: (error as Error).message
      });
    }
  }

  /**
   * List all accounts from the AI database.
   */
  static async listAccounts(req: Request, res: Response): Promise<void> {
    try {
      const accounts = await AccountRepository.listAccountsFromAi();
      res.status(200).json({
        status: 'success',
        data: accounts
      });
    } catch (error) {
      console.error('[AccountController] List accounts failed:', error);
      res.status(500).json({
        status: 'error',
        message: (error as Error).message
      });
    }
  }
}

