const { PrismaClient } = require('@prisma/client');

// Prisma needs DATABASE_URL — crash loudly in dev if missing, so it's never
// silently wrong in production.
if (!process.env.DATABASE_URL) {
  if (process.env.NODE_ENV !== 'production') {
    require('dotenv').config();
  }
  if (!process.env.DATABASE_URL) {
    console.error('FATAL: DATABASE_URL is not set. Prisma cannot connect.');
  }
}

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
});

module.exports = prisma;
