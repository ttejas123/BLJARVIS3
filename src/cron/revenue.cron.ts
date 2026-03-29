import cron, { ScheduledTask } from 'node-cron';
import { RevenueService } from '../services/revenue.service';
import { AccountSyncService } from '../services/account_sync.service';

/**
 * Initialize all system cron jobs.
 */
export const initCrons = () => {
  console.log('🕒 Initializing System Cron Jobs...');

  const tasks: ScheduledTask[] = [];

  // 1. Daily Account Sync at 01:00 AM
  const accountSync = cron.schedule('0 1 * * *', async () => {
    console.log('🚀 Running Daily Account Sync Cron...');
    try {
      await AccountSyncService.syncAccounts();
      console.log('✅ Daily Account Sync Cron Completed Successfully.');
    } catch (error) {
      console.error('❌ Daily Account Sync Cron Failed:', (error as Error).message);
    }
  });

  // 2. Daily Revenue Sync at 02:00 AM
  const dailySync = cron.schedule('0 2 * * *', async () => {
    console.log('🚀 Running Daily Revenue Sync Cron...');
    try {
      await RevenueService.processYesterdayAllAccounts();
      console.log('✅ Daily Revenue Sync Cron Completed Successfully.');
    } catch (error) {
      console.error('❌ Daily Revenue Sync Cron Failed:', (error as Error).message);
    }
  });

  tasks.push(accountSync, dailySync);

  return tasks;
};

