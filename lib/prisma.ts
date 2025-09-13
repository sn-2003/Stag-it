import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  errorFormat: 'minimal',
  // Optimize connection pooling for better performance
  datasources: {
    db: {
      url: process.env.DATABASE_URL + (process.env.NODE_ENV === 'production' 
        ? '?connection_limit=15&pool_timeout=20&max_lifetime=1800' 
        : '?connection_limit=8&pool_timeout=15&max_lifetime=1200')
    }
  }
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma