import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Create a function to build the database URL with proper parameter handling
const getDatabaseUrl = (): string => {
  const baseUrl = process.env.DATABASE_URL
  if (!baseUrl) {
    throw new Error('DATABASE_URL environment variable is not set')
  }
  
  // Check if URL already has query parameters
  const hasQueryParams = baseUrl.includes('?')
  const separator = hasQueryParams ? '&' : '?'
  
  // Add connection pooling parameters based on environment
  const connectionParams = process.env.NODE_ENV === 'production' 
    ? 'connection_limit=15&pool_timeout=20&max_lifetime=1800' 
    : 'connection_limit=8&pool_timeout=15&max_lifetime=1200'
  
  return `${baseUrl}${separator}${connectionParams}`
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  errorFormat: 'minimal',
  // Optimize connection pooling for better performance
  datasources: {
    db: {
      url: getDatabaseUrl()
    }
  }
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma