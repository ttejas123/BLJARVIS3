import { AccountRepository, Account } from '../repositories/account.repository';

export class AccountSyncService {
  /**
   * Sync accounts from mainDB to aiDB.
   * Filters out domains that contain only numbers.
   */
  static async syncAccounts(): Promise<{ 
    total_fetched: number, 
    total_skipped: number, 
    total_synced: number 
  }> {
    console.log('[AccountSyncService] Starting account synchronization...');
    
    // 1. Fetch from mainDB
    const accounts = await AccountRepository.fetchAccountsFromMain();
    const fetchedCount = accounts.length;
    console.log(`[AccountSyncService] Fetched ${fetchedCount} accounts from mainDB.`);

    // 2. Filter numeric-only domains
    // Skip if domain contains ONLY digits (e.g. "12221")
    const filteredAccounts = accounts.filter(acc => {
      const isNumeric = /^\d+$/.test(acc.domain);
      return !isNumeric;
    });

    const syncedCount = filteredAccounts.length;
    const skippedCount = fetchedCount - syncedCount;

    console.log(`[AccountSyncService] Skipping ${skippedCount} numeric-only domains.`);
    console.log(`[AccountSyncService] Syncing ${syncedCount} valid domains to aiDB.`);

    // 3. Upsert to AI database
    await AccountRepository.upsertAccountsToAi(filteredAccounts);

    console.log('[AccountSyncService] Account synchronization completed successfully.');

    return {
      total_fetched: fetchedCount,
      total_skipped: skippedCount,
      total_synced: syncedCount
    };
  }
}
