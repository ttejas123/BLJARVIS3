import { aiPool } from '../config/database';

export class AiRepository {
  /**
   * Simple health check for the AI DB
   */
  static async checkHealth(): Promise<string> {
    const res = await aiPool.query('SELECT NOW() as now');
    return res.rows[0].now;
  }

  /**
   * Example: Save an AI log (Can be expanded as needed)
   */
  static async logRequest(type: string, input: string, output: string): Promise<void> {
    // This is where you would place raw queries for saving logs if a table exists
    // Example: await aiPool.query('INSERT INTO logs (type, input, output) VALUES ($1, $2, $3)', [type, input, output]);
    console.log(`[Repo] Logged ${type} to AI Database`);
  }
}
