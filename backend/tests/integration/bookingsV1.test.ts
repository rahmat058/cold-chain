import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { bookingPayload, createTestTruck, resetDatabase } from './helpers.js'

const app = buildApp()

const createHub = (code: string, name: string) =>
  prisma.hub.create({
    data: {
      code,
      name,
      region: 'Test Region',
      latitude: 23.8103,
      longitude: 90.4125,
    },
  })

describe('v1 bookings integration', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('accepts spoilageDeadline alias, resolves shipment hubs and replays across aliases', async () => {
    await createHub('HUB-DAC', 'Dhaka')
    await createHub('HUB-CGP', 'Chattogram')
    const truck = await createTestTruck({ truckNumber: 'TRUCK-V1-BOOK', totalCapacity: 10 })
    const deadline = '2026-12-30T10:00:00.000Z'
    const payload = {
      shipment: {
        reference: 'SHIP-V1-ALIAS',
        palletCount: 4,
        requiredMinTemp: -22,
        requiredMaxTemp: -18,
        origin: 'dhaka',
        destination: 'HUB-CGP',
        urgency: 'HIGH',
        spoilageDeadline: deadline,
      },
    }

    const created = await request(app).post('/api/v1/bookings').set('Idempotency-Key', 'v1-alias-key').send(payload)
    expect(created.status).toBe(201)
    const bookingId = created.body.data.bookingId as string
    expect(created.body.data.allocations[0]).toMatchObject({ truckId: truck.id, palletCount: 4 })

    const detail = await request(app).get(`/api/v1/bookings/${bookingId}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data.shipment).toMatchObject({
      reference: 'SHIP-V1-ALIAS',
      deliveryBy: deadline,
      spoilageDeadline: deadline,
      originHub: { code: 'HUB-DAC', name: 'Dhaka' },
      destinationHub: { code: 'HUB-CGP', name: 'Chattogram' },
    })

    const replay = await request(app)
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'v1-alias-key')
      .send({
        shipment: { ...payload.shipment, spoilageDeadline: undefined, deliveryBy: deadline },
      })
    expect(replay.status).toBe(201)
    expect(replay.body.data.bookingId).toBe(bookingId)
    expect(await prisma.booking.count()).toBe(1)

    const bothAliases = await request(app)
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'v1-both-aliases')
      .send({
        shipment: { ...payload.shipment, deliveryBy: deadline },
      })
    expect(bothAliases.status).toBe(400)
    expect(bothAliases.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('audits business rollbacks outside the rolled-back transaction', async () => {
    await createTestTruck({ truckNumber: 'TRUCK-V1-SMALL', totalCapacity: 2 })

    const insufficient = await request(app)
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'v1-rollback-insufficient')
      .send(bookingPayload('SHIP-V1-TOO-BIG', 3))
    expect(insufficient.status).toBe(409)
    expect(insufficient.body.error.code).toBe('INSUFFICIENT_CAPACITY')
    expect(await prisma.booking.count()).toBe(0)
    expect(await prisma.shipment.count()).toBe(0)
    expect(await prisma.idempotencyRecord.count()).toBe(0)
    const insufficientAudit = await prisma.auditLog.findMany({ where: { action: 'BOOKING_ROLLED_BACK' } })
    expect(insufficientAudit).toHaveLength(1)
    expect(insufficientAudit[0]?.metadata).toMatchObject({
      reason: 'INSUFFICIENT_CAPACITY',
      scope: 'BOOKING',
      idempotencyKey: 'v1-rollback-insufficient',
      shipmentReference: 'SHIP-V1-TOO-BIG',
      palletCount: 3,
    })

    const noTemp = await request(app)
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'v1-rollback-no-temp')
      .send(bookingPayload('SHIP-V1-NO-TEMP', 2, { requiredMinTemp: 2, requiredMaxTemp: 8 }))
    expect(noTemp.status).toBe(422)
    expect(noTemp.body.error.code).toBe('NO_TEMPERATURE_COMPATIBLE_TRUCK')
    const rolledBack = await prisma.auditLog.findMany({
      where: { action: 'BOOKING_ROLLED_BACK' },
      orderBy: { createdAt: 'asc' },
    })
    expect(rolledBack).toHaveLength(2)
    expect(rolledBack[1]?.metadata).toMatchObject({
      reason: 'NO_TEMPERATURE_COMPATIBLE_TRUCK',
      shipmentReference: 'SHIP-V1-NO-TEMP',
    })
  })

  it('releases active allocations atomically on v1 cancel and stays idempotent', async () => {
    const truckA = await createTestTruck({ truckNumber: 'TRUCK-V1-CANCEL-A', totalCapacity: 3 })
    const truckB = await createTestTruck({ truckNumber: 'TRUCK-V1-CANCEL-B', totalCapacity: 3 })

    const created = await request(app)
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'v1-cancel-key')
      .send(bookingPayload('SHIP-V1-CANCEL', 5))
    expect(created.status).toBe(201)
    expect(created.body.data.allocations).toHaveLength(2)
    const bookingId = created.body.data.bookingId as string

    const allocationByTruck = new Map<string, number>(
      (created.body.data.allocations as Array<{ truckId: string; palletCount: number }>).map((allocation) => [
        allocation.truckId,
        allocation.palletCount,
      ]),
    )
    for (const truck of [truckA, truckB]) {
      const allocatedPallets = allocationByTruck.get(truck.id)
      expect(allocatedPallets).toBeGreaterThan(0)
      if (allocatedPallets === undefined) throw new Error(`Expected a split allocation on ${truck.truckNumber}.`)
      const slotsBefore = await request(app).get(`/api/v1/trucks/${truck.id}/slots`)
      expect(slotsBefore.status).toBe(200)
      expect(slotsBefore.body.data).toMatchObject({
        totalCapacity: 3,
        allocatedPallets,
        availablePallets: 3 - allocatedPallets,
      })
      expect(
        slotsBefore.body.data.slots
          .slice(0, allocatedPallets)
          .every(
            (slot: { status: string; allocationType: string }) =>
              slot.status === 'OCCUPIED' && slot.allocationType === 'BOOKING',
          ),
      ).toBe(true)
      expect(
        slotsBefore.body.data.slots
          .slice(allocatedPallets)
          .every((slot: { status: string }) => slot.status === 'AVAILABLE'),
      ).toBe(true)
    }

    const cancel = await request(app).post(`/api/v1/bookings/${bookingId}/cancel`)
    expect(cancel.status).toBe(200)
    expect(cancel.body.data.status).toBe('CANCELLED')
    expect(cancel.body.data.allocations.every((entry: { status: string }) => entry.status === 'RELEASED')).toBe(true)

    const allocations = await prisma.bookingAllocation.findMany({ where: { bookingId } })
    expect(allocations).toHaveLength(2)
    expect(allocations.every((allocation) => allocation.status === 'RELEASED' && allocation.releasedAt !== null)).toBe(
      true,
    )
    expect(
      await prisma.auditLog.count({ where: { action: 'ALLOCATION_RELEASED', entityType: 'BOOKING_ALLOCATION' } }),
    ).toBe(2)

    const cancelAgain = await request(app).post(`/api/v1/bookings/${bookingId}/cancel`)
    expect(cancelAgain.status).toBe(200)
    expect(cancelAgain.body.data.status).toBe('CANCELLED')

    for (const truck of [truckA, truckB]) {
      const slotsAfter = await request(app).get(`/api/v1/trucks/${truck.id}/slots`)
      expect(slotsAfter.status).toBe(200)
      expect(slotsAfter.body.data).toMatchObject({ allocatedPallets: 0, availablePallets: 3 })
      expect(slotsAfter.body.data.slots.every((slot: { status: string }) => slot.status === 'AVAILABLE')).toBe(true)
    }

    const truckAAfter = await prisma.truck.findUniqueOrThrow({ where: { id: truckA.id } })
    const truckBAfter = await prisma.truck.findUniqueOrThrow({ where: { id: truckB.id } })
    expect(truckAAfter.totalCapacity).toBe(3)
    expect(truckBAfter.totalCapacity).toBe(3)
  })
})
