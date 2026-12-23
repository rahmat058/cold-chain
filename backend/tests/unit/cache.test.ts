import { afterEach, describe, expect, it } from 'vitest'
import {
  buildCacheKey,
  checkCache,
  getCachedJson,
  getCacheVersion,
  invalidateCache,
  setCacheClient,
  setCachedJson,
  type CacheClient,
} from '../../src/shared/cache.js'

class FakeCacheClient implements CacheClient {
  isReady = true
  values = new Map<string, string>()
  lastTtl: number | undefined
  failGet = false
  failSet = false

  async get(key: string): Promise<string | null> {
    if (this.failGet) throw new Error('get failed')
    return this.values.get(key) ?? null
  }

  async set(key: string, value: string, options?: { EX?: number }): Promise<unknown> {
    if (this.failSet) throw new Error('set failed')
    this.lastTtl = options?.EX
    this.values.set(key, value)
    return 'OK'
  }

  async incr(key: string): Promise<number> {
    const next = Number(this.values.get(key) ?? '0') + 1
    this.values.set(key, String(next))
    return next
  }

  async ping(): Promise<string> {
    return 'PONG'
  }
}

describe('Redis cache helper', () => {
  afterEach(() => {
    setCacheClient(null)
  })

  it('builds versioned request cache keys', () => {
    expect(buildCacheKey('4', '/api/v1/trucks?page=1')).toBe('coldchain:cache:v4:http:/api/v1/trucks?page=1')
  })

  it('stores JSON with the configured TTL and reads it back', async () => {
    const client = new FakeCacheClient()
    setCacheClient(client)

    expect(await setCachedJson('cache-key', { data: { ok: true } }, 45)).toBe(true)
    expect(client.lastTtl).toBe(45)
    expect(await getCachedJson<{ data: { ok: boolean } }>('cache-key')).toEqual({ data: { ok: true } })
  })

  it('returns null for missing or corrupt cache entries', async () => {
    const client = new FakeCacheClient()
    setCacheClient(client)

    expect(await getCachedJson('missing')).toBeNull()
    client.values.set('corrupt', '{not-json')
    expect(await getCachedJson('corrupt')).toBeNull()
  })

  it('invalidates by incrementing a shared cache version', async () => {
    const client = new FakeCacheClient()
    setCacheClient(client)

    expect(await getCacheVersion()).toBe('0')
    await invalidateCache()
    expect(await getCacheVersion()).toBe('1')
    await invalidateCache()
    expect(await getCacheVersion()).toBe('2')
  })

  it('bypasses all cache operations when Redis is unavailable', async () => {
    setCacheClient(null)
    expect(await getCacheVersion()).toBeNull()
    expect(await getCachedJson('missing')).toBeNull()
    expect(await setCachedJson('key', { ok: true })).toBe(false)
    expect(await checkCache()).toBe(false)
    await expect(invalidateCache()).resolves.toBeUndefined()

    const client = new FakeCacheClient()
    client.isReady = false
    setCacheClient(client)
    expect(await getCacheVersion()).toBeNull()
    expect(await getCachedJson('missing')).toBeNull()
    expect(await setCachedJson('key', { ok: true })).toBe(false)
    expect(await checkCache()).toBe(false)
  })

  it('degrades gracefully when Redis commands fail', async () => {
    const client = new FakeCacheClient()
    setCacheClient(client)
    client.failGet = true
    client.failSet = true

    expect(await getCacheVersion()).toBeNull()
    expect(await getCachedJson('key')).toBeNull()
    expect(await setCachedJson('key', { ok: true })).toBe(false)
  })

  it('reports cache availability with ping', async () => {
    const client = new FakeCacheClient()
    setCacheClient(client)
    expect(await checkCache()).toBe(true)
  })
})
