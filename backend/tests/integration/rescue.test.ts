import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { createBookedCargo, createTestTruck, resetDatabase } from './helpers.js'

const app = buildApp()

const setupRescueScenario = async (options: { cargoPallets?: number; rescueCapacity?: number } = {}) => {
  const cargoPallets = options.cargoPallets ?? 4
  const rescueCapacity = options.rescueCapacity ?? 6
  const affected = await createTestTruck({ truckNumber: 'TRUCK-AFFECTED', totalCapacity: 10 })
  const cargo = await createBookedCargo({
    truckId: affected.id,
    reference: 'SHIP-AFFECTED',
    palletCount: cargoPallets,
  })
  const rescue = await createTestTruck({
    truckNumber: 'TRUCK-RESCUE',
    totalCapacity: rescueCapacity,
    latitude: 23.82,
    longitude: 90.42,
  })
  const chilled = await createTestTruck({
    truckNumber: 'TRUCK-CHILLED',
    totalCapacity: 6,
    temperatureZones: [{ minTemp: 2, maxTemp: 8 }],
  })
  const otherRoute = await createTestTruck({
    truckNumber: 'TRUCK-OTHER-ROUTE',
    totalCapacity: 6,
    destination: 'Sylhet',
  })
  const maintenance = await createTestTruck({
    truckNumber: 'TRUCK-MAINT',
    totalCapacity: 6,
    status: 'MAINTENANCE',
  })
  const outOfService = await createTestTruck({
    truckNumber: 'TRUCK-OOS',
    totalCapacity: 6,
    status: 'OUT_OF_SERVICE',
  })
  const full = await createTestTruck({ truckNumber: 'TRUCK-FULL', totalCapacity: 2 })
  await createBookedCargo({ truckId: full.id, reference: 'SHIP-FILLER', palletCount: 2 })

  return { affected, cargo, rescue, chilled, otherRoute, maintenance, outOfService, full }
}

const createEmergency = async (truckId: string, type: 'COOLING_FAILURE' | 'TEMPERATURE_BREACH' = 'COOLING_FAILURE') => {
  const res = await request(app)
    .post('/api/v1/disruptions')
    .set('Idempotency-Key', `rescue-emergency-${randomUUID()}`)
    .send({
      truckId,
      type,
      severity: 'CRITICAL',
      description: 'Cooling unit stopped responding.',
      observedTemp: -5,
    })
  expect(res.status).toBe(201)
  return res
}

const generatePlan = async (emergencyId: string) => {
  const res = await request(app).post(`/api/v1/disruptions/${emergencyId}/rescue-plans/generate`).send({})
  expect(res.status).toBe(201)
  return res
}

describe('emergency and rescue integration', () => {
  beforeEach(async () => {
    await resetDatabase()
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('creates a cooling-failure emergency, updates truck status and returns affected cargo', async () => {
    const { affected, cargo } = await setupRescueScenario()

    const res = await createEmergency(affected.id)
    expect(res.body.data).toMatchObject({
      truckId: affected.id,
      type: 'COOLING_FAILURE',
      severity: 'CRITICAL',
      status: 'DETECTED',
    })
    expect(res.body.data.affectedShipments).toEqual([
      {
        shipmentId: cargo.shipment.id,
        shipmentReference: 'SHIP-AFFECTED',
        affectedPallets: 4,
        requiredMinTemp: -22,
        requiredMaxTemp: -18,
      },
    ])

    const truck = await request(app).get(`/api/v1/trucks/${affected.id}`)
    expect(truck.body.data.status).toBe('OUT_OF_SERVICE')

    const emergencyId = res.body.data.id as string
    const detail = await request(app).get(`/api/v1/disruptions/${emergencyId}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data.affectedShipments).toHaveLength(1)
    expect(detail.body.data.rescuePlans).toEqual([])

    const filteredList = await request(app)
      .get('/api/v1/disruptions')
      .query({ status: 'DETECTED', type: 'COOLING_FAILURE' })
    expect(filteredList.status).toBe(200)
    expect(filteredList.body.meta.total).toBe(1)

    const audit = await prisma.auditLog.findMany({ where: { action: 'EMERGENCY_CREATED' } })
    expect(audit).toHaveLength(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED' } })).toBe(1)
  })

  it('applies the explicit temperature-breach truck status policy', async () => {
    const truck = await createTestTruck({ truckNumber: 'TRUCK-BREACH', status: 'AVAILABLE' })
    const res = await createEmergency(truck.id, 'TEMPERATURE_BREACH')
    expect(res.body.data.type).toBe('TEMPERATURE_BREACH')
    const updated = await prisma.truck.findUniqueOrThrow({ where: { id: truck.id } })
    expect(updated.status).toBe('MAINTENANCE')
  })

  it('updates editable emergency report fields and audits the change', async () => {
    const { affected } = await setupRescueScenario()
    const created = await createEmergency(affected.id)
    const emergencyId = created.body.data.id as string

    const update = await request(app).patch(`/api/v1/disruptions/${emergencyId}`).send({
      severity: 'LOW',
      description: 'Cooling restored temporarily; monitoring closely.',
      observedTemp: null,
    })
    expect(update.status).toBe(200)
    expect(update.body.data).toMatchObject({
      id: emergencyId,
      truckId: affected.id,
      type: 'COOLING_FAILURE',
      severity: 'LOW',
      status: 'DETECTED',
      description: 'Cooling restored temporarily; monitoring closely.',
      observedTemp: null,
    })
    expect(update.body.data.affectedShipments).toHaveLength(1)

    const audit = await prisma.auditLog.findMany({ where: { action: 'EMERGENCY_UPDATED', entityId: emergencyId } })
    expect(audit).toHaveLength(1)
    expect(audit[0]?.metadata).toMatchObject({
      changedFields: expect.arrayContaining(['severity', 'description', 'observedTemp']),
      from: { severity: 'CRITICAL', observedTemp: -5 },
      to: { severity: 'LOW', observedTemp: null },
    })

    const empty = await request(app).patch(`/api/v1/disruptions/${emergencyId}`).send({})
    expect(empty.status).toBe(400)
    expect(empty.body.error.code).toBe('VALIDATION_ERROR')

    const unknownField = await request(app).patch(`/api/v1/disruptions/${emergencyId}`).send({ status: 'COMPLETED' })
    expect(unknownField.status).toBe(400)
    expect(unknownField.body.error.code).toBe('VALIDATION_ERROR')

    const missing = await request(app)
      .patch('/api/v1/disruptions/00000000-0000-4000-8000-000000000000')
      .send({ severity: 'HIGH' })
    expect(missing.status).toBe(404)
    expect(missing.body.error.code).toBe('NOT_FOUND')
  })

  it('generates a deterministic plan with eligible candidates, rejected reasons and limitations', async () => {
    const { affected, cargo, rescue, chilled, otherRoute, maintenance, outOfService, full } =
      await setupRescueScenario()
    const emergency = await createEmergency(affected.id)
    const emergencyId = emergency.body.data.id as string

    const planRes = await generatePlan(emergencyId)
    const plan = planRes.body.data
    expect(plan).toMatchObject({
      revision: 1,
      status: 'PENDING_APPROVAL',
      plannerVersion: 'heuristic-v1',
      complete: true,
    })
    expect(typeof plan.createdAt).toBe('string')
    expect(plan.candidates).toHaveLength(1)
    expect(plan.candidates[0]).toMatchObject({
      truckId: rescue.id,
      truckNumber: 'TRUCK-RESCUE',
      eligible: true,
      proposedPallets: 4,
    })
    expect(plan.candidates[0].score).toBeGreaterThan(0)
    expect(Object.keys(plan.candidates[0].scoreBreakdown).sort()).toEqual([
      'capacityFit',
      'distance',
      'eta',
      'routeCompatibility',
    ])
    expect(plan.limitations.some((entry: string) => entry.includes('ETA scoring'))).toBe(true)
    expect(plan.assistant).toMatchObject({
      provider: 'local-heuristic',
      version: 'local-triage-v1',
      recommendation: 'READY_FOR_REVIEW',
    })
    expect(plan.assistant.summary).toContain('TRUCK-RESCUE')
    expect(plan.assistant.riskFlags.some((flag: string) => flag.includes('CRITICAL'))).toBe(true)
    expect(plan.assistant.candidateNotes[0]).toMatchObject({ truckId: rescue.id, truckNumber: 'TRUCK-RESCUE' })

    const rejected = new Map<string, string[]>(
      plan.rejectedCandidates.map((entry: { truckId: string; reasons: string[] }) => [entry.truckId, entry.reasons]),
    )
    expect(rejected.get(chilled.id)).toContain('Temperature range is incompatible with the affected cargo.')
    expect(rejected.get(otherRoute.id)).toContain('Route is incompatible with the affected truck.')
    expect(rejected.get(maintenance.id)?.some((reason) => reason.includes('only AVAILABLE trucks'))).toBe(true)
    expect(rejected.get(outOfService.id)?.some((reason) => reason.includes('only AVAILABLE trucks'))).toBe(true)
    expect(rejected.get(full.id)).toContain('No remaining pallet capacity is available.')
    expect(rejected.get(affected.id)?.length).toBeGreaterThan(0)

    const rescueTruckAfterPlan = await request(app).get(`/api/v1/trucks/${rescue.id}`)
    expect(rescueTruckAfterPlan.body.data).toMatchObject({ allocatedPallets: 0, availablePallets: 6 })

    const planIds = await request(app).get(`/api/v1/rescue-plans/${plan.rescuePlanId}`)
    expect(planIds.status).toBe(200)
    expect(planIds.body.data.allocations).toHaveLength(1)
    expect(planIds.body.data.allocations[0]).toMatchObject({
      truckId: rescue.id,
      shipmentId: cargo.shipment.id,
      palletCount: 4,
      status: 'PROPOSED',
      sourceAllocationId: cargo.allocation.id,
    })
    expect(planIds.body.data.assistant).toMatchObject({
      provider: 'local-heuristic',
      version: 'local-triage-v1',
      recommendation: 'READY_FOR_REVIEW',
    })

    const listPlans = await request(app).get(`/api/v1/disruptions/${emergencyId}/rescue-plans`)
    expect(listPlans.status).toBe(200)
    expect(listPlans.body.data).toHaveLength(1)

    const secondPlanRes = await generatePlan(emergencyId)
    const secondPlan = secondPlanRes.body.data
    expect(
      secondPlan.candidates.map((entry: { truckId: string; score: number; proposedPallets: number }) => ({
        truckId: entry.truckId,
        score: entry.score,
        proposedPallets: entry.proposedPallets,
      })),
    ).toEqual(
      plan.candidates.map((entry: { truckId: string; score: number; proposedPallets: number }) => ({
        truckId: entry.truckId,
        score: entry.score,
        proposedPallets: entry.proposedPallets,
      })),
    )
  })

  it('approves and executes a pending plan atomically and blocks retries', async () => {
    const { affected, cargo, rescue } = await setupRescueScenario()
    const emergency = await createEmergency(affected.id)
    const emergencyId = emergency.body.data.id as string
    const plan = (await generatePlan(emergencyId)).body.data
    const planId = plan.rescuePlanId as string

    const approve = await request(app)
      .post(`/api/v1/rescue-plans/${planId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-1' })
    expect(approve.status).toBe(200)
    expect(approve.body.data).toMatchObject({
      rescuePlanId: planId,
      disruptionId: emergencyId,
      revision: 2,
      status: 'APPROVED',
      approvedBy: 'dispatcher-1',
      allocations: [
        {
          truckId: rescue.id,
          truckNumber: 'TRUCK-RESCUE',
          shipmentId: cargo.shipment.id,
          palletCount: 4,
          status: 'RESERVED',
        },
      ],
    })

    const execute = await request(app)
      .post(`/api/v1/rescue-plans/${planId}/execute`)
      .send({ expectedRevision: 2, dispatcher: 'dispatcher-1' })
    expect(execute.status).toBe(200)
    expect(execute.body.data).toMatchObject({
      rescuePlanId: planId,
      disruptionId: emergencyId,
      revision: 3,
      status: 'DISPATCHED',
      allocations: [
        {
          truckId: rescue.id,
          truckNumber: 'TRUCK-RESCUE',
          shipmentId: cargo.shipment.id,
          palletCount: 4,
          status: 'DISPATCHED',
        },
      ],
    })

    const rescueTruck = await request(app).get(`/api/v1/trucks/${rescue.id}`)
    expect(rescueTruck.body.data).toMatchObject({ allocatedPallets: 4, availablePallets: 2 })
    const affectedTruck = await request(app).get(`/api/v1/trucks/${affected.id}`)
    expect(affectedTruck.body.data.allocatedPallets).toBe(0)

    const sourceAllocation = await prisma.bookingAllocation.findUniqueOrThrow({ where: { id: cargo.allocation.id } })
    expect(sourceAllocation.status).toBe('TRANSFERRED')
    expect(sourceAllocation.releasedAt).not.toBeNull()

    const rescueAllocations = await prisma.rescueAllocation.findMany({ where: { rescuePlanId: planId } })
    expect(rescueAllocations).toHaveLength(1)
    expect(rescueAllocations[0]?.status).toBe('DISPATCHED')

    const storedPlan = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: planId } })
    expect(storedPlan.status).toBe('DISPATCHED')
    expect(storedPlan.revision).toBe(3)
    const storedEmergency = await prisma.emergency.findUniqueOrThrow({ where: { id: emergencyId } })
    expect(storedEmergency.status).toBe('DISPATCHED')

    const detail = await request(app).get(`/api/v1/rescue-plans/${planId}`)
    expect(detail.body.data).toMatchObject({
      status: 'DISPATCHED',
      approvedBy: 'dispatcher-1',
      complete: true,
    })

    const emergencyList = await request(app).get('/api/v1/disruptions')
    expect(emergencyList.status).toBe(200)
    const listedEmergency = emergencyList.body.data.find((entry: { id: string }) => entry.id === emergencyId)
    expect(listedEmergency.affectedShipments).toEqual([
      {
        shipmentId: cargo.shipment.id,
        shipmentReference: 'SHIP-AFFECTED',
        affectedPallets: 4,
        requiredMinTemp: -22,
        requiredMaxTemp: -18,
      },
    ])

    const actions = (await prisma.auditLog.findMany({ where: { entityId: planId } })).map((entry) => entry.action)
    expect(actions).toContain('RESCUE_PLAN_APPROVED')
    expect(actions).toContain('RESCUE_PLAN_DISPATCHED')
    expect(await prisma.auditLog.count({ where: { action: 'ALLOCATION_TRANSFERRED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'RESCUE_ALLOCATION_DISPATCHED' } })).toBe(1)

    const retry = await request(app)
      .post(`/api/v1/rescue-plans/${planId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-1' })
    expect(retry.status).toBe(409)
    expect(retry.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')
    const retryLatestVersion = await request(app)
      .post(`/api/v1/rescue-plans/${planId}/approve`)
      .send({ expectedRevision: 2, dispatcher: 'dispatcher-2' })
    expect(retryLatestVersion.status).toBe(409)
    expect(retryLatestVersion.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')

    expect(await prisma.rescueAllocation.count({ where: { rescuePlanId: planId } })).toBe(1)
    const rescueTruckAfterRetry = await request(app).get(`/api/v1/trucks/${rescue.id}`)
    expect(rescueTruckAfterRetry.body.data.allocatedPallets).toBe(4)
  })

  it('lets exactly one of two concurrent approvals win', async () => {
    const { affected, rescue } = await setupRescueScenario()
    const emergency = await createEmergency(affected.id)
    const planId = (await generatePlan(emergency.body.data.id as string)).body.data.rescuePlanId as string

    const [first, second] = await Promise.all([
      request(app)
        .post(`/api/v1/rescue-plans/${planId}/approve`)
        .send({ expectedRevision: 1, dispatcher: 'dispatcher-a' }),
      request(app)
        .post(`/api/v1/rescue-plans/${planId}/approve`)
        .send({ expectedRevision: 1, dispatcher: 'dispatcher-b' }),
    ])

    expect([first.status, second.status].sort((a, b) => a - b)).toEqual([200, 409])
    const conflict = first.status === 409 ? first : second
    expect(conflict.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')

    const plan = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: planId } })
    expect(plan.status).toBe('APPROVED')
    expect(await prisma.rescueAllocation.count({ where: { rescuePlanId: planId, status: 'RESERVED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_APPROVED' } })).toBe(1)
    const rescueTruck = await request(app).get(`/api/v1/trucks/${rescue.id}`)
    expect(rescueTruck.body.data.allocatedPallets).toBe(4)
  })

  it('rejects approval when candidate capacity changed after planning', async () => {
    const { affected, cargo, rescue } = await setupRescueScenario()
    const emergency = await createEmergency(affected.id)
    const planId = (await generatePlan(emergency.body.data.id as string)).body.data.rescuePlanId as string
    await createBookedCargo({ truckId: rescue.id, reference: 'SHIP-FILL-RACE', palletCount: 5 })

    const approve = await request(app)
      .post(`/api/v1/rescue-plans/${planId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-1' })
    expect(approve.status).toBe(409)
    expect(approve.body.error.code).toBe('RESCUE_CAPACITY_CHANGED')

    const plan = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: planId } })
    expect(plan.status).toBe('PENDING_APPROVAL')
    expect(plan.revision).toBe(1)
    const sourceAllocation = await prisma.bookingAllocation.findUniqueOrThrow({ where: { id: cargo.allocation.id } })
    expect(sourceAllocation.status).toBe('ACTIVE')
    const rescueAllocations = await prisma.rescueAllocation.findMany({ where: { rescuePlanId: planId } })
    expect(rescueAllocations.every((allocation) => allocation.status === 'PROPOSED')).toBe(true)
  })

  it('marks an incomplete rescue and refuses to approve it', async () => {
    const { affected, cargo } = await setupRescueScenario({ cargoPallets: 6, rescueCapacity: 4 })
    const emergency = await createEmergency(affected.id)
    const plan = (await generatePlan(emergency.body.data.id as string)).body.data
    expect(plan.complete).toBe(false)
    expect(plan.candidates[0].proposedPallets).toBe(4)
    expect(plan.limitations.some((entry: string) => entry.includes('Incomplete rescue'))).toBe(true)
    expect(plan.assistant.recommendation).toBe('INCOMPLETE_RESCUE')

    const approve = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-1' })
    expect(approve.status).toBe(422)
    expect(approve.body.error.code).toBe('TRUCK_NOT_ELIGIBLE')

    const storedPlan = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: plan.rescuePlanId } })
    expect(storedPlan.status).toBe('PENDING_APPROVAL')
    const sourceAllocation = await prisma.bookingAllocation.findUniqueOrThrow({ where: { id: cargo.allocation.id } })
    expect(sourceAllocation.status).toBe('ACTIVE')
  })

  it('rejects only pending plans and blocks later approval', async () => {
    const { affected } = await setupRescueScenario()
    const emergency = await createEmergency(affected.id)
    const planId = (await generatePlan(emergency.body.data.id as string)).body.data.rescuePlanId as string

    const reject = await request(app)
      .post(`/api/v1/rescue-plans/${planId}/reject`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-2', reason: 'Alternative transport arranged.' })
    expect(reject.status).toBe(200)
    expect(reject.body.data).toMatchObject({
      rescuePlanId: planId,
      status: 'REJECTED',
      dispatcher: 'dispatcher-2',
      reason: 'Alternative transport arranged.',
    })
    expect(typeof reject.body.data.rejectedAt).toBe('string')

    const detail = await request(app).get(`/api/v1/rescue-plans/${planId}`)
    expect(detail.body.data.status).toBe('REJECTED')
    expect(detail.body.data.decisionReason).toBe('Alternative transport arranged.')

    const storedEmergency = await prisma.emergency.findUniqueOrThrow({
      where: { id: emergency.body.data.id as string },
    })
    expect(storedEmergency.status).toBe('REJECTED')

    const approve = await request(app)
      .post(`/api/v1/rescue-plans/${planId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-1' })
    expect(approve.status).toBe(409)
    expect(approve.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')

    const rejectAgain = await request(app)
      .post(`/api/v1/rescue-plans/${planId}/reject`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-2', reason: 'Retry.' })
    expect(rejectAgain.status).toBe(409)
    expect(rejectAgain.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')
    expect(await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_REJECTED' } })).toBe(1)
  })

  it('rejects plan generation after the emergency has been dispatched', async () => {
    const { affected } = await setupRescueScenario()
    const emergency = await createEmergency(affected.id)
    const emergencyId = emergency.body.data.id as string
    const plan = (await generatePlan(emergencyId)).body.data

    const approve = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-1' })
    expect(approve.status).toBe(200)
    const execute = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/execute`)
      .send({ expectedRevision: 2, dispatcher: 'dispatcher-1' })
    expect(execute.status).toBe(200)
    expect(await prisma.rescuePlan.count({ where: { emergencyId } })).toBe(1)
    const dispatched = await prisma.emergency.findUniqueOrThrow({ where: { id: emergencyId } })
    expect(dispatched.status).toBe('DISPATCHED')

    const regenerate = await request(app).post(`/api/v1/disruptions/${emergencyId}/rescue-plans/generate`).send({})
    expect(regenerate.status).toBe(409)
    expect(regenerate.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')
    expect(await prisma.rescuePlan.count({ where: { emergencyId } })).toBe(1)
    const afterRegenerate = await prisma.emergency.findUniqueOrThrow({ where: { id: emergencyId } })
    expect(afterRegenerate.status).toBe('DISPATCHED')
  })

  it('keeps the creation affected-cargo snapshot after cancellation and later plan generation', async () => {
    const { affected, cargo } = await setupRescueScenario()
    const emergency = await createEmergency(affected.id)
    const emergencyId = emergency.body.data.id as string
    const expectedSnapshot = [
      {
        shipmentId: cargo.shipment.id,
        shipmentReference: 'SHIP-AFFECTED',
        affectedPallets: 4,
        requiredMinTemp: -22,
        requiredMaxTemp: -18,
      },
    ]

    const cancel = await request(app).post(`/api/v1/bookings/${cargo.booking.id}/cancel`)
    expect(cancel.status).toBe(200)

    const detailAfterCancel = await request(app).get(`/api/v1/disruptions/${emergencyId}`)
    expect(detailAfterCancel.status).toBe(200)
    expect(detailAfterCancel.body.data.affectedShipments).toEqual(expectedSnapshot)
    const listAfterCancel = await request(app).get('/api/v1/disruptions')
    const listedAfterCancel = listAfterCancel.body.data.find((entry: { id: string }) => entry.id === emergencyId)
    expect(listedAfterCancel.affectedShipments).toEqual(expectedSnapshot)

    const plan = (await generatePlan(emergencyId)).body.data
    const planDetail = await request(app).get(`/api/v1/rescue-plans/${plan.rescuePlanId}`)
    expect(planDetail.status).toBe(200)
    expect(planDetail.body.data.affectedShipments).toEqual([])
    expect(planDetail.body.data.totalAffectedPallets).toBe(0)
    expect(planDetail.body.data.complete).toBe(true)

    const detailAfterPlan = await request(app).get(`/api/v1/disruptions/${emergencyId}`)
    expect(detailAfterPlan.status).toBe(200)
    expect(detailAfterPlan.body.data.affectedShipments).toEqual(expectedSnapshot)
    const listAfterPlan = await request(app).get('/api/v1/disruptions')
    const listedAfterPlan = listAfterPlan.body.data.find((entry: { id: string }) => entry.id === emergencyId)
    expect(listedAfterPlan.affectedShipments).toEqual(expectedSnapshot)
  })

  it('prevents duplicate reservations when two pending plans for one emergency are approved concurrently', async () => {
    const { affected, cargo, rescue } = await setupRescueScenario()
    const emergency = await createEmergency(affected.id)
    const emergencyId = emergency.body.data.id as string
    const firstPlan = (await generatePlan(emergencyId)).body.data
    const secondPlan = (await generatePlan(emergencyId)).body.data
    expect(firstPlan.rescuePlanId).not.toBe(secondPlan.rescuePlanId)
    expect(await prisma.rescuePlan.count({ where: { emergencyId, status: 'PENDING_APPROVAL' } })).toBe(2)

    const [first, second] = await Promise.all([
      request(app)
        .post(`/api/v1/rescue-plans/${firstPlan.rescuePlanId}/approve`)
        .send({ expectedRevision: 1, dispatcher: 'dispatcher-a' }),
      request(app)
        .post(`/api/v1/rescue-plans/${secondPlan.rescuePlanId}/approve`)
        .send({ expectedRevision: 1, dispatcher: 'dispatcher-b' }),
    ])
    expect([first.status, second.status].sort((a, b) => a - b)).toEqual([200, 409])
    const conflict = first.status === 409 ? first : second
    expect(conflict.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')

    expect(await prisma.rescuePlan.count({ where: { emergencyId, status: 'APPROVED' } })).toBe(1)
    expect(await prisma.rescueAllocation.count({ where: { status: 'RESERVED' } })).toBe(1)
    const rescueTruck = await request(app).get(`/api/v1/trucks/${rescue.id}`)
    expect(rescueTruck.body.data.allocatedPallets).toBe(4)
    const sourceAllocation = await prisma.bookingAllocation.findUniqueOrThrow({ where: { id: cargo.allocation.id } })
    expect(sourceAllocation.status).toBe('TRANSFERRED')
    expect(await prisma.auditLog.count({ where: { action: 'ALLOCATION_TRANSFERRED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_APPROVED' } })).toBe(1)
  })

  it('prevents duplicate reservations across two emergencies sharing the same source allocation', async () => {
    const { affected, cargo, rescue } = await setupRescueScenario()
    const firstEmergency = await createEmergency(affected.id)
    const secondEmergency = await createEmergency(affected.id)
    const firstEmergencyId = firstEmergency.body.data.id as string
    const secondEmergencyId = secondEmergency.body.data.id as string
    expect(firstEmergencyId).not.toBe(secondEmergencyId)
    const firstPlan = (await generatePlan(firstEmergencyId)).body.data
    const secondPlan = (await generatePlan(secondEmergencyId)).body.data
    expect(firstPlan.complete).toBe(true)
    expect(secondPlan.complete).toBe(true)

    const [first, second] = await Promise.all([
      request(app)
        .post(`/api/v1/rescue-plans/${firstPlan.rescuePlanId}/approve`)
        .send({ expectedRevision: 1, dispatcher: 'dispatcher-a' }),
      request(app)
        .post(`/api/v1/rescue-plans/${secondPlan.rescuePlanId}/approve`)
        .send({ expectedRevision: 1, dispatcher: 'dispatcher-b' }),
    ])
    expect([first.status, second.status].sort((a, b) => a - b)).toEqual([200, 409])
    const conflict = first.status === 409 ? first : second
    expect(conflict.body.error.code).toBe('RESCUE_CAPACITY_CHANGED')

    const sourceAllocation = await prisma.bookingAllocation.findUniqueOrThrow({ where: { id: cargo.allocation.id } })
    expect(sourceAllocation.status).toBe('TRANSFERRED')
    expect(await prisma.rescueAllocation.count({ where: { status: 'RESERVED' } })).toBe(1)
    const rescueTruck = await request(app).get(`/api/v1/trucks/${rescue.id}`)
    expect(rescueTruck.body.data.allocatedPallets).toBe(4)
    expect(await prisma.auditLog.count({ where: { action: 'ALLOCATION_TRANSFERRED' } })).toBe(1)
  })

  it('transfers only part of a source allocation when its pallet count grew after planning', async () => {
    const { affected, cargo, rescue } = await setupRescueScenario()
    const emergency = await createEmergency(affected.id)
    const emergencyId = emergency.body.data.id as string
    const plan = (await generatePlan(emergencyId)).body.data
    expect(plan.complete).toBe(true)
    await prisma.bookingAllocation.update({ where: { id: cargo.allocation.id }, data: { palletCount: 6 } })

    const approve = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-1' })
    expect(approve.status).toBe(200)

    const sourceAllocation = await prisma.bookingAllocation.findUniqueOrThrow({ where: { id: cargo.allocation.id } })
    expect(sourceAllocation.status).toBe('ACTIVE')
    expect(sourceAllocation.palletCount).toBe(2)
    expect(sourceAllocation.releasedAt).toBeNull()
    const rescueTruck = await request(app).get(`/api/v1/trucks/${rescue.id}`)
    expect(rescueTruck.body.data.allocatedPallets).toBe(4)

    const transferAudits = await prisma.auditLog.findMany({ where: { action: 'ALLOCATION_TRANSFERRED' } })
    expect(transferAudits).toHaveLength(1)
    expect(transferAudits[0]?.metadata).toMatchObject({ remainingPallets: 2 })
  })

  it('lets exactly one of many concurrent approvals win', async () => {
    const { affected, rescue } = await setupRescueScenario()
    const emergency = await createEmergency(affected.id)
    const planId = (await generatePlan(emergency.body.data.id as string)).body.data.rescuePlanId as string

    const responses = await Promise.all(
      Array.from({ length: 8 }, (_, index) =>
        request(app)
          .post(`/api/v1/rescue-plans/${planId}/approve`)
          .send({ expectedRevision: 1, dispatcher: `dispatcher-${index}` }),
      ),
    )

    const successes = responses.filter((res) => res.status === 200)
    const conflicts = responses.filter((res) => res.status === 409)
    expect(successes).toHaveLength(1)
    expect(conflicts).toHaveLength(7)
    expect(conflicts.every((res) => res.body.error.code === 'RESCUE_PLAN_ALREADY_PROCESSED')).toBe(true)

    const storedPlan = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: planId } })
    expect(storedPlan.status).toBe('APPROVED')
    expect(await prisma.rescueAllocation.count({ where: { rescuePlanId: planId, status: 'RESERVED' } })).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_APPROVED', entityId: planId } })).toBe(1)
    const rescueTruck = await request(app).get(`/api/v1/trucks/${rescue.id}`)
    expect(rescueTruck.body.data.allocatedPallets).toBe(4)
  })

  it('rejects a competing plan for the same emergency even with spare rescue capacity', async () => {
    const { affected, rescue } = await setupRescueScenario({ rescueCapacity: 20 })
    const emergency = await createEmergency(affected.id)
    const emergencyId = emergency.body.data.id as string
    const firstPlan = (await generatePlan(emergencyId)).body.data
    const secondPlan = (await generatePlan(emergencyId)).body.data

    const [first, second] = await Promise.all([
      request(app)
        .post(`/api/v1/rescue-plans/${firstPlan.rescuePlanId as string}/approve`)
        .send({ expectedRevision: 1, dispatcher: 'dispatcher-a' }),
      request(app)
        .post(`/api/v1/rescue-plans/${secondPlan.rescuePlanId as string}/approve`)
        .send({ expectedRevision: 1, dispatcher: 'dispatcher-b' }),
    ])

    expect([first.status, second.status].sort((a, b) => a - b)).toEqual([200, 409])
    const conflict = first.status === 409 ? first : second
    expect(conflict.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')
    expect(await prisma.rescuePlan.count({ where: { emergencyId, status: 'APPROVED' } })).toBe(1)
    expect(await prisma.rescuePlan.count({ where: { emergencyId, status: 'PENDING_APPROVAL' } })).toBe(1)
    expect(await prisma.rescueAllocation.count({ where: { status: 'RESERVED' } })).toBe(1)
    expect(await prisma.rescueAllocation.count({ where: { status: 'PROPOSED' } })).toBe(1)
    const rescueTruck = await request(app).get(`/api/v1/trucks/${rescue.id}`)
    expect(rescueTruck.body.data.allocatedPallets).toBe(4)
  })
})
