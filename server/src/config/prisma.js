import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { loadEnv } from './env.js';

const adapter = new PrismaPg({
  connectionString: loadEnv().databaseUrl,
  connectionTimeoutMillis: 5000,
});

export const prisma = new PrismaClient({ adapter });
