import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { createBookedCargo, createTestTruck, resetDatabase } from './helpers.js'

const app = buildApp()

describe('truck and dashboard integration', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('creates, lists, updates and audits trucks with derived capacity', async () => {
    const create = await request(app)
      .post('/api/trucks')
      .send({
        truckNumber: 'TRUCK-006',
        totalCapacity: 10,
        status: 'AVAILABLE',
        origin: 'Dhaka',
        destination: 'Chattogram',
        latitude: 23.8103,
        longitude: 90.4125,
        temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
      })
    expect(create.status).toBe(201)
    expect(create.body.data).toMatchObject({
      truckNumber: 'TRUCK-006',
      totalCapacity: 10,
      allocatedPallets: 0,
      availablePallets: 10,
    })
    const truckId = create.body.data.id as string

    const duplicate = await request(app)
      .post('/api/trucks')
      .send({
        truckNumber: 'TRUCK-006',
        totalCapacity: 4,
        temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
      })
    expect(duplicate.status).toBe(422)
    expect(duplicate.body.error.code).toBe('TRUCK_NOT_ELIGIBLE')

    const invalidTemp = await request(app)
      .post('/api/trucks')
      .send({
        truckNumber: 'TRUCK-BAD',
        totalCapacity: 4,
        temperatureZones: [{ minTemp: 8, maxTemp: 2 }],
      })
    expect(invalidTemp.status).toBe(400)
    expect(invalidTemp.body.error.code).toBe('VALIDATION_ERROR')

    await createBookedCargo({ truckId, reference: 'SHIP-TRUCK-UPDATE', palletCount: 6 })
    const tooSmall = await request(app).patch(`/api/trucks/${truckId}`).send({ totalCapacity: 5 })
    expect(tooSmall.status).toBe(422)
    expect(tooSmall.body.error.code).toBe('TRUCK_NOT_ELIGIBLE')

    const statusChange = await request(app).patch(`/api/trucks/${truckId}`).send({ status: 'IN_TRANSIT' })
    expect(statusChange.status).toBe(200)
    expect(statusChange.body.data).toMatchObject({
      status: 'IN_TRANSIT',
      totalCapacity: 10,
      allocatedPallets: 6,
      availablePallets: 4,
    })
    expect(await prisma.bookingAllocation.count({ where: { truckId, status: 'ACTIVE' } })).toBe(1)

    const list = await request(app).get('/api/trucks').query({ status: 'IN_TRANSIT', search: '006' })
    expect(list.status).toBe(200)
    expect(list.body.meta.total).toBe(1)

    const filteredAudit = await request(app).get('/api/audit-logs').query({ entityType: 'TRUCK', entityId: truckId })
    expect(filteredAudit.status).toBe(200)
    const actions = filteredAudit.body.data.map((entry: { action: string }) => entry.action)
    expect(actions).toContain('TRUCK_CREATED')
    expect(actions).toContain('TRUCK_UPDATED')
    expect(actions).toContain('TRUCK_STATUS_CHANGED')
  })

  it('clears optional route and coordinate fields with explicit null on PATCH', async () => {
    const truck = await createTestTruck({
      truckNumber: 'TRUCK-NULLABLE',
      origin: 'Dhaka',
      destination: 'Chattogram',
      latitude: 23.8103,
      longitude: 90.4125,
    })

    const cleared = await request(app)
      .patch(`/api/trucks/${truck.id}`)
      .send({ origin: null, destination: null, latitude: null, longitude: null })
    expect(cleared.status).toBe(200)
    expect(cleared.body.data).toMatchObject({
      origin: null,
      destination: null,
      latitude: null,
      longitude: null,
    })

    const stored = await prisma.truck.findUniqueOrThrow({ where: { id: truck.id } })
    expect(stored.origin).toBeNull()
    expect(stored.destination).toBeNull()
    expect(stored.latitude).toBeNull()
    expect(stored.longitude).toBeNull()

    const invalidLatitude = await request(app).patch(`/api/trucks/${truck.id}`).send({ latitude: 91 })
    expect(invalidLatitude.status).toBe(400)
    expect(invalidLatitude.body.error.code).toBe('VALIDATION_ERROR')

    const invalidLongitude = await request(app).patch(`/api/trucks/${truck.id}`).send({ longitude: -181 })
    expect(invalidLongitude.status).toBe(400)
    expect(invalidLongitude.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('lists the newest truck first', async () => {
    const older = await createTestTruck({ truckNumber: 'TRUCK-OLD' })
    const newer = await createTestTruck({ truckNumber: 'TRUCK-NEW' })
    await prisma.truck.update({
      where: { id: older.id },
      data: { createdAt: new Date('2026-01-01T00:00:00.000Z') },
    })
    await prisma.truck.update({
      where: { id: newer.id },
      data: { createdAt: new Date('2026-01-02T00:00:00.000Z') },
    })

    const list = await request(app).get('/api/trucks')
    expect(list.status).toBe(200)
    expect(list.body.data.map((truck: { truckNumber: string }) => truck.truckNumber)).toEqual([
      'TRUCK-NEW',
      'TRUCK-OLD',
    ])
  })

  it('returns filtered and paginated audit logs', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-AUDIT' })
    const auditResponse = await request(app).get('/api/audit-logs').query({ limit: 1 })
    expect(auditResponse.status).toBe(200)
    expect(auditResponse.body.meta.limit).toBe(1)
    expect(auditResponse.body.data).toHaveLength(0)

    await request(app).patch(`/api/trucks/${truck.id}`).send({ status: 'MAINTENANCE' })
    const after = await request(app)
      .get('/api/audit-logs')
      .query({ action: 'TRUCK_STATUS_CHANGED', entityId: truck.id })
    expect(after.status).toBe(200)
    expect(after.body.data).toHaveLength(1)
    expect(after.body.data[0].metadata).toMatchObject({ from: 'AVAILABLE', to: 'MAINTENANCE' })
    expect(typeof after.body.data[0].createdAt).toBe('string')
  })

  it('derives dashboard totals from trucks, active bookings and rescue reservations', async () => {
    const truckA = await createTestTruck({ truckNumber: 'TRUCK-D1', totalCapacity: 10 })
    await createTestTruck({ truckNumber: 'TRUCK-D2', totalCapacity: 6, status: 'MAINTENANCE' })
    await createBookedCargo({ truckId: truckA.id, reference: 'SHIP-DASH', palletCount: 4 })

    const overview = await request(app).get('/api/dashboard/overview')
    expect(overview.status).toBe(200)
    expect(overview.body.data).toEqual({
      totalTrucks: 2,
      availableTrucks: 1,
      activeBookings: 1,
      activeEmergencies: 0,
      pendingRescuePlans: 0,
      totalPalletCapacity: 16,
      allocatedPallets: 4,
      availablePallets: 12,
    })
  })
})
