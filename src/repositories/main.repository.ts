import { mainPool } from '../config/database';

export class MainRepository {
  /**
   * Simple health check for the Main DB
   */
  static async checkHealth(): Promise<string> {
    const res = await mainPool.query('SELECT NOW() as now');
    return res.rows[0].now;
  }

  /**
   * Example: Get some data from Main DB
   */
  static async getSomeData(): Promise<any[]> {
    const res = await mainPool.query('SELECT * FROM information_schema.tables LIMIT 10');
    return res.rows;
  }
}
