import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { createBookedCargo, createTestTruck, resetDatabase } from './helpers.js'

const app = buildApp()

const telemetryPayload = (observedTemp: number, overrides: Partial<{ recordedAt: string; source: string }> = {}) => ({
  observedTemp,
  recordedAt: overrides.recordedAt ?? '2026-12-17T10:00:00.000Z',
  source: overrides.source ?? 'sensor-a',
})

const postTelemetry = (truckId: string, body: Record<string, unknown>, key?: string) => {
  const req = request(app).post(`/api/v1/trucks/${truckId}/telemetry`)
  if (key !== undefined) req.set('Idempotency-Key', key)
  return req.send(body)
}

const setupTelemetryTruck = async (overrides: { truckNumber?: string; reference?: string } = {}) => {
  const truck = await createTestTruck({
    truckNumber: overrides.truckNumber ?? 'TRUCK-TELEM',
    totalCapacity: 10,
    status: 'AVAILABLE',
    temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  })
  const cargo = await createBookedCargo({
    truckId: truck.id,
    reference: overrides.reference ?? 'SHIP-TELEM',
    palletCount: 4,
  })
  return { truck, cargo }
}

describe('telemetry ingestion integration', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('requires an Idempotency-Key header and rolls back when the truck is missing', async () => {
    const { truck } = await setupTelemetryTruck()
    const missingKey = await postTelemetry(truck.id, telemetryPayload(-20))
    expect(missingKey.status).toBe(400)
    expect(missingKey.body.error.code).toBe('IDEMPOTENCY_KEY_REQUIRED')
    expect(await prisma.telemetryReading.count()).toBe(0)
    expect(await prisma.idempotencyRecord.count()).toBe(0)

    const missingTruck = await postTelemetry(
      '00000000-0000-4000-8000-000000000000',
      telemetryPayload(-20),
      'telemetry-missing-truck',
    )
    expect(missingTruck.status).toBe(404)
    expect(missingTruck.body.error.code).toBe('NOT_FOUND')
    expect(await prisma.telemetryReading.count()).toBe(0)
    expect(await prisma.idempotencyRecord.count()).toBe(0)
  })

  it('persists a non-breach reading with audit only and leaves truck status/version unchanged', async () => {
    const { truck, cargo } = await setupTelemetryTruck()
    const response = await postTelemetry(truck.id, telemetryPayload(-20), 'telemetry-non-breach')
    expect(response.status).toBe(201)
    expect(response.body.data).toMatchObject({
      truckId: truck.id,
      observedTemp: -20,
      recordedAt: '2026-12-17T10:00:00.000Z',
      breach: false,
      severity: null,
      truckStatus: 'AVAILABLE',
      disruption: null,
      affectedShipments: [],
    })
    expect(typeof response.body.data.telemetryId).toBe('string')

    const reading = await prisma.telemetryReading.findUniqueOrThrow({
      where: { id: response.body.data.telemetryId as string },
    })
    expect(reading).toMatchObject({ truckId: truck.id, source: 'sensor-a', breach: false, emergencyId: null })
    expect(reading.observedTemp.toNumber()).toBe(-20)
    expect(reading.recordedAt.toISOString()).toBe('2026-12-17T10:00:00.000Z')

    const storedTruck = await prisma.truck.findUniqueOrThrow({ where: { id: truck.id } })
    expect(storedTruck.status).toBe('AVAILABLE')
    expect(storedTruck.version).toBe(1)
    expect(await prisma.emergency.count()).toBe(0)
    expect(await prisma.auditLog.count({ where: { action: 'EMERGENCY_CREATED' } })).toBe(0)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED' } })).toBe(0)
    const telemetryAudit = await prisma.auditLog.findMany({ where: { action: 'TRUCK_TELEMETRY_RECORDED' } })
    expect(telemetryAudit).toHaveLength(1)
    expect(telemetryAudit[0]?.metadata).toMatchObject({
      truckId: truck.id,
      observedTemp: -20,
      breach: false,
      severity: null,
      emergencyId: null,
      affectedPallets: 0,
    })

    const idempotency = await prisma.idempotencyRecord.findUniqueOrThrow({
      where: { scope_key: { scope: 'TELEMETRY', key: 'telemetry-non-breach' } },
    })
    expect(idempotency.status).toBe('COMPLETED')
    expect(idempotency.statusCode).toBe(201)
    expect(idempotency.expiresAt).toBeInstanceOf(Date)
    expect(idempotency.expiresAt?.getTime() ?? 0).toBeGreaterThan(Date.now())
    expect(cargo.shipment.reference).toBe('SHIP-TELEM')
  })

  it('creates a breach disruption with severity, audits, replay, reuse and expiry reset', async () => {
    const { truck, cargo } = await setupTelemetryTruck()
    const breachPayload = telemetryPayload(-5, { recordedAt: '2026-12-17T10:05:00.000Z' })
    const key = 'telemetry-breach-key'

    const first = await postTelemetry(truck.id, breachPayload, key)
    expect(first.status).toBe(201)
    const data = first.body.data
    expect(data).toMatchObject({
      truckId: truck.id,
      observedTemp: -5,
      recordedAt: '2026-12-17T10:05:00.000Z',
      breach: true,
      severity: 'CRITICAL',
      truckStatus: 'MAINTENANCE',
      affectedShipments: [
        {
          shipmentId: cargo.shipment.id,
          shipmentReference: 'SHIP-TELEM',
          affectedPallets: 4,
          requiredMinTemp: -22,
          requiredMaxTemp: -18,
        },
      ],
    })
    expect(data.disruption).toMatchObject({
      truckId: truck.id,
      truckNumber: 'TRUCK-TELEM',
      type: 'TEMPERATURE_BREACH',
      severity: 'CRITICAL',
      status: 'DETECTED',
    })
    expect(data.disruption.id).toBeTruthy()

    const reading = await prisma.telemetryReading.findUniqueOrThrow({
      where: { id: data.telemetryId as string },
    })
    expect(reading.breach).toBe(true)
    expect(reading.emergencyId).toBe(data.disruption.id as string)

    const storedTruck = await prisma.truck.findUniqueOrThrow({ where: { id: truck.id } })
    expect(storedTruck.status).toBe('MAINTENANCE')
    expect(storedTruck.version).toBe(2)
    expect(await prisma.emergency.count({ where: { type: 'TEMPERATURE_BREACH' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'EMERGENCY_CREATED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_TELEMETRY_RECORDED' } })).toBe(1)

    const replay = await postTelemetry(truck.id, breachPayload, key)
    expect(replay.status).toBe(201)
    expect(replay.body.data).toEqual(data)
    expect(await prisma.telemetryReading.count()).toBe(1)
    expect(await prisma.emergency.count()).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'EMERGENCY_CREATED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_TELEMETRY_RECORDED' } })).toBe(1)

    const misuse = await postTelemetry(truck.id, telemetryPayload(-6, { recordedAt: '2026-12-17T10:05:00.000Z' }), key)
    expect(misuse.status).toBe(409)
    expect(misuse.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED')
    const conflicts = await prisma.auditLog.findMany({ where: { action: 'IDEMPOTENCY_CONFLICT', entityId: key } })
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0]?.metadata).toMatchObject({ reason: 'IDEMPOTENCY_KEY_REUSED', scope: 'TELEMETRY' })
    expect(await prisma.telemetryReading.count()).toBe(1)

    const repeated = await postTelemetry(
      truck.id,
      telemetryPayload(-4, { recordedAt: '2026-12-17T10:10:00.000Z' }),
      'telemetry-breach-repeat',
    )
    expect(repeated.status).toBe(201)
    expect(repeated.body.data.breach).toBe(true)
    expect(repeated.body.data.disruption.id).toBe(data.disruption.id)
    expect(await prisma.emergency.count()).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'EMERGENCY_CREATED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_TELEMETRY_RECORDED' } })).toBe(2)
    const readings = await prisma.telemetryReading.findMany({ orderBy: { recordedAt: 'asc' } })
    expect(readings).toHaveLength(2)
    expect(readings.every((entry) => entry.emergencyId === (data.disruption.id as string))).toBe(true)
    const truckAfterReuse = await prisma.truck.findUniqueOrThrow({ where: { id: truck.id } })
    expect(truckAfterReuse.version).toBe(2)

    const beforeExpiryRecord = await prisma.idempotencyRecord.findUniqueOrThrow({
      where: { scope_key: { scope: 'TELEMETRY', key } },
    })
    await prisma.idempotencyRecord.update({
      where: { scope_key: { scope: 'TELEMETRY', key } },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    })
    const afterExpiry = await postTelemetry(truck.id, telemetryPayload(-20), key)
    expect(afterExpiry.status).toBe(201)
    expect(afterExpiry.body.data.telemetryId).not.toBe(data.telemetryId)
    expect(afterExpiry.body.data.breach).toBe(false)
    expect(afterExpiry.body.data.severity).toBeNull()
    expect(await prisma.telemetryReading.count()).toBe(3)
    const resetRecord = await prisma.idempotencyRecord.findUniqueOrThrow({
      where: { scope_key: { scope: 'TELEMETRY', key } },
    })
    expect(resetRecord.requestHash).not.toBe(beforeExpiryRecord.requestHash)
    expect(resetRecord.status).toBe('COMPLETED')
    expect(resetRecord.statusCode).toBe(201)
    expect(resetRecord.expiresAt?.getTime() ?? 0).toBeGreaterThan(Date.now())
  })

  it('derives severity from the deterministic deviation thresholds', async () => {
    const low = await setupTelemetryTruck({ truckNumber: 'TRUCK-TELEM-LOW', reference: 'SHIP-TELEM-LOW' })
    const lowResponse = await postTelemetry(low.truck.id, telemetryPayload(-17.5), 'telemetry-low')
    expect(lowResponse.status).toBe(201)
    expect(lowResponse.body.data).toMatchObject({ breach: true, severity: 'LOW', truckStatus: 'MAINTENANCE' })
    expect(lowResponse.body.data.disruption).toMatchObject({ severity: 'LOW', type: 'TEMPERATURE_BREACH' })

    const high = await setupTelemetryTruck({ truckNumber: 'TRUCK-TELEM-HIGH', reference: 'SHIP-TELEM-HIGH' })
    const highResponse = await postTelemetry(high.truck.id, telemetryPayload(-14), 'telemetry-high')
    expect(highResponse.status).toBe(201)
    expect(highResponse.body.data).toMatchObject({ breach: true, severity: 'HIGH', truckStatus: 'MAINTENANCE' })
    expect(highResponse.body.data.disruption).toMatchObject({ severity: 'HIGH' })
  })

  it('rejects reusing one telemetry key on a different truck and audits the filterable key', async () => {
    const first = await setupTelemetryTruck({ truckNumber: 'TRUCK-TELEM-A', reference: 'SHIP-TELEM-A' })
    const second = await setupTelemetryTruck({ truckNumber: 'TRUCK-TELEM-B', reference: 'SHIP-TELEM-B' })
    const key = 'telemetry-cross-truck-key'
    const payload = telemetryPayload(-5)

    const created = await postTelemetry(first.truck.id, payload, key)
    expect(created.status).toBe(201)
    const reused = await postTelemetry(second.truck.id, payload, key)
    expect(reused.status).toBe(409)
    expect(reused.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED')
    expect(await prisma.telemetryReading.count({ where: { truckId: second.truck.id } })).toBe(0)
    expect(await prisma.emergency.count({ where: { truckId: second.truck.id } })).toBe(0)

    const audit = await request(app).get('/api/v1/audit-logs').query({ entityId: key })
    expect(audit.status).toBe(200)
    expect(audit.body.meta.total).toBe(1)
    expect(audit.body.data[0]).toMatchObject({ action: 'IDEMPOTENCY_CONFLICT', entityId: key })
  })

  it('normalizes readings to storage precision and rejects out-of-range observed temperatures', async () => {
    const { truck } = await setupTelemetryTruck({ truckNumber: 'TRUCK-TELEM-ROUND', reference: 'SHIP-TELEM-ROUND' })
    const rounded = await postTelemetry(truck.id, telemetryPayload(-17.995), 'telemetry-rounded')
    expect(rounded.status).toBe(201)
    expect(rounded.body.data).toMatchObject({ observedTemp: -18, breach: false, severity: null, disruption: null })

    const tooLarge = await postTelemetry(truck.id, telemetryPayload(1000), 'telemetry-too-large')
    expect(tooLarge.status).toBe(400)
    expect(tooLarge.body.error.code).toBe('VALIDATION_ERROR')
    expect(await prisma.telemetryReading.count()).toBe(1)
  })

  it('escalates an open breach without downgrading an out-of-service truck', async () => {
    const truck = await createTestTruck({
      truckNumber: 'TRUCK-TELEM-OOS',
      totalCapacity: 10,
      status: 'OUT_OF_SERVICE',
      temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
    })
    await createBookedCargo({ truckId: truck.id, reference: 'SHIP-TELEM-OOS', palletCount: 4 })

    const low = await postTelemetry(truck.id, telemetryPayload(-17.5), 'telemetry-oos-low')
    expect(low.status).toBe(201)
    expect(low.body.data).toMatchObject({
      breach: true,
      severity: 'LOW',
      truckStatus: 'OUT_OF_SERVICE',
      disruption: { severity: 'LOW' },
    })
    expect((await prisma.truck.findUniqueOrThrow({ where: { id: truck.id } })).status).toBe('OUT_OF_SERVICE')

    const critical = await postTelemetry(truck.id, telemetryPayload(-5), 'telemetry-oos-critical')
    expect(critical.status).toBe(201)
    expect(critical.body.data).toMatchObject({
      breach: true,
      severity: 'CRITICAL',
      truckStatus: 'OUT_OF_SERVICE',
      disruption: { severity: 'CRITICAL', observedTemp: -5 },
    })
    expect(critical.body.data.disruption.id).toBe(low.body.data.disruption.id)
    expect(await prisma.emergency.count()).toBe(1)
    expect((await prisma.truck.findUniqueOrThrow({ where: { id: truck.id } })).status).toBe('OUT_OF_SERVICE')
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED', entityId: truck.id } })).toBe(0)
  })

  it('creates one reading and one disruption for concurrent same-key requests', async () => {
    const { truck } = await setupTelemetryTruck({ truckNumber: 'TRUCK-TELEM-RACE', reference: 'SHIP-TELEM-RACE' })
    const key = `telemetry-race-${randomUUID()}`
    const payload = telemetryPayload(-5)

    const responses = await Promise.all(Array.from({ length: 5 }, () => postTelemetry(truck.id, payload, key)))
    expect(responses.map((res) => res.status)).toEqual([201, 201, 201, 201, 201])
    expect(new Set(responses.map((res) => res.body.data.telemetryId as string)).size).toBe(1)
    expect(await prisma.telemetryReading.count()).toBe(1)
    expect(await prisma.emergency.count()).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_TELEMETRY_RECORDED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'EMERGENCY_CREATED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED' } })).toBe(1)
    expect(await prisma.idempotencyRecord.count({ where: { scope: 'TELEMETRY', key } })).toBe(1)
  })
})
