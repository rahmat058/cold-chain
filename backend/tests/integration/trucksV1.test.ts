import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { createBookedCargo, createTestTruck, resetDatabase } from './helpers.js'

const app = buildApp()

const createHub = (code: string, name: string, region: string) =>
  prisma.hub.create({
    data: {
      code,
      name,
      region,
      latitude: 23.8103,
      longitude: 90.4125,
    },
  })

describe('v1 trucks, hubs, versions and derived slots', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('exposes version, resolved hubs and temperature bounds and enforces expectedVersion', async () => {
    await createHub('HUB-DAC', 'Dhaka', 'Dhaka Division')
    await createHub('HUB-CGP', 'Chattogram', 'Chattogram Division')
    await createHub('HUB-ZYL', 'Sylhet', 'Sylhet Division')

    const created = await request(app)
      .post('/api/v1/trucks')
      .send({
        truckNumber: 'TRUCK-V1-1',
        totalCapacity: 8,
        origin: 'hub-dac',
        destination: 'Chattogram',
        latitude: 23.8103,
        longitude: 90.4125,
        temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
      })
    expect(created.status).toBe(201)
    expect(created.body.data).toMatchObject({
      version: 1,
      totalCapacity: 8,
      temperatureBounds: { minTemp: -25, maxTemp: -15 },
      originHub: { code: 'HUB-DAC', name: 'Dhaka' },
      destinationHub: { code: 'HUB-CGP', name: 'Chattogram' },
    })
    const truckId = created.body.data.id as string

    const updated = await request(app)
      .patch(`/api/v1/trucks/${truckId}`)
      .send({ expectedVersion: 1, destination: 'Sylhet', status: 'IN_TRANSIT' })
    expect(updated.status).toBe(200)
    expect(updated.body.data).toMatchObject({
      version: 2,
      status: 'IN_TRANSIT',
      destination: 'Sylhet',
      destinationHub: { code: 'HUB-ZYL', name: 'Sylhet' },
    })

    const stale = await request(app)
      .patch(`/api/v1/trucks/${truckId}`)
      .send({ expectedVersion: 1, status: 'MAINTENANCE' })
    expect(stale.status).toBe(409)
    expect(stale.body.error.code).toBe('TRUCK_VERSION_CONFLICT')
    expect(stale.body.error.details).toMatchObject({ expectedVersion: 1, currentVersion: 2 })

    const stored = await prisma.truck.findUniqueOrThrow({ where: { id: truckId } })
    expect(stored.status).toBe('IN_TRANSIT')
    expect(stored.version).toBe(2)

    const current = await request(app)
      .patch(`/api/v1/trucks/${truckId}`)
      .send({ expectedVersion: 2, status: 'AVAILABLE' })
    expect(current.status).toBe(200)
    expect(current.body.data.version).toBe(3)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED', entityId: truckId } })).toBe(2)

    const delay = await request(app).post('/api/v1/disruptions').set('Idempotency-Key', `delay-${randomUUID()}`).send({
      truckId,
      type: 'DELAY',
      severity: 'LOW',
      description: 'Traffic delay reported by driver.',
    })
    expect(delay.status).toBe(201)
    const afterDelay = await prisma.truck.findUniqueOrThrow({ where: { id: truckId } })
    expect(afterDelay.status).toBe('AVAILABLE')
    expect(afterDelay.version).toBe(3)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED', entityId: truckId } })).toBe(2)

    const breakdown = await request(app)
      .post('/api/v1/disruptions')
      .set('Idempotency-Key', `breakdown-${randomUUID()}`)
      .send({
        truckId,
        type: 'BREAKDOWN',
        severity: 'CRITICAL',
        description: 'Engine failure reported.',
      })
    expect(breakdown.status).toBe(201)
    const afterBreakdown = await prisma.truck.findUniqueOrThrow({ where: { id: truckId } })
    expect(afterBreakdown.status).toBe('OUT_OF_SERVICE')
    expect(afterBreakdown.version).toBe(4)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED', entityId: truckId } })).toBe(3)
  })

  it('projects derived slots from active booking allocations and clears them after cancellation', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-SLOTS', totalCapacity: 5 })
    const cargo = await createBookedCargo({
      truckId: truck.id,
      reference: 'SHIP-SLOTS',
      palletCount: 2,
    })

    const slots = await request(app).get(`/api/v1/trucks/${truck.id}/slots`)
    expect(slots.status).toBe(200)
    expect(slots.body.data).toMatchObject({
      truckId: truck.id,
      totalCapacity: 5,
      allocatedPallets: 2,
      availablePallets: 3,
    })
    expect(slots.body.data.slots).toHaveLength(5)
    expect(slots.body.data.slots.slice(0, 2)).toEqual([
      {
        id: `${truck.id}:1`,
        slotNumber: 1,
        status: 'OCCUPIED',
        shipmentId: cargo.shipment.id,
        shipmentReference: 'SHIP-SLOTS',
        allocationId: cargo.allocation.id,
        allocationType: 'BOOKING',
      },
      {
        id: `${truck.id}:2`,
        slotNumber: 2,
        status: 'OCCUPIED',
        shipmentId: cargo.shipment.id,
        shipmentReference: 'SHIP-SLOTS',
        allocationId: cargo.allocation.id,
        allocationType: 'BOOKING',
      },
    ])
    expect(slots.body.data.slots.slice(2)).toEqual(
      [3, 4, 5].map((slotNumber) => ({
        id: `${truck.id}:${slotNumber}`,
        slotNumber,
        status: 'AVAILABLE',
        shipmentId: null,
        shipmentReference: null,
        allocationId: null,
        allocationType: null,
      })),
    )

    const cancel = await request(app).post(`/api/v1/bookings/${cargo.booking.id}/cancel`)
    expect(cancel.status).toBe(200)
    expect(cancel.body.data.status).toBe('CANCELLED')

    const afterCancel = await request(app).get(`/api/v1/trucks/${truck.id}/slots`)
    expect(afterCancel.status).toBe(200)
    expect(afterCancel.body.data).toMatchObject({ allocatedPallets: 0, availablePallets: 5 })
    expect(afterCancel.body.data.slots.every((slot: { status: string }) => slot.status === 'AVAILABLE')).toBe(true)
  })

  it('projects RESERVED slots from active rescue allocations after v1 approval', async () => {
    const affected = await createTestTruck({ truckNumber: 'TRUCK-SLOT-AFFECTED', totalCapacity: 10 })
    await createBookedCargo({
      truckId: affected.id,
      reference: 'SHIP-SLOT-AFFECTED',
      palletCount: 4,
    })
    const rescue = await createTestTruck({
      truckNumber: 'TRUCK-SLOT-RESCUE',
      totalCapacity: 6,
      latitude: 23.82,
      longitude: 90.42,
    })
    const emergency = await request(app).post('/api/v1/disruptions').set('Idempotency-Key', 'slots-emergency').send({
      truckId: affected.id,
      type: 'COOLING_FAILURE',
      severity: 'CRITICAL',
      description: 'Compressor stopped.',
    })
    expect(emergency.status).toBe(201)
    const disruptionId = emergency.body.data.id as string
    const plan = await request(app).post(`/api/v1/disruptions/${disruptionId}/rescue-plans/generate`).send({})
    expect(plan.status).toBe(201)
    const planId = plan.body.data.rescuePlanId as string
    const approve = await request(app)
      .post(`/api/v1/rescue-plans/${planId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-slots' })
    expect(approve.status).toBe(200)

    const rescueSlots = await request(app).get(`/api/v1/trucks/${rescue.id}/slots`)
    expect(rescueSlots.status).toBe(200)
    expect(rescueSlots.body.data).toMatchObject({
      totalCapacity: 6,
      allocatedPallets: 4,
      availablePallets: 2,
    })
    expect(
      rescueSlots.body.data.slots.slice(0, 4).every((slot: { status: string }) => slot.status === 'RESERVED'),
    ).toBe(true)
    expect(rescueSlots.body.data.slots[0]).toMatchObject({
      status: 'RESERVED',
      shipmentReference: 'SHIP-SLOT-AFFECTED',
      allocationType: 'RESCUE',
    })
    expect(rescueSlots.body.data.slots.slice(4).every((slot: { status: string }) => slot.status === 'AVAILABLE')).toBe(
      true,
    )

    const affectedSlots = await request(app).get(`/api/v1/trucks/${affected.id}/slots`)
    expect(affectedSlots.body.data).toMatchObject({ allocatedPallets: 0, availablePallets: 10 })

    const missing = await request(app).get('/api/v1/trucks/00000000-0000-4000-8000-000000000000/slots')
    expect(missing.status).toBe(404)
    const invalid = await request(app).get('/api/v1/trucks/not-a-uuid/slots')
    expect(invalid.status).toBe(400)
  })
})
