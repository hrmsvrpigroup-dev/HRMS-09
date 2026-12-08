import dotenv from 'dotenv'
dotenv.config()

import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function getTunedDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL
  if (!raw) return undefined
  if (raw.includes('connection_limit=')) return raw
  const sep = raw.includes('?') ? '&' : '?'
  return `${raw}${sep}connection_limit=20&pool_timeout=30&connect_timeout=15`
}

const tunedUrl = getTunedDatabaseUrl()

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(tunedUrl ? { datasources: { db: { url: tunedUrl } } } : {}),
    log: process.env.NODE_ENV === 'development' ? ['error'] : ['error'],
  })

globalForPrisma.prisma = prisma

const TRANSIENT_DB_PATTERNS = [
  'service temporarily unavailable',
  "can't reach database server",
  'connection terminated unexpectedly',
  'server closed the connection unexpectedly',
  'connection pool',
  'timed out',
  'econnreset',
  'etimedout',
  'econnrefused',
  'kind: closed',
  'connection closed',
  'socket hang up',
]

const TRANSIENT_PRISMA_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017', 'P2024'])

export function isTransientDbError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const anyErr = err as { code?: string; message?: string }
  if (anyErr.code && TRANSIENT_PRISMA_CODES.has(anyErr.code)) return true
  const msg = String(anyErr.message || '').toLowerCase()
  return TRANSIENT_DB_PATTERNS.some((p) => msg.includes(p))
}

export async function withDbRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: unknown
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastError = err
      if (!isTransientDbError(err) || attempt === maxRetries) {
        throw err
      }
      const delayMs = 400 * (attempt + 1)
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }
  throw lastError
}

