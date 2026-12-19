import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { bookingPayload, createBookedCargo, createTestTruck, resetDatabase } from './helpers.js'

const app = buildApp()

describe('booking engine integration', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('splits a shipment deterministically across trucks and derives capacity from active allocations', async () => {
    const truckA = await createTestTruck({ truckNumber: 'TRUCK-A', totalCapacity: 4 })
    const truckB = await createTestTruck({ truckNumber: 'TRUCK-B', totalCapacity: 3 })

    const res = await request(app)
      .post('/api/bookings')
      .set('Idempotency-Key', 'split-key-1')
      .send(bookingPayload('SHIP-SPLIT-1', 6))

    expect(res.status).toBe(201)
    expect(res.body.data.status).toBe('CONFIRMED')
    expect(res.body.data.totalAllocated).toBe(6)
    expect(res.body.data.allocations).toHaveLength(2)
    const byTruck = new Map<string, number>(
      res.body.data.allocations.map((allocation: { truckId: string; palletCount: number }) => [
        allocation.truckId,
        allocation.palletCount,
      ]),
    )
    expect(byTruck.get(truckA.id)).toBe(4)
    expect(byTruck.get(truckB.id)).toBe(2)

    const truckList = await request(app).get('/api/trucks')
    expect(truckList.status).toBe(200)
    expect(truckList.body.meta).toEqual({ page: 1, limit: 20, total: 2 })
    const trucks = new Map<string, { allocatedPallets: number; availablePallets: number }>(
      truckList.body.data.map((truck: { id: string; allocatedPallets: number; availablePallets: number }) => [
        truck.id,
        truck,
      ]),
    )
    expect(trucks.get(truckA.id)).toMatchObject({ allocatedPallets: 4, availablePallets: 0 })
    expect(trucks.get(truckB.id)).toMatchObject({ allocatedPallets: 2, availablePallets: 1 })

    const bookingId = res.body.data.bookingId as string
    const detail = await request(app).get(`/api/bookings/${bookingId}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data.shipment.reference).toBe('SHIP-SPLIT-1')
    expect(detail.body.data.allocations).toHaveLength(2)

    const filtered = await request(app).get('/api/bookings').query({ shipmentReference: 'SHIP-SPLIT' })
    expect(filtered.status).toBe(200)
    expect(filtered.body.meta.total).toBe(1)

    const audit = await request(app).get('/api/audit-logs').query({ entityType: 'BOOKING' })
    expect(audit.status).toBe(200)
    expect(audit.body.data.some((entry: { action: string }) => entry.action === 'BOOKING_CREATED')).toBe(true)

    const overview = await request(app).get('/api/dashboard/overview')
    expect(overview.status).toBe(200)
    expect(overview.body.data).toMatchObject({
      totalTrucks: 2,
      availableTrucks: 2,
      activeBookings: 1,
      totalPalletCapacity: 7,
      allocatedPallets: 6,
      availablePallets: 1,
    })

    const cancel = await request(app).post(`/api/bookings/${bookingId}/cancel`)
    expect(cancel.status).toBe(200)
    expect(cancel.body.data.status).toBe('CANCELLED')
    expect(
      cancel.body.data.allocations.every((allocation: { status: string }) => allocation.status === 'RELEASED'),
    ).toBe(true)

    const cancelAgain = await request(app).post(`/api/bookings/${bookingId}/cancel`)
    expect(cancelAgain.status).toBe(200)
    expect(cancelAgain.body.data.status).toBe('CANCELLED')

    const truckAfterCancel = await request(app).get(`/api/trucks/${truckA.id}`)
    expect(truckAfterCancel.body.data).toMatchObject({ allocatedPallets: 0, availablePallets: 4 })
    const releaseAudit = await request(app).get('/api/audit-logs').query({ action: 'ALLOCATION_RELEASED' })
    expect(releaseAudit.body.data).toHaveLength(2)
  })

  it('rolls back an insufficient booking with no partial rows', async () => {
    await createTestTruck({ truckNumber: 'TRUCK-SMALL', totalCapacity: 2 })

    const res = await request(app)
      .post('/api/bookings')
      .set('Idempotency-Key', 'insufficient-key')
      .send(bookingPayload('SHIP-TOO-BIG', 3))

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('INSUFFICIENT_CAPACITY')
    expect(await prisma.booking.count()).toBe(0)
    expect(await prisma.bookingAllocation.count()).toBe(0)
    expect(await prisma.shipment.count()).toBe(0)
    expect(await prisma.idempotencyRecord.count()).toBe(0)
  })

  it('rolls back a split booking when an allocation insert fails mid-transaction', async () => {
    await createTestTruck({ truckNumber: 'TRUCK-ROLLBACK-A', totalCapacity: 4 })
    const truckB = await createTestTruck({ truckNumber: 'TRUCK-ROLLBACK-B', totalCapacity: 3 })

    await prisma.$executeRawUnsafe(`
      CREATE OR REPLACE FUNCTION test_fail_split_allocation() RETURNS trigger AS $$
      BEGIN
        IF NEW."truckId" = '${truckB.id}'::uuid THEN
          RAISE EXCEPTION 'forced allocation failure';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `)
    await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS test_fail_split_allocation_trigger ON "BookingAllocation"`)
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER test_fail_split_allocation_trigger
      BEFORE INSERT ON "BookingAllocation"
      FOR EACH ROW EXECUTE FUNCTION test_fail_split_allocation();
    `)

    try {
      const res = await request(app)
        .post('/api/bookings')
        .set('Idempotency-Key', 'forced-rollback-key')
        .send(bookingPayload('SHIP-FORCED-ROLLBACK', 6))

      expect(res.status).toBe(500)
      expect(res.body.error.code).toBe('INTERNAL_ERROR')
      expect(await prisma.booking.count()).toBe(0)
      expect(await prisma.bookingAllocation.count()).toBe(0)
      expect(await prisma.shipment.count()).toBe(0)
      expect(await prisma.idempotencyRecord.count()).toBe(0)
      expect(await prisma.auditLog.count()).toBe(0)
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS test_fail_split_allocation_trigger ON "BookingAllocation"`)
      await prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS test_fail_split_allocation()`)
    }
  })

  it('rejects an Idempotency-Key longer than 200 characters and accepts the boundary length', async () => {
    await createTestTruck({ truckNumber: 'TRUCK-KEY-LIMIT', totalCapacity: 4 })

    const tooLong = await request(app)
      .post('/api/bookings')
      .set('Idempotency-Key', 'k'.repeat(201))
      .send(bookingPayload('SHIP-KEY-TOO-LONG', 2))
    expect(tooLong.status).toBe(400)
    expect(tooLong.body.error.code).toBe('VALIDATION_ERROR')
    expect(await prisma.booking.count()).toBe(0)

    const boundary = await request(app)
      .post('/api/bookings')
      .set('Idempotency-Key', 'k'.repeat(200))
      .send(bookingPayload('SHIP-KEY-BOUNDARY', 2))
    expect(boundary.status).toBe(201)
    expect(await prisma.booking.count()).toBe(1)
  })

  it('rejects a shipment with no temperature-compatible truck', async () => {
    await createTestTruck({
      truckNumber: 'TRUCK-CHILLED',
      temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
    })

    const res = await request(app)
      .post('/api/bookings')
      .set('Idempotency-Key', 'no-temp-key')
      .send(bookingPayload('SHIP-FROZEN', 2))

    expect(res.status).toBe(422)
    expect(res.body.error.code).toBe('NO_TEMPERATURE_COMPATIBLE_TRUCK')
    expect(await prisma.booking.count()).toBe(0)
  })

  it('rejects a second active booking for the same shipment reference', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-DUP', totalCapacity: 10 })
    await createBookedCargo({ truckId: truck.id, reference: 'SHIP-DUP', palletCount: 2 })

    const res = await request(app)
      .post('/api/bookings')
      .set('Idempotency-Key', 'dup-shipment-key')
      .send(bookingPayload('SHIP-DUP', 2))

    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('SHIPMENT_ALREADY_BOOKED')
    expect(await prisma.booking.count()).toBe(1)
  })

  it('replays same-key same-payload bookings and rejects key reuse with a different payload', async () => {
    await createTestTruck({ truckNumber: 'TRUCK-IDEM', totalCapacity: 10 })
    const payload = bookingPayload('SHIP-IDEM-1', 4)

    const first = await request(app).post('/api/bookings').set('Idempotency-Key', 'idem-key-1').send(payload)
    const second = await request(app).post('/api/bookings').set('Idempotency-Key', 'idem-key-1').send(payload)
    expect(first.status).toBe(201)
    expect(second.status).toBe(201)
    expect(second.body.data.bookingId).toBe(first.body.data.bookingId)
    expect(await prisma.booking.count()).toBe(1)
    expect(await prisma.shipment.count()).toBe(1)
    expect(await prisma.bookingAllocation.count()).toBe(1)

    const misuse = await request(app)
      .post('/api/bookings')
      .set('Idempotency-Key', 'idem-key-1')
      .send(bookingPayload('SHIP-IDEM-1', 5))
    expect(misuse.status).toBe(409)
    expect(misuse.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED')
    expect(await prisma.booking.count()).toBe(1)

    const conflictAudit = await prisma.auditLog.findMany({ where: { action: 'IDEMPOTENCY_CONFLICT' } })
    expect(conflictAudit).toHaveLength(1)
  })

  it('creates at most one booking for concurrent same-key requests', async () => {
    await createTestTruck({ truckNumber: 'TRUCK-CONCURRENT-KEY', totalCapacity: 10 })
    const payload = bookingPayload('SHIP-CONCURRENT-KEY', 4)

    const [first, second] = await Promise.all([
      request(app).post('/api/bookings').set('Idempotency-Key', 'same-key-race').send(payload),
      request(app).post('/api/bookings').set('Idempotency-Key', 'same-key-race').send(payload),
    ])

    expect([first.status, second.status]).toEqual([201, 201])
    expect(first.body.data.bookingId).toBe(second.body.data.bookingId)
    expect(await prisma.booking.count()).toBe(1)
    expect(await prisma.bookingAllocation.count()).toBe(1)
  })

  it('allows exactly one concurrent booking to take the last capacity slots', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-LAST-SLOT', totalCapacity: 10 })
    await createBookedCargo({ truckId: truck.id, reference: 'SHIP-SEED-ACTIVE', palletCount: 8 })

    const [first, second] = await Promise.all([
      request(app).post('/api/bookings').set('Idempotency-Key', 'last-slot-a').send(bookingPayload('SHIP-LAST-A', 2)),
      request(app).post('/api/bookings').set('Idempotency-Key', 'last-slot-b').send(bookingPayload('SHIP-LAST-B', 2)),
    ])

    const statuses = [first.status, second.status].sort((a, b) => a - b)
    expect(statuses).toEqual([201, 409])
    const failed = first.status === 409 ? first : second
    expect(failed.body.error.code).toBe('INSUFFICIENT_CAPACITY')

    const activeAllocations = await prisma.bookingAllocation.aggregate({
      _sum: { palletCount: true },
      where: { truckId: truck.id, status: 'ACTIVE' },
    })
    expect(activeAllocations._sum.palletCount).toBe(10)
    expect(await prisma.booking.count()).toBe(2)
  })
})
