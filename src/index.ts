import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import apiRouter from './routes';
import path from 'path';

const app = express();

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
app.listen(env.PORT, () => {
  console.log(`
  🚀 Jarvis Node.js Server is active!
  📡 Port: ${env.PORT}
  🔗 API: http://localhost:${env.PORT}/api
  🛠️ Testing UI: http://localhost:${env.PORT}
  `);
});
