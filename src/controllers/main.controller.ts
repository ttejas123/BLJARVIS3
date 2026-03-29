import { Request, Response } from 'express';
import { MainRepository } from '../repositories/main.repository';

export class MainController {
  /**
   * List all tables in the main database
   */
  static async listTables(req: Request, res: Response) {
    try {
      const tables = await MainRepository.getTables();
      return res.json({ status: 'success', data: tables });
    } catch (error) {
      console.error('[MainController] listTables error:', (error as Error).message);
      return res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  }

  /**
   * Get schema for a specific table
   */
  static async getSchema(req: Request, res: Response) {
    const { tableName } = req.params;
    if (!tableName) {
      return res.status(400).json({ status: 'error', message: 'tableName is required' });
    }

    try {
      const schema = await MainRepository.getTableSchema(tableName as string);
      return res.json({ status: 'success', data: schema });
    } catch (error) {
      console.error('[MainController] getSchema error:', (error as Error).message);
      return res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  }

  /**
   * Get data snapshot for a specific table
   */
  static async getSnapshot(req: Request, res: Response) {
    const { tableName } = req.params;
    if (!tableName) {
      return res.status(400).json({ status: 'error', message: 'tableName is required' });
    }

    try {
      const snapshot = await MainRepository.getTableSnapshot(tableName as string);
      return res.json({ status: 'success', data: snapshot });
      return res.json({ status: 'success', data: snapshot });
    } catch (error) {
      console.error('[MainController] getSnapshot error:', (error as Error).message);
      return res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  }
}
