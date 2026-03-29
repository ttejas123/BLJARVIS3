import { v4 as uuidv4 } from 'uuid';
import { format, addDays, eachDayOfInterval, parseISO } from 'date-fns';
import { RevenueRepository } from '../repositories/revenue.repository';

export class RevenueService {
  /**
   * Process a single day for an account.
   * Handles the delete -> fetch -> insert logic.
   */
  static async processSingleDay(
    accountId: number, 
    date: string, 
    processId: string = uuidv4()
  ): Promise<{ status: string; process_id: string }> {
    try {
      // 1. Fetch data from mainDB
      const rawJson = await RevenueRepository.fetchOverviewFromMain(accountId, date);
      
      if (!rawJson) {
        throw new Error(`No data returned from mainDB for account ${accountId} on ${date}`);
      }

      // 2. Delete existing data from aiDB (idempotency)
      await RevenueRepository.deleteRawFromAi(accountId, date);

      // 3. Insert new raw data into aiDB (Trigger will fanning out)
      await RevenueRepository.insertRawToAi(accountId, date, rawJson);

      // 4. Log Success
      await RevenueRepository.logJob({
        accountId,
        date,
        status: 'SUCCESS',
        process_id: processId
      });

      return { status: 'SUCCESS', process_id: processId };
    } catch (error) {
      const errorMessage = (error as Error).message;
      console.error(`[RevenueService] Error processing account ${accountId} on ${date}:`, errorMessage);

      // Log Failure
      await RevenueRepository.logJob({
        accountId,
        date,
        status: 'FAILED',
        process_id: processId,
        error: errorMessage
      });

      throw error;
    }
  }

  /**
   * Process a range of dates for an account.
   */
  static async processDateRange(
    accountId: number, 
    startDate: string, 
    endDate: string
  ): Promise<{ status: string; process_id: string; processed_days: number }> {
    const processId = uuidv4();
    const interval = eachDayOfInterval({
      start: parseISO(startDate),
      end: parseISO(endDate)
    });

    console.log(`[RevenueService] Starting range process for account ${accountId} from ${startDate} to ${endDate} (Process ID: ${processId})`);

    let successCount = 0;
    for (const day of interval) {
      const formattedDate = format(day, 'yyyy-MM-dd');
      try {
        await this.processSingleDay(accountId, formattedDate, processId);
        successCount++;
      } catch (err) {
        // Continue processing other days even if one fails
        console.warn(`[RevenueService] Failed for ${formattedDate}, continuing...`);
      }
    }

    return { 
      status: 'DONE', 
      process_id: processId, 
      processed_days: successCount 
    };
  }

  /**
   * Process yesterday for all active accounts (Cron utility)
   */
  static async processYesterdayAllAccounts(): Promise<void> {
    const processId = uuidv4();
    const yesterday = format(addDays(new Date(), -1), 'yyyy-MM-dd');
    
    console.log(`[RevenueService] Starting daily cron for ${yesterday} (Process ID: ${processId})`);

    try {
      const accountIds = await RevenueRepository.getActiveAccountIds();
      console.log(`[RevenueService] Found ${accountIds.length} active accounts.`);

      for (const accountId of accountIds) {
        try {
          await this.processSingleDay(accountId, yesterday, processId);
        } catch (err) {
          // Logged within processSingleDay
        }
      }
      
      console.log(`[RevenueService] Daily cron completed for ${yesterday}`);
    } catch (error) {
      console.error('[RevenueService] Critical error in daily cron:', (error as Error).message);
    }
  }
}
