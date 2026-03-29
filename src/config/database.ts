import { Pool } from 'pg';
import { env } from './env';

// Pool for the local AI database
export const aiPool = new Pool({
  host: env.AI_DB.host,
  port: env.AI_DB.port,
  database: env.AI_DB.database,
  user: env.AI_DB.user,
  password: env.AI_DB.password,
  ssl: env.AI_DB.ssl,
});

// Pool for the main AWS RDS database
export const mainPool = new Pool({
  host: env.MAIN_DB.host,
  port: env.MAIN_DB.port,
  database: env.MAIN_DB.database,
  user: env.MAIN_DB.user,
  password: env.MAIN_DB.password,
  ssl: env.MAIN_DB.ssl,
});

// Initial verification (non-blocking)
const verifyConnections = async () => {
  try {
    const aiClient = await aiPool.connect();
    console.log('✅ Connected to AI Database');
    aiClient.release();
  } catch (err) {
    console.warn('❌ Failed to connect to AI Database:', (err as Error).message);
  }

  try {
    const mainClient = await mainPool.connect();
    console.log('✅ Connected to Main Database');
    mainClient.release();
  } catch (err) {
    console.warn('❌ Failed to connect to Main Database:', (err as Error).message);
  }
};

/**
 * Gracefully close all database connection pools.
 */
export const closePools = async () => {
  console.log('🔌 Closing database pools...');
  await Promise.all([aiPool.end(), mainPool.end()]);
  console.log('✅ All database pools closed.');
};

verifyConnections();
