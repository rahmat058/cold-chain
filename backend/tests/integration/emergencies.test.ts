import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { createBookedCargo, createTestTruck, resetDatabase } from './helpers.js'

const app = buildApp()

interface EmergencyPayloadOverrides {
  type?: 'COOLING_FAILURE' | 'TEMPERATURE_BREACH'
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  description?: string
  observedTemp?: number
}

const emergencyPayload = (truckId: string, overrides: EmergencyPayloadOverrides = {}) => ({
  truckId,
  type: overrides.type ?? 'COOLING_FAILURE',
  severity: overrides.severity ?? 'CRITICAL',
  description: overrides.description ?? 'Compressor failed.',
  observedTemp: overrides.observedTemp ?? -5,
})

const postEmergency = (truckId: string, key = `emergency-${randomUUID()}`, overrides: EmergencyPayloadOverrides = {}) =>
  request(app).post('/api/v1/disruptions').set('Idempotency-Key', key).send(emergencyPayload(truckId, overrides))

const setupEmergencyWithPlan = async () => {
  const affected = await createTestTruck({ truckNumber: 'TRUCK-EMERGENCY-A', totalCapacity: 10 })
  const cargo = await createBookedCargo({
    truckId: affected.id,
    reference: 'SHIP-EMERGENCY-A',
    palletCount: 4,
  })
  await createTestTruck({ truckNumber: 'TRUCK-EMERGENCY-RESCUE', totalCapacity: 6 })
  const emergency = await postEmergency(affected.id)
  expect(emergency.status).toBe(201)
  const emergencyId = emergency.body.data.id as string
  const plan = await request(app).post(`/api/v1/disruptions/${emergencyId}/rescue-plans/generate`).send({})
  expect(plan.status).toBe(201)
  return { affected, cargo, emergencyId, planId: plan.body.data.rescuePlanId as string }
}

describe('emergency and rescue deletion cascades', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('deletes an emergency with its rescue plans and allocations', async () => {
    const { emergencyId } = await setupEmergencyWithPlan()
    expect(await prisma.rescuePlan.count()).toBe(1)
    expect(await prisma.rescueAllocation.count()).toBe(1)

    const auditBefore = await prisma.auditLog.count()
    const deleted = await request(app).delete(`/api/v1/disruptions/${emergencyId}`)
    expect(deleted.status).toBe(200)
    expect(deleted.body.data).toEqual({ id: emergencyId })

    expect(await prisma.emergency.findUnique({ where: { id: emergencyId } })).toBeNull()
    expect(await prisma.rescuePlan.count()).toBe(0)
    expect(await prisma.rescueAllocation.count()).toBe(0)
    expect(await prisma.auditLog.count()).toBeGreaterThanOrEqual(auditBefore)
    expect(await prisma.auditLog.count({ where: { action: 'EMERGENCY_DELETED', entityId: emergencyId } })).toBe(1)

    const missing = await request(app).delete('/api/v1/disruptions/00000000-0000-4000-8000-000000000000')
    expect(missing.status).toBe(404)
    const invalid = await request(app).delete('/api/v1/disruptions/not-a-uuid')
    expect(invalid.status).toBe(400)
  })

  it('deletes a rescue plan with its allocations while leaving the emergency intact', async () => {
    const { emergencyId, planId } = await setupEmergencyWithPlan()

    const deleted = await request(app).delete(`/api/v1/rescue-plans/${planId}`)
    expect(deleted.status).toBe(200)
    expect(deleted.body.data).toEqual({ id: planId })

    expect(await prisma.rescuePlan.findUnique({ where: { id: planId } })).toBeNull()
    expect(await prisma.rescueAllocation.count()).toBe(0)
    expect(await prisma.emergency.findUnique({ where: { id: emergencyId } })).not.toBeNull()
    expect(await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_DELETED', entityId: planId } })).toBe(1)

    const missing = await request(app).delete('/api/v1/rescue-plans/00000000-0000-4000-8000-000000000000')
    expect(missing.status).toBe(404)
    const invalid = await request(app).delete('/api/v1/rescue-plans/not-a-uuid')
    expect(invalid.status).toBe(400)
  })
})

describe('emergency creation idempotency', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('requires an Idempotency-Key header', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-EMERGENCY-KEY-REQ' })

    const res = await request(app).post('/api/v1/disruptions').send(emergencyPayload(truck.id))

    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('IDEMPOTENCY_KEY_REQUIRED')
    expect(await prisma.emergency.count()).toBe(0)
    expect(await prisma.idempotencyRecord.count()).toBe(0)
  })

  it('replays the stored emergency for the same key and payload', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-EMERGENCY-REPLAY', status: 'AVAILABLE' })
    const key = 'emergency-replay-key'

    const first = await postEmergency(truck.id, key)
    const second = await postEmergency(truck.id, key)

    expect(first.status).toBe(201)
    expect(second.status).toBe(201)
    expect(second.body.data.id).toBe(first.body.data.id)
    expect(await prisma.emergency.count()).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'EMERGENCY_CREATED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED' } })).toBe(1)
    const records = await prisma.idempotencyRecord.findMany({ where: { scope: 'EMERGENCY', key } })
    expect(records).toHaveLength(1)
    expect(records[0]?.status).toBe('COMPLETED')
  })

  it('rejects key reuse with a different payload and audits the conflict', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-EMERGENCY-MISUSE' })
    const key = 'emergency-misuse-key'

    const first = await postEmergency(truck.id, key)
    const second = await postEmergency(truck.id, key, { description: 'Changed emergency report details.' })

    expect(first.status).toBe(201)
    expect(second.status).toBe(409)
    expect(second.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED')
    expect(await prisma.emergency.count()).toBe(1)
    const conflicts = await prisma.auditLog.findMany({
      where: { action: 'IDEMPOTENCY_CONFLICT', entityId: key },
    })
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0]?.metadata).toMatchObject({ reason: 'IDEMPOTENCY_KEY_REUSED', scope: 'EMERGENCY' })
  })

  it('creates one emergency for concurrent same-key same-payload requests', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-EMERGENCY-CONCURRENT-SAME' })
    const key = 'emergency-concurrent-same-key'

    const responses = await Promise.all(Array.from({ length: 5 }, () => postEmergency(truck.id, key)))
    const ids = new Set(responses.map((res) => res.body.data.id as string))

    expect(responses.map((res) => res.status)).toEqual([201, 201, 201, 201, 201])
    expect(ids.size).toBe(1)
    expect(await prisma.emergency.count()).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'EMERGENCY_CREATED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED' } })).toBe(1)
    expect(await prisma.idempotencyRecord.count({ where: { scope: 'EMERGENCY', key } })).toBe(1)
  })

  it('lets exactly one concurrent payload win for the same idempotency key', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-EMERGENCY-CONCURRENT-DIFF' })
    const key = 'emergency-concurrent-different-key'

    const responses = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        postEmergency(truck.id, key, { description: `Concurrent emergency report ${index}.` }),
      ),
    )
    const created = responses.filter((res) => res.status === 201)
    const conflicts = responses.filter((res) => res.status === 409)

    expect(created).toHaveLength(1)
    expect(conflicts).toHaveLength(4)
    expect(conflicts.every((res) => res.body.error.code === 'IDEMPOTENCY_KEY_REUSED')).toBe(true)
    expect(await prisma.emergency.count()).toBe(1)
    expect(await prisma.idempotencyRecord.count({ where: { scope: 'EMERGENCY', key } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'IDEMPOTENCY_CONFLICT', entityId: key } })).toBe(4)
  })

  it('rolls back the idempotency claim when the emergency cannot be created', async () => {
    const key = 'emergency-missing-truck-key'

    const res = await postEmergency('00000000-0000-4000-8000-000000000000', key)

    expect(res.status).toBe(404)
    expect(await prisma.emergency.count()).toBe(0)
    expect(await prisma.idempotencyRecord.count({ where: { scope: 'EMERGENCY', key } })).toBe(0)
  })
})
