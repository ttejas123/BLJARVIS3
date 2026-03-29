import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import apiRouter from './routes';
import path from 'path';
import { initCrons } from './cron/revenue.cron';
import { closePools } from './config/database';

const app = express();

// Initialize Cron Jobs
const cronTasks = initCrons();

// Middleware
app.use(cors());
app.use(express.json());

// Serve static UI from the public folder
app.use(express.static(path.join(__dirname, '../public')));

// API Routes
app.use('/api', apiRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'Server is running',
    timestamp: new Date().toISOString(),
    config: {
      port: env.PORT,
      models: {
        embed: env.OLLAMA.embedModel,
        spell: env.OLLAMA.spellModel,
      },
    },
  });
});

// Start the server
const server = app.listen(env.PORT, () => {
  console.log(`
  🚀 Jarvis Node.js Server is active!
  📡 Port: ${env.PORT}
  🔗 API: http://localhost:${env.PORT}/api
  🛠️ Testing UI: http://localhost:${env.PORT}
  `);
});

/**
 * Handle graceful shutdown
 */
const gracefulShutdown = async (signal: string) => {
  console.log(`\n👋 Received ${signal}. Starting graceful shutdown...`);

  // Set a timeout to force exit if cleanup takes too long
  const forceExitTimeout = setTimeout(() => {
    console.error('⚠️ Graceful shutdown timed out, forcing exit.');
    process.exit(1);
  }, 5000);

  // 1. Stop the HTTP server (no new requests)
  server.close(() => {
    console.log('🚪 HTTP server closed.');
  });

  // Force close all active connections immediately
  if (typeof server.closeAllConnections === 'function') {
    server.closeAllConnections();
  } else {
    // Fallback for older Node versions (not needed here but good practice)
    console.log('⚠️ closeAllConnections not supported on this Node version.');
  }

  // 2. Stop all cron jobs
  console.log('🕒 Stopping cron jobs...');
  cronTasks.forEach((task) => task.stop());
  console.log('✅ All cron jobs stopped.');

  // 3. Close database pools
  await closePools();

  console.log('👋 Jarvis has gracefully exited. Goodbye!');
  clearTimeout(forceExitTimeout);
  process.exit(0);
};

// Listen for termination signals
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Handling uncaught exceptions/rejections (Optional but recommended)
process.on('uncaughtException', (err) => {
  console.error('🔥 Uncaught Exception:', err);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason) => {
  console.error('🌊 Unhandled Rejection:', reason);
  gracefulShutdown('unhandledRejection');
});
