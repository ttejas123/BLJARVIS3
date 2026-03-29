import { AiService } from './ai.service';
import { AiRepository } from '../repositories/ai.repository';

export class NaturalQueryService {
  /**
   * [1] STEP 1: PLAN GENERATION
   * Converts user query into a structured execution plan (JSON) using dynamic learning context.
   */
  static async generatePlan(userQuery: string): Promise<any> {
    const embedResponse = await AiService.generateEmbedding(userQuery);
    const embedding = embedResponse.embedding || (embedResponse.embeddings ? embedResponse.embeddings[0] : null);

    if (!embedding) throw new Error('Failed to generate embedding for planning');

    const contextResults = await AiRepository.findRelevantContext(embedding);
    const contextText = contextResults
      .map((r: any) => `[${r.type}] \n${r.content}`)
      .join('\n\n---\n\n');

    const prompt = `
You are a data analyst.
Convert the user query into a structured execution plan.

### Database Knowledge Base (Learnings & Schema):
${contextText}

### User Query:
"${userQuery}"

---

## Output JSON ONLY:
{
  "intent": "",
  "tables": [],
  "joins": [],
  "filters": {},
  "group_by": [],
  "aggregations": [],
  "columns": [],
  "conditions": [],
  "time_handling": ""
}

---

## Rules:
* Use ONLY tables and columns validated in the Knowledge Base above.
* Trust [learning] and [query_pattern] tags for business logic (e.g., phase mappings).
* If domain is mentioned → include dim_account.
* If revenue is mentioned → include account_revenue_daily_v1.
* Do NOT generate SQL. Output valid JSON only.
`;

    const response = await AiService.generateCompletion(prompt);
    const cleaned = this.cleanJson(response);
    try {
      return JSON.parse(cleaned);
    } catch (e) {
      console.error('[NaturalQueryService] Plan JSON Parse Error:', cleaned);
      throw new Error('AI failed to generate a valid structured plan.');
    }
  }

  /**
   * [2] STEP 2: SQL GENERATION
   * Converts the execution plan into valid SQL.
   */
  static async generateSqlFromPlan(plan: any): Promise<string> {
    const prompt = `
You are a PostgreSQL expert.
Convert the given execution plan into valid SQL.

### Plan:
${JSON.stringify(plan, null, 2)}

### Table Schema Reference:
- dim_account (account_id, domain)
- account_revenue_daily_v1 (account_id, date, shopper_group_name, revenue, shopper_phase, shopper_status)

---

## Rules:
* Use ONLY provided tables and columns.
* JOIN using account_id.
* Format revenue using: TO_CHAR(revenue, 'FM999,990.00').
* Avoid MySQL functions (NO FORMAT, NO DAYNAME). 
* Preferred Table Aliases: "da" for dim_account, "ar" for account_revenue_daily_v1.
* Return ONLY the SQL query string. No explanations.

### Generated SQL:
`;

    const sqlRaw = await AiService.generateCompletion(prompt);
    return this.cleanSql(sqlRaw);
  }

  /**
   * [3] STEP 3: VALIDATION LAYER
   */
  static validateSql(sql: string): { valid: boolean; error?: string } {
    const upperSql = sql.toUpperCase();
    const allowedTables = ['dim_account', 'account_revenue_daily_v1'];
    
    // Check for destructive keywords
    const destructive = ['DROP', 'DELETE', 'UPDATE', 'INSERT', 'TRUNCATE', 'ALTER'];
    for (const word of destructive) {
      if (upperSql.includes(word + ' ') || upperSql.includes(' ' + word)) {
        return { valid: false, error: `Security Error: Destructive operation detected (${word})` };
      }
    }

    // Basic table check
    const tableMatches = sql.match(/FROM\s+"?(\w+)"?|JOIN\s+"?(\w+)"?/gi);
    if (tableMatches) {
        for (const match of tableMatches) {
            const tableName = match.replace(/FROM|JOIN|[\s"']/gi, '').toLowerCase();
            if (!allowedTables.includes(tableName)) {
                return { valid: false, error: `Unauthorized Table: ${tableName}` };
            }
        }
    }

    return { valid: true };
  }

  /**
   * [4] STEP 4: FIX PROMPT
   */
  static async fixSql(previousSql: string, dbError: string): Promise<string> {
    const prompt = `
You are a PostgreSQL expert. Your last SQL failed.

### SQL:
${previousSql}

### Error:
${dbError}

### Table Schema:
- dim_account (account_id, domain)
- account_revenue_daily_v1 (account_id, date, shopper_group_name, revenue, shopper_phase, shopper_status)

---

Fix the SQL.

Rules:
* Maintain original intent.
* Return ONLY corrected SQL.
* Explicitly alias all columns to avoid ambiguity.

### Corrected SQL:
`;

    const fixedRaw = await AiService.generateCompletion(prompt);
    return this.cleanSql(fixedRaw);
  }

  /**
   * Helper to clean AI JSON output.
   */
  private static cleanJson(raw: string): string {
    let cleaned = raw.replace(/```json/g, '').replace(/```/g, '').trim();
    const lastBrace = cleaned.lastIndexOf('}');
    if (lastBrace !== -1) cleaned = cleaned.substring(0, lastBrace + 1);
    const firstBrace = cleaned.indexOf('{');
    if (firstBrace !== -1) cleaned = cleaned.substring(firstBrace);
    cleaned = cleaned.replace(/\/\/.*$/gm, ''); // Strip comments
    return cleaned.trim();
  }

  /**
   * Helper to clean SQL output.
   */
  private static cleanSql(sql: string): string {
    let cleaned = sql.replace(/```sql/g, '').replace(/```/g, '').trim();
    cleaned = cleaned.split('\n').map(line => line.split('--')[0]).join('\n');
    const sqlStart = cleaned.toUpperCase().lastIndexOf('SELECT');
    if (sqlStart !== -1) cleaned = cleaned.substring(sqlStart);
    cleaned = cleaned.replace(/,\s+FROM/gi, ' FROM');
    if (cleaned && !cleaned.endsWith(';')) cleaned += ';';
    return cleaned.trim();
  }

  /**
   * MAIN PIPELINE: Plan -> Generate -> Validate -> [Fix] -> Execute
   */
  static async *executeStreaming(userQuery: string): AsyncGenerator<any> {
    const maxAttempts = 5;
    let plan = null;
    let currentSql = '';

    // --- 1. PLANNING ---
    yield { type: 'status', message: '🧠 Consulting Brain... Analyzing request logic.' };
    try {
      plan = await this.generatePlan(userQuery);
      yield { type: 'plan', content: plan };
    } catch (err: any) {
      yield { type: 'error', message: `Planning phase failed: ${err.message}` };
      return;
    }

    // --- 2. SQL GENERATION ---
    yield { type: 'status', message: '📝 Drafting query based on plan...' };
    try {
      currentSql = await this.generateSqlFromPlan(plan);
      yield { type: 'sql_draft', content: currentSql };
    } catch (err: any) {
      yield { type: 'error', message: `SQL Generation failed: ${err.message}` };
      return;
    }

    // --- 3/4/5. VALIDATE & EXECUTE LOOP ---
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      yield { type: 'attempt', count: attempt, sql: currentSql };

      const validation = this.validateSql(currentSql);
      if (!validation.valid) {
        yield { type: 'correction', message: `Validation Error: ${validation.error}`, error: validation.error };
        currentSql = await this.fixSql(currentSql, validation.error!);
        continue;
      }

      try {
        const results = await AiRepository.executeQuery(currentSql);
        yield { type: 'success', sql: currentSql, results };
        return;
      } catch (dbError: any) {
        if (attempt === maxAttempts) {
          yield { type: 'failure', message: `Failed after ${maxAttempts} attempts.`, lastError: dbError.message };
          return;
        }

        yield { type: 'correction', message: `Database feedback: ${dbError.message}. Recalibrating...`, error: dbError.message };
        currentSql = await this.fixSql(currentSql, dbError.message);
      }
    }
  }

  /**
   * Non-streaming core translation.
   */
  static async translateToSql(userQuery: string): Promise<string> {
    const plan = await this.generatePlan(userQuery);
    return this.generateSqlFromPlan(plan);
  }

  /**
   * Simplified one-off execution.
   */
  static async executeNaturalQuery(userQuery: string): Promise<any> {
    const plan = await this.generatePlan(userQuery);
    const sql = await this.generateSqlFromPlan(plan);
    try {
      const results = await AiRepository.executeQuery(sql);
      return { sql, results };
    } catch (error: any) {
      return { sql, error: error.message };
    }
  }
}
