import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { createBookedCargo, createTestTruck, resetDatabase } from './helpers.js'

const app = buildApp()

const setupEmergencyWithPlan = async () => {
  const affected = await createTestTruck({ truckNumber: 'TRUCK-EMERGENCY-A', totalCapacity: 10 })
  const cargo = await createBookedCargo({
    truckId: affected.id,
    reference: 'SHIP-EMERGENCY-A',
    palletCount: 4,
  })
  await createTestTruck({ truckNumber: 'TRUCK-EMERGENCY-RESCUE', totalCapacity: 6 })
  const emergency = await request(app).post('/api/emergencies').send({
    truckId: affected.id,
    type: 'COOLING_FAILURE',
    severity: 'CRITICAL',
    description: 'Compressor failed.',
    observedTemp: -5,
  })
  expect(emergency.status).toBe(201)
  const emergencyId = emergency.body.data.id as string
  const plan = await request(app).post(`/api/emergencies/${emergencyId}/plan`).send({})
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
    const deleted = await request(app).delete(`/api/emergencies/${emergencyId}`)
    expect(deleted.status).toBe(200)
    expect(deleted.body.data).toEqual({ id: emergencyId })

    expect(await prisma.emergency.findUnique({ where: { id: emergencyId } })).toBeNull()
    expect(await prisma.rescuePlan.count()).toBe(0)
    expect(await prisma.rescueAllocation.count()).toBe(0)
    expect(await prisma.auditLog.count()).toBeGreaterThanOrEqual(auditBefore)
    expect(await prisma.auditLog.count({ where: { action: 'EMERGENCY_DELETED', entityId: emergencyId } })).toBe(1)

    const missing = await request(app).delete('/api/emergencies/00000000-0000-4000-8000-000000000000')
    expect(missing.status).toBe(404)
    const invalid = await request(app).delete('/api/emergencies/not-a-uuid')
    expect(invalid.status).toBe(400)
  })

  it('deletes a rescue plan with its allocations while leaving the emergency intact', async () => {
    const { emergencyId, planId } = await setupEmergencyWithPlan()

    const deleted = await request(app).delete(`/api/rescue-plans/${planId}`)
    expect(deleted.status).toBe(200)
    expect(deleted.body.data).toEqual({ id: planId })

    expect(await prisma.rescuePlan.findUnique({ where: { id: planId } })).toBeNull()
    expect(await prisma.rescueAllocation.count()).toBe(0)
    expect(await prisma.emergency.findUnique({ where: { id: emergencyId } })).not.toBeNull()
    expect(await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_DELETED', entityId: planId } })).toBe(1)

    const missing = await request(app).delete('/api/rescue-plans/00000000-0000-4000-8000-000000000000')
    expect(missing.status).toBe(404)
    const invalid = await request(app).delete('/api/rescue-plans/not-a-uuid')
    expect(invalid.status).toBe(400)
  })
})
