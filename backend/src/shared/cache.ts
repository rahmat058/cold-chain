import { env } from '../bootstrap/env.js'
import { logger } from '../bootstrap/logger.js'

export interface CacheClient {
  readonly isReady: boolean
  get(key: string): Promise<string | null>
  set(key: string, value: string, options?: { EX?: number }): Promise<unknown>
  incr(key: string): Promise<number>
  ping(): Promise<string>
}

export const CACHE_VERSION_KEY = 'coldchain:cache:version'
export const CACHE_KEY_PREFIX = 'coldchain:cache'

const CACHE_OPERATION_TIMEOUT_MS = 1000

let client: CacheClient | null = null

export const setCacheClient = (nextClient: CacheClient | null): void => {
  client = nextClient
}

export const getCacheClient = (): CacheClient | null => client

const withTimeout = async <T>(operation: Promise<T>): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('Redis cache operation timed out')), CACHE_OPERATION_TIMEOUT_MS)
      }),
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

export const getCacheVersion = async (): Promise<string | null> => {
  if (!client || !client.isReady) return null
  try {
    const version = await withTimeout(client.get(CACHE_VERSION_KEY))
    return version ?? '0'
  } catch (error: unknown) {
    logger.warn(`Redis cache version read failed: ${messageOf(error)}`)
    return null
  }
}

export const buildCacheKey = (version: string, requestPath: string): string =>
  `${CACHE_KEY_PREFIX}:v${version}:http:${requestPath}`

export const getCachedJson = async <T>(key: string): Promise<T | null> => {
  if (!client || !client.isReady) return null
  try {
    const raw = await withTimeout(client.get(key))
    if (raw === null) return null
    return JSON.parse(raw) as T
  } catch (error: unknown) {
    logger.warn(`Redis cache read failed for ${key}: ${messageOf(error)}`)
    return null
  }
}

export const setCachedJson = async (
  key: string,
  value: unknown,
  ttlSeconds: number = env.redisCacheTtlSeconds,
): Promise<boolean> => {
  if (!client || !client.isReady) return false
  try {
    await withTimeout(client.set(key, JSON.stringify(value), { EX: ttlSeconds }))
    return true
  } catch (error: unknown) {
    logger.warn(`Redis cache write failed for ${key}: ${messageOf(error)}`)
    return false
  }
}

export const invalidateCache = async (): Promise<void> => {
  if (!client || !client.isReady) return
  try {
    await withTimeout(client.incr(CACHE_VERSION_KEY))
  } catch (error: unknown) {
    logger.warn(`Redis cache invalidation failed: ${messageOf(error)}`)
  }
}

export const checkCache = async (): Promise<boolean> => {
  if (!client || !client.isReady) return false
  try {
    await withTimeout(client.ping())
    return true
  } catch {
    return false
  }
}
