import { Request, Response } from 'express';
import { MainRepository } from '../repositories/main.repository';
import { AiRepository } from '../repositories/ai.repository';

export class DbController {
  private static getRepo(dbType: string) {
    if (dbType === 'ai') return AiRepository;
    return MainRepository;
  }

  /**
   * List all tables for a given database type
   */
  static async listTables(req: Request, res: Response) {
    const { dbType } = req.params;
    try {
      const repo = this.getRepo(dbType as string);
      const tables = await repo.getTables();
      return res.json({ status: 'success', data: tables });
    } catch (error) {
      console.error(`[DbController] listTables (${dbType}) error:`, (error as Error).message);
      return res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  }

  /**
   * Get schema for a specific table in a specific database
   */
  static async getSchema(req: Request, res: Response) {
    const { dbType, tableName } = req.params;
    try {
      const repo = this.getRepo(dbType as string);
      const schema = await repo.getTableSchema(tableName as string);
      return res.json({ status: 'success', data: schema });
    } catch (error) {
      console.error(`[DbController] getSchema (${dbType}) error:`, (error as Error).message);
      return res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  }

  /**
   * Get data snapshot for a specific table in a specific database
   */
  static async getSnapshot(req: Request, res: Response) {
    const { dbType, tableName } = req.params;
    try {
      const repo = this.getRepo(dbType as string);
      const snapshot = await repo.getTableSnapshot(tableName as string);
      return res.json({ status: 'success', data: snapshot });
    } catch (error) {
      console.error(`[DbController] getSnapshot (${dbType}) error:`, (error as Error).message);
      return res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  }
}
