import { mainPool, aiPool } from '../config/database';

export interface Account {
  account_id: number;
  domain: string;
}

export class AccountRepository {
  /**
   * Fetch all accounts from the main database.
   */
  static async fetchAccountsFromMain(): Promise<Account[]> {
    const res = await mainPool.query('SELECT id as account_id, domain FROM adm_accounts');
    return res.rows;
  }

  /**
   * Upsert accounts into the AI database's dim_account table.
   */
  static async upsertAccountsToAi(accounts: Account[]): Promise<void> {
    const client = await aiPool.connect();
    try {
      await client.query('BEGIN');
      for (const account of accounts) {
        await client.query(
          `INSERT INTO dim_account (account_id, domain) 
           VALUES ($1, $2) 
           ON CONFLICT (account_id) 
           DO UPDATE SET domain = EXCLUDED.domain`,
          [account.account_id, account.domain]
        );
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  }

  /**
   * List all accounts from the dim_account table in the AI database.
   */
  static async listAccountsFromAi(): Promise<Account[]> {
    const res = await aiPool.query('SELECT account_id, domain FROM dim_account ORDER BY domain ASC');
    return res.rows;
  }

  /**
   * Get total count of accounts in dim_account.
   */
  static async getAccountCount(): Promise<number> {
    const res = await aiPool.query('SELECT COUNT(*) FROM dim_account');
    return parseInt(res.rows[0].count, 10);
  }

}
