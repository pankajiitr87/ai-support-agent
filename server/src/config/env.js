import dotenv from 'dotenv';

// Environment switching: load `.env.<NODE_ENV>` first (e.g. .env.development),
// then fall back to `.env`. Variables already set (Docker, Render) always win.
const NODE_ENV = process.env.NODE_ENV || 'development';
dotenv.config({ path: `.env.${NODE_ENV}`, quiet: true });
dotenv.config({ quiet: true });

const isProd = NODE_ENV === 'production';
const isTest = NODE_ENV === 'test';

function required(name) {
  const value = process.env[name];
  if (!value && !isTest) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const int = (name, fallback) => {
  const n = Number.parseInt(process.env[name], 10);
  return Number.isNaN(n) ? fallback : n;
};

export const env = {
  NODE_ENV,
  isProd,
  isTest,
  PORT: int('PORT', 5000),
  MONGODB_URI: required('MONGODB_URI'),

  JWT_SECRET: required('JWT_SECRET') || 'test-secret',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

  // Comma-separated list of allowed browser origins (only needed when the
  // client is served from a different origin than the API).
  CLIENT_ORIGINS: (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  // 'lax' works when client and API share an origin (Vite proxy, nginx, Vercel rewrite).
  // Use 'none' only if the client calls the API cross-site (requires HTTPS).
  COOKIE_SAMESITE: process.env.COOKIE_SAMESITE || 'lax',
  COOKIE_SECURE: process.env.COOKIE_SECURE
    ? process.env.COOKIE_SECURE === 'true'
    : isProd,

  // AI provider: 'openrouter' (default) or 'mock' (no API key, canned replies).
  AI_PROVIDER: process.env.AI_PROVIDER || 'openrouter',
  OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY || '',
  OPENROUTER_MODEL: process.env.OPENROUTER_MODEL || 'openrouter/free',
  AI_TIMEOUT_MS: int('AI_TIMEOUT_MS', 30000),
  AI_MAX_TOKENS: int('AI_MAX_TOKENS', 2000),
  CHAT_CONTEXT_MESSAGES: int('CHAT_CONTEXT_MESSAGES', 10),
  APP_NAME: process.env.APP_NAME || 'Acme Support',
  APP_URL: process.env.APP_URL || 'http://localhost:5173',

  RATE_LIMIT_ENABLED: process.env.RATE_LIMIT_ENABLED
    ? process.env.RATE_LIMIT_ENABLED === 'true'
    : !isTest,
};

if (env.AI_PROVIDER === 'openrouter' && !env.OPENROUTER_API_KEY && !isTest) {
  console.warn(
    '[config] OPENROUTER_API_KEY is empty. Set it, or use AI_PROVIDER=mock for local testing.'
  );
}
