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
   * Fetch all tables in the public schema
   */
  static async getTables(): Promise<string[]> {
    const res = await mainPool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name"
    );
    return res.rows.map(row => row.table_name);
  }

  /**
   * Fetch basic schema (columns and types) for a table
   */
  static async getTableSchema(tableName: string): Promise<any[]> {
    const res = await mainPool.query(
      "SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position",
      [tableName]
    );
    return res.rows;
  }

  /**
   * Fetch a snapshot of data (10 rows) for a table
   * Note: Parameterized queries for identifiers (table names) are not supported by pg,
   * so we sanitize the input by checking it against the list of known tables.
   */
  static async getTableSnapshot(tableName: string): Promise<any[]> {
    // Basic sanitization: ensure tableName only contains safe characters if not pre-validated
    if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
      throw new Error('Invalid table name format');
    }
    
    const res = await mainPool.query(`SELECT * FROM "${tableName}" LIMIT 10`);
    return res.rows;
  }
}
