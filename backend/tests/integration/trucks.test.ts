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
      .post('/api/v1/trucks')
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
      .post('/api/v1/trucks')
      .send({
        truckNumber: 'TRUCK-006',
        totalCapacity: 4,
        temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
      })
    expect(duplicate.status).toBe(422)
    expect(duplicate.body.error.code).toBe('TRUCK_NOT_ELIGIBLE')

    const invalidTemp = await request(app)
      .post('/api/v1/trucks')
      .send({
        truckNumber: 'TRUCK-BAD',
        totalCapacity: 4,
        temperatureZones: [{ minTemp: 8, maxTemp: 2 }],
      })
    expect(invalidTemp.status).toBe(400)
    expect(invalidTemp.body.error.code).toBe('VALIDATION_ERROR')

    await createBookedCargo({ truckId, reference: 'SHIP-TRUCK-UPDATE', palletCount: 6 })
    const tooSmall = await request(app).patch(`/api/v1/trucks/${truckId}`).send({ totalCapacity: 5 })
    expect(tooSmall.status).toBe(422)
    expect(tooSmall.body.error.code).toBe('TRUCK_NOT_ELIGIBLE')

    const statusChange = await request(app).patch(`/api/v1/trucks/${truckId}`).send({ status: 'IN_TRANSIT' })
    expect(statusChange.status).toBe(200)
    expect(statusChange.body.data).toMatchObject({
      status: 'IN_TRANSIT',
      totalCapacity: 10,
      allocatedPallets: 6,
      availablePallets: 4,
    })
    expect(await prisma.bookingAllocation.count({ where: { truckId, status: 'ACTIVE' } })).toBe(1)

    const list = await request(app).get('/api/v1/trucks').query({ status: 'IN_TRANSIT', search: '006' })
    expect(list.status).toBe(200)
    expect(list.body.meta.total).toBe(1)

    const filteredAudit = await request(app).get('/api/v1/audit-logs').query({ entityType: 'TRUCK', entityId: truckId })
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
      .patch(`/api/v1/trucks/${truck.id}`)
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

    const invalidLatitude = await request(app).patch(`/api/v1/trucks/${truck.id}`).send({ latitude: 91 })
    expect(invalidLatitude.status).toBe(400)
    expect(invalidLatitude.body.error.code).toBe('VALIDATION_ERROR')

    const invalidLongitude = await request(app).patch(`/api/v1/trucks/${truck.id}`).send({ longitude: -181 })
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

    const list = await request(app).get('/api/v1/trucks')
    expect(list.status).toBe(200)
    expect(list.body.data.map((truck: { truckNumber: string }) => truck.truckNumber)).toEqual([
      'TRUCK-NEW',
      'TRUCK-OLD',
    ])
  })

  it('returns filtered and paginated audit logs', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-AUDIT' })
    const auditResponse = await request(app).get('/api/v1/audit-logs').query({ limit: 1 })
    expect(auditResponse.status).toBe(200)
    expect(auditResponse.body.meta.limit).toBe(1)
    expect(auditResponse.body.data).toHaveLength(0)

    await request(app).patch(`/api/v1/trucks/${truck.id}`).send({ status: 'MAINTENANCE' })
    const after = await request(app)
      .get('/api/v1/audit-logs')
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

    const overview = await request(app).get('/api/v1/dashboard/overview')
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

  it('deletes a truck with a full transactional cascade and keeps audit entries', async () => {
    const affected = await createTestTruck({ truckNumber: 'TRUCK-DELETE-A', totalCapacity: 10 })
    const cargo = await createBookedCargo({
      truckId: affected.id,
      reference: 'SHIP-TRUCK-DELETE',
      palletCount: 4,
    })
    await createTestTruck({ truckNumber: 'TRUCK-DELETE-RESCUE', totalCapacity: 6 })
    const unrelatedTruck = await createTestTruck({ truckNumber: 'TRUCK-KEEP', totalCapacity: 8 })
    await createBookedCargo({ truckId: unrelatedTruck.id, reference: 'SHIP-KEEP', palletCount: 2 })

    const emergency = await request(app)
      .post('/api/v1/disruptions')
      .set('Idempotency-Key', 'truck-delete-emergency')
      .send({
        truckId: affected.id,
        type: 'COOLING_FAILURE',
        severity: 'CRITICAL',
        description: 'Compressor failed.',
      })
    expect(emergency.status).toBe(201)
    const plan = await request(app)
      .post(`/api/v1/disruptions/${emergency.body.data.id as string}/rescue-plans/generate`)
      .send({})
    expect(plan.status).toBe(201)
    expect(await prisma.rescuePlan.count()).toBe(1)
    expect(await prisma.rescueAllocation.count()).toBe(1)

    const auditBefore = await prisma.auditLog.count()
    const deleted = await request(app).delete(`/api/v1/trucks/${affected.id}`)
    expect(deleted.status).toBe(200)
    expect(deleted.body.data).toEqual({ id: affected.id })

    expect(await prisma.truck.findUnique({ where: { id: affected.id } })).toBeNull()
    expect(await prisma.truckTemperatureZone.count({ where: { truckId: affected.id } })).toBe(0)
    expect(await prisma.booking.findUnique({ where: { id: cargo.booking.id } })).toBeNull()
    expect(await prisma.bookingAllocation.count({ where: { truckId: affected.id } })).toBe(0)
    expect(await prisma.shipment.findUnique({ where: { id: cargo.shipment.id } })).toBeNull()
    expect(await prisma.emergency.count({ where: { truckId: affected.id } })).toBe(0)
    expect(await prisma.rescuePlan.count()).toBe(0)
    expect(await prisma.rescueAllocation.count()).toBe(0)

    expect(await prisma.truck.findUnique({ where: { id: unrelatedTruck.id } })).not.toBeNull()
    expect(await prisma.shipment.findUnique({ where: { reference: 'SHIP-KEEP' } })).not.toBeNull()
    expect(await prisma.bookingAllocation.count({ where: { truckId: unrelatedTruck.id } })).toBe(1)

    expect(await prisma.auditLog.count()).toBeGreaterThanOrEqual(auditBefore)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_DELETED', entityId: affected.id } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'EMERGENCY_CREATED' } })).toBe(1)

    const missing = await request(app).delete('/api/v1/trucks/00000000-0000-4000-8000-000000000000')
    expect(missing.status).toBe(404)
    const invalid = await request(app).delete('/api/v1/trucks/not-a-uuid')
    expect(invalid.status).toBe(400)
  })
})
