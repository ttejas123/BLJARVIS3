import { AiService } from './ai.service';
import { AiRepository } from '../repositories/ai.repository';

export class NaturalQueryService {
  /**
   * Translates a natural language query into a SQL query.
   */
  static async translateToSql(userQuery: string): Promise<string> {
    // 1. Generate embedding for the user query
    const embedResponse = await AiService.generateEmbedding(userQuery);
    
    // Ollama /api/embed returns { embedding: [...] } or { embeddings: [[...]] }
    const embedding = embedResponse.embedding || (embedResponse.embeddings ? embedResponse.embeddings[0] : null);

    if (!embedding) {
      throw new Error('Failed to generate embedding for query');
    }

    // 2. Find relevant context from vector database
    const contextResults = await AiRepository.findRelevantContext(embedding);
    
    // 3. Construct the prompt
    const contextText = contextResults
      .map((r: any) => `[${r.type}] ${r.content}`)
      .join('\n\n---\n\n');

    const prompt = `
You are an expert PostgreSQL developer. Your goal is to convert a natural language query into a valid SQL query.
Use the provided table schema and context to ensure the query is accurate.

### Context (Relevant Tables & Knowledge):
${contextText}

### Example Translations:

Query: "Which clients have at least one shopper subscribed?"
SQL: SELECT DISTINCT da."domain" FROM "dim_account" da JOIN "account_revenue_daily_v1" ar ON da."account_id" = ar."account_id" WHERE ar."shopper_phase" LIKE 'SUBSCRIBED%';

Query: "Total revenue for all clients today"
SQL: SELECT SUM("revenue") FROM "account_revenue_daily_v1" WHERE "shopper_group_name" = 'total' AND "date" = CURRENT_DATE;

### STRICTOR Schema Reference:
- Table: "dim_account" (Columns: "account_id", "domain")
- Table: "account_revenue_daily_v1" (Columns: "account_id", "date", "shopper_group_name", "revenue", "shopper_phase", "shopper_status")

### Mapping Rules:
- "phase" -> "shopper_phase"
- "phase_label" -> "shopper_status"
- "revenue formatted" -> TO_CHAR("revenue", 'FM999,990.00')

### KEY RULES:
- Use PostgreSQL-only functions: TO_CHAR(date, 'YYYY-MM-DD').
- JOIN on "account_id".
- Return ONLY the SQL string.
- No MySQL functions like DAYNAME or FORMAT.

### User Query:
"${userQuery}"

### Generated SQL:
`;

    // 4. Get completion from Phi-3
    const sql = await AiService.generateCompletion(prompt);
    return this.cleanSql(sql);
  }

  /**
   * Refines a failed SQL query based on the error message.
   */
  static async correctToSql(userQuery: string, failedSql: string, error: string): Promise<string> {
    const prompt = `
You are an expert PostgreSQL developer. 
A SQL query failed with: "${error}"
Query: ${failedSql}

Fix this query for the user's original request: "${userQuery}"

### Database Schema:
- dim_account (account_id, domain)
- account_revenue_daily_v1 (account_id, date, shopper_group_name, revenue, shopper_phase, shopper_status)

### Mapping Rules:
- "phase" -> "shopper_phase"
- "phase_label" -> "shopper_status"
- "revenue formatted" -> TO_CHAR("revenue", 'FM999,990.00')

### Mandatory Rules:
- Use internal PostgreSQL functions only: TO_CHAR(date, 'YYYY-MM-DD'), TO_CHAR(revenue, 'FM999,990.00').
- DO NOT use MySQL functions like FORMAT or DAYNAME.
- Return ONLY the corrected SQL string.
- JOIN on account_id.
- Ensure "domain" filtering is on dim_account.

### Corrected SQL:
`;

    const sql = await AiService.generateCompletion(prompt);
    return this.cleanSql(sql);
  }

  /**
   * Helper to clean LLM SQL output.
   */
  private static cleanSql(sql: string): string {
    // 1. Remove markdown code blocks
    let cleaned = sql.replace(/```sql/g, '').replace(/```/g, '');
    
    // 2. Remove anything after a double dash (comments) unless it's inside a string
    cleaned = cleaned.split('\n').map(line => line.split('--')[0]).join('\n');

    // 3. Extract only the last SQL command if multiple things are returned
    const sqlStart = cleaned.toUpperCase().lastIndexOf('SELECT');
    if (sqlStart !== -1) {
      cleaned = cleaned.substring(sqlStart);
    }
    
    // 4. Final attempt to remove anything that isn't SQL-related at the end
    // (Models often hallucinate "Note:" or "This query...")
    const lines = cleaned.split('\n').filter(line => {
        const u = line.toUpperCase().trim();
        return u.startsWith('SELECT') || u.startsWith('FROM') || u.startsWith('JOIN') || 
               u.startsWith('WHERE') || u.startsWith('GROUP') || u.startsWith('HAVING') || 
               u.startsWith('ORDER') || u.startsWith('LIMIT') || u.startsWith('WITH') ||
               u.startsWith('AND') || u.startsWith('OR') || u.startsWith('ON') ||
               u.startsWith('(') || u.startsWith(')') || u.trim() === '';
    });
    cleaned = lines.join('\n').trim();

    // 5. Final sanitation: fix trailing comma before FROM
    cleaned = cleaned.replace(/,\s+FROM/gi, ' FROM');

    // Add back a semicolon if missing
    if (cleaned && !cleaned.endsWith(';')) {
      cleaned += ';';
    }

    return cleaned;
  }

  /**
   * Translates and executes a natural language query with self-correction.
   * Yields progress updates for streaming.
   */
  static async *executeStreaming(userQuery: string): AsyncGenerator<any> {
    let currentSql = '';
    const history: { sql: string; error: string }[] = [];
    const maxAttempts = 5;

    yield { type: 'status', message: 'Generating initial SQL...' };

    try {
      currentSql = await this.translateToSql(userQuery);
    } catch (err: any) {
      yield { type: 'error', message: `Initial translation failed: ${err.message}` };
      return;
    }

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      yield { type: 'attempt', count: attempt, sql: currentSql };

      try {
        const results = await AiRepository.executeQuery(currentSql);
        yield { type: 'success', sql: currentSql, results };
        return;
      } catch (error: any) {
        history.push({ sql: currentSql, error: error.message });
        
        if (attempt === maxAttempts) {
          yield { type: 'failure', message: `Failed after ${maxAttempts} attempts.`, history };
          return;
        }

        yield { type: 'correction', message: `Attempt ${attempt} failed. Requesting correction...`, error: error.message };
        
        try {
          currentSql = await this.correctToSql(userQuery, currentSql, error.message);
        } catch (err: any) {
          yield { type: 'error', message: `Correction logic failed: ${err.message}` };
          return;
        }
      }
    }
  }

  /**
   * Translates and executes a natural language query (non-streaming, simple).
   */
  static async executeNaturalQuery(userQuery: string): Promise<any> {
    const sql = await this.translateToSql(userQuery);
    try {
      const results = await AiRepository.executeQuery(sql);
      return { sql, results };
    } catch (error: any) {
      return { sql, error: error.message };
    }
  }
}
