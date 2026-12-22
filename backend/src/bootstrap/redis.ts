import { createClient } from 'redis'
import { env } from './env.js'
import { logger } from './logger.js'
import { invalidateCache, setCacheClient, type CacheClient } from '../shared/cache.js'

type RedisClient = ReturnType<typeof createClient>

const globalForRedis = globalThis as unknown as { redis?: RedisClient }

const client: RedisClient =
  globalForRedis.redis ??
  createClient({
    url: env.redisUrl,
    disableOfflineQueue: true,
    socket: {
      connectTimeout: 2000,
      reconnectStrategy: (retries) => Math.min(100 * (retries + 1), 2000),
    },
  })

if (env.nodeEnv !== 'production') globalForRedis.redis = client

client.on('error', (error: Error) => {
  logger.warn(`Redis client error: ${error.message}`)
})

const cacheClient: CacheClient = {
  get isReady() {
    return client.isReady
  },
  get: (key) => client.get(key),
  set: (key, value, options) => client.set(key, value, options?.EX === undefined ? undefined : { EX: options.EX }),
  incr: (key) => client.incr(key),
  ping: () => client.ping(),
}

setCacheClient(cacheClient)

client.on('ready', () => {
  void invalidateCache()
  logger.info('Redis connected')
})

const waitForReady = (timeoutMs: number): Promise<boolean> =>
  new Promise((resolve) => {
    if (client.isReady) {
      resolve(true)
      return
    }
    let settled = false
    const finish = (value: boolean) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      client.off('ready', onReady)
      resolve(value)
    }
    const onReady = () => finish(true)
    const timer = setTimeout(() => finish(false), timeoutMs)
    client.once('ready', onReady)
  })

export const connectRedis = async (): Promise<void> => {
  const readyPromise = waitForReady(2000)
  if (!client.isOpen) {
    void client.connect().catch((error: unknown) => {
      logger.warn(
        `Redis connect attempt failed; cache bypass active: ${error instanceof Error ? error.message : String(error)}`,
      )
    })
  }
  const ready = await readyPromise
  if (!ready) {
    logger.warn('Redis not ready yet; cache bypass active until Redis connects')
  }
}

export const disconnectRedis = async (): Promise<void> => {
  if (!client.isOpen) return
  try {
    await client.quit()
    logger.info('Redis disconnected')
  } catch (error: unknown) {
    logger.warn(`Redis disconnect failed: ${error instanceof Error ? error.message : String(error)}`)
  }
}

export const checkRedis = async (): Promise<boolean> => {
  if (!client.isReady) return false
  try {
    await client.ping()
    return true
  } catch {
    return false
  }
}
