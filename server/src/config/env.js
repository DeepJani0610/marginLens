import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const rootEnvFile = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../.env');

const DATABASE_KEYS = [
  'DATABASE_USERNAME',
  'DATABASE_PASSWORD',
  'DATABASE_HOST',
  'DATABASE_PORT',
  'DATABASE_NAME',
];

export function buildDatabaseUrl(source) {
  const missing = DATABASE_KEYS.filter((key) => !source[key]?.trim());
  if (missing.length > 0) {
    throw new Error(`Missing settings in .env: ${missing.join(', ')}`);
  }
  const [user, password, host, port, name] = DATABASE_KEYS.map((key) => source[key]);
  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}`
    + `@${host}:${port}/${encodeURIComponent(name)}?schema=public`;
}

function requireJwtSecret(source) {
  const secret = source.JWT_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET in .env must be at least 32 characters");
  }
  return secret;
}

export function loadEnv() {
  dotenv.config({ path: rootEnvFile, quiet: true });
  return {
    port: Number(process.env.PORT) || 5000,
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    jwtSecret: requireJwtSecret(process.env),
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() || null,
    geminiModels: [
      process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
      process.env.GEMINI_BACKUP_MODEL?.trim() || 'gemini-3.1-flash-lite',
    ],
    mockMarketData: process.env.MARKET_DATA_MODE === 'mock',
    databaseUrl: buildDatabaseUrl(process.env),
  };
}
