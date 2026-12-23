import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { createBookedCargo, createTestTruck, resetDatabase } from './helpers.js'

const app = buildApp()

describe('global search integration', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('searches trucks, bookings, emergencies, rescue plans and locations case-insensitively', async () => {
    const truck = await createTestTruck({
      truckNumber: 'TRUCK-ALPHA',
      origin: 'Dhaka',
      destination: 'Sylhet',
    })
    await createTestTruck({
      truckNumber: 'TRUCK-BETA',
      origin: 'Khulna',
      destination: 'Rajshahi',
    })
    await createBookedCargo({
      truckId: truck.id,
      reference: 'SHIP-FROZEN-ALPHA',
      palletCount: 4,
      origin: 'Dhaka',
      destination: 'Sylhet',
    })
    const emergency = await request(app)
      .post('/api/v1/disruptions')
      .set('Idempotency-Key', 'search-emergency-alpha')
      .send({
        truckId: truck.id,
        type: 'COOLING_FAILURE',
        severity: 'CRITICAL',
        description: 'Alpha compressor failed.',
      })
    expect(emergency.status).toBe(201)
    const plan = await request(app)
      .post(`/api/v1/disruptions/${emergency.body.data.id as string}/rescue-plans/generate`)
      .send({})
    expect(plan.status).toBe(201)

    const caseInsensitive = await request(app).get('/api/v1/search').query({ q: 'trUcK-alPhA' })
    expect(caseInsensitive.status).toBe(200)
    expect(caseInsensitive.body.data.query).toBe('trUcK-alPhA')
    const entityTypes = caseInsensitive.body.data.results.map((entry: { entityType: string }) => entry.entityType)
    expect(entityTypes).toEqual(expect.arrayContaining(['TRUCK', 'EMERGENCY', 'RESCUE_PLAN']))
    expect(caseInsensitive.body.data.results).toContainEqual(
      expect.objectContaining({
        entityType: 'TRUCK',
        id: truck.id,
        title: 'TRUCK-ALPHA',
        reference: 'TRUCK-ALPHA',
      }),
    )

    const bookingSearch = await request(app).get('/api/v1/search').query({ q: 'ship-frozen-alpha' })
    expect(bookingSearch.status).toBe(200)
    expect(bookingSearch.body.data.results).toContainEqual(
      expect.objectContaining({
        entityType: 'BOOKING',
        title: 'SHIP-FROZEN-ALPHA',
        reference: 'SHIP-FROZEN-ALPHA',
      }),
    )

    const locationSearch = await request(app).get('/api/v1/search').query({ q: 'dhaka' })
    expect(locationSearch.status).toBe(200)
    const locationResults = locationSearch.body.data.results.filter(
      (entry: { entityType: string }) => entry.entityType === 'LOCATION',
    )
    expect(locationResults).toEqual([
      expect.objectContaining({ entityType: 'LOCATION', title: 'Dhaka', reference: 'Dhaka' }),
    ])
    expect(locationSearch.body.data.results.some((entry: { entityType: string }) => entry.entityType === 'TRUCK')).toBe(
      true,
    )
    expect(
      locationSearch.body.data.results.some((entry: { entityType: string }) => entry.entityType === 'BOOKING'),
    ).toBe(true)
  })

  it('returns an empty result for no matches and validates the query', async () => {
    await createTestTruck({ truckNumber: 'TRUCK-ONLY' })

    const empty = await request(app).get('/api/v1/search').query({ q: 'nothing-matches-this' })
    expect(empty.status).toBe(200)
    expect(empty.body.data).toEqual({ query: 'nothing-matches-this', results: [] })

    const missing = await request(app).get('/api/v1/search')
    expect(missing.status).toBe(400)
    expect(missing.body.error.code).toBe('VALIDATION_ERROR')

    const blank = await request(app).get('/api/v1/search').query({ q: '   ' })
    expect(blank.status).toBe(400)

    const tooLong = await request(app)
      .get('/api/v1/search')
      .query({ q: 'a'.repeat(101) })
    expect(tooLong.status).toBe(400)

    const unknown = await request(app).get('/api/v1/search').query({ q: 'TRUCK', limit: 10 })
    expect(unknown.status).toBe(400)
  })

  it('caps each entity group deterministically', async () => {
    for (let index = 1; index <= 7; index += 1) {
      await createTestTruck({
        truckNumber: `TRUCK-CAP-${String(index)}`,
        origin: 'Khulna',
        destination: 'Rajshahi',
      })
    }

    const response = await request(app).get('/api/v1/search').query({ q: 'TRUCK-CAP' })
    expect(response.status).toBe(200)
    const trucks = response.body.data.results.filter((entry: { entityType: string }) => entry.entityType === 'TRUCK')
    expect(trucks).toHaveLength(5)
    expect(trucks.map((entry: { title: string }) => entry.title)).toEqual([
      'TRUCK-CAP-1',
      'TRUCK-CAP-2',
      'TRUCK-CAP-3',
      'TRUCK-CAP-4',
      'TRUCK-CAP-5',
    ])
  })
})
