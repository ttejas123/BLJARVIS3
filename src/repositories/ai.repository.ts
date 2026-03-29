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
   * Log an AI request to the console (can be expanded to DB)
   */
  static async logRequest(type: string, input: string, output: string): Promise<void> {
    console.log(`[Repo] Logged ${type} to AI Database`);
  }

  /**
   * Fetch all tables in the public schema for AI DB
   */
  static async getTables(): Promise<string[]> {
    const res = await aiPool.query(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name"
    );
    return res.rows.map(row => row.table_name);
  }

  /**
   * Fetch basic schema (columns and types) for a table in AI DB
   */
  static async getTableSchema(tableName: string): Promise<any[]> {
    const res = await aiPool.query(
      "SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position",
      [tableName]
    );
    return res.rows;
  }

  /**
   * Fetch a snapshot of data (10 rows) for a table in AI DB
   */
  static async getTableSnapshot(tableName: string): Promise<any[]> {
    if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
      throw new Error('Invalid table name format');
    }
    const res = await aiPool.query(`SELECT * FROM "${tableName}" LIMIT 10`);
    return res.rows;
  }

  /**
   * Performs vector similarity search on analytics_ai_embeddings
   */
  static async findRelevantContext(embedding: number[], limit: number = 5): Promise<any[]> {
    const vectorStr = `[${embedding.join(',')}]`;
    const res = await aiPool.query(
      `SELECT content, metadata, type 
       FROM analytics_ai_embeddings 
       ORDER BY embedding <=> $1 
       LIMIT $2`,
      [vectorStr, limit]
    );
    return res.rows;
  }

  /**
   * Executes a raw SQL query on the AI database
   */
  static async executeQuery(sql: string): Promise<any[]> {
    const res = await aiPool.query(sql);
    return res.rows;
  }
}
