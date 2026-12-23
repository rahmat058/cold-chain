import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { setCacheClient, type CacheClient } from '../../src/shared/cache.js'
import { createTestTruck, resetDatabase } from './helpers.js'

class FakeRedisCacheClient implements CacheClient {
  isReady = true
  values = new Map<string, string>()

  async get(key: string): Promise<string | null> {
    return this.values.get(key) ?? null
  }

  async set(key: string, value: string): Promise<unknown> {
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

const app = buildApp()

describe('Redis response caching integration', () => {
  let cacheClient: FakeRedisCacheClient

  beforeEach(async () => {
    await resetDatabase()
    cacheClient = new FakeRedisCacheClient()
    setCacheClient(cacheClient)
  })

  afterEach(() => {
    setCacheClient(null)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('caches 200 GET responses and invalidates them on successful mutations', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-CACHE', totalCapacity: 10 })

    const first = await request(app).get('/api/v1/trucks')
    expect(first.status).toBe(200)
    expect(first.headers['x-cache']).toBe('MISS')
    expect(first.headers['cache-control']).toBe('no-store')

    const second = await request(app).get('/api/v1/trucks')
    expect(second.status).toBe(200)
    expect(second.headers['x-cache']).toBe('HIT')
    expect(second.body).toEqual(first.body)

    const update = await request(app).patch(`/api/v1/trucks/${truck.id}`).send({ status: 'MAINTENANCE' })
    expect(update.status).toBe(200)

    const afterMutation = await request(app).get('/api/v1/trucks')
    expect(afterMutation.status).toBe(200)
    expect(afterMutation.headers['x-cache']).toBe('MISS')
    expect(afterMutation.body.data[0].status).toBe('MAINTENANCE')

    const afterMutationCached = await request(app).get('/api/v1/trucks')
    expect(afterMutationCached.headers['x-cache']).toBe('HIT')
    expect(cacheClient.values.get('coldchain:cache:version')).toBeDefined()
  })

  it('does not cache validation errors and does not invalidate on failed mutations', async () => {
    const versionBefore = cacheClient.values.get('coldchain:cache:version') ?? '0'

    const invalidGet = await request(app).get('/api/v1/trucks/not-a-uuid')
    expect(invalidGet.status).toBe(400)
    expect(invalidGet.headers['x-cache']).toBe('MISS')

    const invalidGetAgain = await request(app).get('/api/v1/trucks/not-a-uuid')
    expect(invalidGetAgain.status).toBe(400)
    expect(invalidGetAgain.headers['x-cache']).toBe('MISS')

    const invalidMutation = await request(app)
      .post('/api/v1/trucks')
      .send({ truckNumber: 'TRUCK-BAD', totalCapacity: 0, temperatureZones: [{ minTemp: 2, maxTemp: 8 }] })
    expect(invalidMutation.status).toBe(400)
    expect(cacheClient.values.get('coldchain:cache:version') ?? '0').toBe(versionBefore)
  })

  it('bypasses Redis when no cache client is available', async () => {
    setCacheClient(null)
    const res = await request(app).get('/api/v1/trucks')
    expect(res.status).toBe(200)
    expect(res.headers['x-cache']).toBe('BYPASS')
  })
})
