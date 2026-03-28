import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const env = {
  AI_DB: {
    host: process.env.AI_DB_HOST || 'localhost',
    port: parseInt(process.env.AI_DB_PORT || '5435'),
    database: process.env.AI_DB_NAME || 'ai_db',
    user: process.env.AI_DB_USER || 'jarvis',
    password: process.env.AI_DB_PASSWORD || 'jarvis_password',
    ssl: process.env.AI_DB_SSL === 'true',
  },
  MAIN_DB: {
    host: process.env.MAIN_DB_HOST || '',
    port: parseInt(process.env.MAIN_DB_PORT || '5432'),
    database: process.env.MAIN_DB_NAME || 'analytics',
    user: process.env.MAIN_DB_USER || 'dashboard',
    password: process.env.MAIN_DB_PASSWORD || '',
    ssl: process.env.MAIN_DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  },
  OLLAMA: {
    baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
    embedModel: process.env.OLLAMA_EMBED_MODEL || 'nomic-embed-text',
    spellModel: process.env.OLLAMA_SPELL_MODEL || 'phi3',
  },
  PORT: parseInt(process.env.PORT || '3000'),
};
