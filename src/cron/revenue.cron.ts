import cron, { ScheduledTask } from 'node-cron';
import { RevenueService } from '../services/revenue.service';

/**
 * Initialize all system cron jobs.
 */
export const initCrons = () => {
  console.log('🕒 Initializing Revenue Sync Cron Jobs...');

  const tasks: ScheduledTask[] = [];

  // Daily at 02:00 AM
  const dailySync = cron.schedule('0 2 * * *', async () => {
    console.log('🚀 Running Daily Revenue Sync Cron...');
    try {
      await RevenueService.processYesterdayAllAccounts();
      console.log('✅ Daily Revenue Sync Cron Completed Successfully.');
    } catch (error) {
      console.error('❌ Daily Revenue Sync Cron Failed:', (error as Error).message);
    }
  });

  tasks.push(dailySync);

  return tasks;
};
