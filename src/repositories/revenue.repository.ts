import { mainPool, aiPool } from '../config/database';

export class RevenueRepository {
  /**
   * Fetch overview from mainDB function
   */
  static async fetchOverviewFromMain(accountId: number, date: string): Promise<any> {
    const res = await mainPool.query(
      `
        SELECT 
          * 
        from 
          evaluate_account_revenue_overview(
            '{ 
                "account_id": { 
                    "operator": "=", 
                    "value": ${accountId} 
                }, 
                "day": { 
                    "operator": "BETWEEN", 
                    "value": ["${date}", "${date}"] 
                } 
            }', 
            false
        )
      `,
      []
    );
    return res.rows[0]?.evaluate_account_revenue_overview;
  }

  /**
   * Delete existing raw data from aiDB (Triggers handle structured deletion)
   */
  static async deleteRawFromAi(accountId: number, date: string): Promise<void> {
    await aiPool.query(
      'DELETE FROM account_revenue_raw WHERE account_id = $1 AND date = $2',
      [accountId, date]
    );
  }

  /**
   * Insert new raw data into aiDB (Triggers handle structured insertion)
   */
  static async insertRawToAi(accountId: number, date: string, rawJson: any): Promise<void> {
    await aiPool.query(
      'INSERT INTO account_revenue_raw (account_id, date, source, raw_json) VALUES ($1, $2, $3, $4)',
      [accountId, date, 'evaluate_account_revenue_overview', rawJson]
    );
  }

  /**
   * Fetch all active account IDs from mainDB
   */
  static async getActiveAccountIds(): Promise<number[]> {
    // Assuming a generic accounts table or similar in mainDB
    const res = await mainPool.query('SELECT id FROM accounts WHERE is_active = true');
    return res.rows.map(row => row.id);
  }

  /**
   * Log job status to aiDB
   */
  static async logJob(payload: {
    accountId: number;
    date: string;
    status: string;
    process_id: string;
    error?: string;
  }): Promise<void> {
    await aiPool.query(
      'INSERT INTO account_revenue_job_log (account_id, date, status, process_id, error) VALUES ($1, $2, $3, $4, $5)',
      [payload.accountId, payload.date, payload.status, payload.process_id, payload.error || null]
    );
  }
}
