import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { setMailClient, type MailClient, type MailMessage } from '../../src/shared/mail.js'
import { bookingPayload, createBookedCargo, createTestTruck, resetDatabase } from './helpers.js'

class FakeMailClient implements MailClient {
  messages: MailMessage[] = []
  attempts = 0
  fail = false

  async send(message: MailMessage): Promise<void> {
    this.attempts += 1
    if (this.fail) throw new Error('SMTP unavailable')
    this.messages.push(message)
  }
}

const app = buildApp()

const setupScenario = async (options: { cargoPallets?: number; rescueCapacity?: number; suffix?: string } = {}) => {
  const suffix = options.suffix ?? ''
  const affected = await createTestTruck({ truckNumber: `TRUCK-V1-AFFECTED${suffix}`, totalCapacity: 10 })
  const cargo = await createBookedCargo({
    truckId: affected.id,
    reference: `SHIP-V1-AFFECTED${suffix}`,
    palletCount: options.cargoPallets ?? 4,
  })
  const rescue = await createTestTruck({
    truckNumber: `TRUCK-V1-RESCUE${suffix}`,
    totalCapacity: options.rescueCapacity ?? 6,
    latitude: 23.82,
    longitude: 90.42,
  })
  return { affected, cargo, rescue }
}

const createDisruptionV1 = async (
  truckId: string,
  options: { type?: 'COOLING_FAILURE' | 'TEMPERATURE_BREACH' | 'BREAKDOWN' | 'DELAY'; suffix?: string } = {},
) => {
  const response = await request(app)
    .post('/api/v1/disruptions')
    .set('Idempotency-Key', `v1-disruption-${randomUUID()}`)
    .send({
      truckId,
      type: options.type ?? 'COOLING_FAILURE',
      severity: 'CRITICAL',
      description: 'Disruption reported for v1 test.',
      observedTemp: -5,
    })
  expect(response.status).toBe(201)
  return response.body.data.id as string
}

const generatePlanV1 = async (disruptionId: string) => {
  const response = await request(app).post(`/api/v1/disruptions/${disruptionId}/rescue-plans/generate`).send({})
  expect(response.status).toBe(201)
  return response.body.data as {
    rescuePlanId: string
    disruptionId: string
    revision: number
    status: string
    complete: boolean
  }
}

describe('v1 disruptions and two-step rescue lifecycle', () => {
  let mailClient: FakeMailClient

  beforeEach(async () => {
    await resetDatabase()
    mailClient = new FakeMailClient()
    setMailClient(mailClient)
  })

  afterEach(() => {
    setMailClient(null)
  })

  afterAll(async () => {
    await prisma.$disconnect()
  })

  it('applies the expanded disruption truck-status policy and exposes list/detail/patch/delete', async () => {
    const breakdownTruck = await createTestTruck({ truckNumber: 'TRUCK-V1-BREAKDOWN', status: 'AVAILABLE' })
    const delayTruck = await createTestTruck({ truckNumber: 'TRUCK-V1-DELAY', status: 'AVAILABLE' })
    const breachTruck = await createTestTruck({ truckNumber: 'TRUCK-V1-BREACH', status: 'AVAILABLE' })

    const breakdownId = await createDisruptionV1(breakdownTruck.id, { type: 'BREAKDOWN' })
    const delayId = await createDisruptionV1(delayTruck.id, { type: 'DELAY' })
    const breachId = await createDisruptionV1(breachTruck.id, { type: 'TEMPERATURE_BREACH' })

    const [storedBreakdown, storedDelay, storedBreach] = await Promise.all([
      prisma.truck.findUniqueOrThrow({ where: { id: breakdownTruck.id } }),
      prisma.truck.findUniqueOrThrow({ where: { id: delayTruck.id } }),
      prisma.truck.findUniqueOrThrow({ where: { id: breachTruck.id } }),
    ])
    expect(storedBreakdown).toMatchObject({ status: 'OUT_OF_SERVICE', version: 2 })
    expect(storedDelay).toMatchObject({ status: 'AVAILABLE', version: 1 })
    expect(storedBreach).toMatchObject({ status: 'MAINTENANCE', version: 2 })
    expect(
      await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED', entityId: breakdownTruck.id } }),
    ).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED', entityId: delayTruck.id } })).toBe(0)
    expect(await prisma.auditLog.count({ where: { action: 'TRUCK_STATUS_CHANGED', entityId: breachTruck.id } })).toBe(1)

    const filtered = await request(app).get('/api/v1/disruptions').query({ type: 'BREAKDOWN' })
    expect(filtered.status).toBe(200)
    expect(filtered.body.meta.total).toBe(1)
    expect(filtered.body.data[0]).toMatchObject({ id: breakdownId, type: 'BREAKDOWN', status: 'DETECTED' })

    const detail = await request(app).get(`/api/v1/disruptions/${delayId}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data).toMatchObject({
      id: delayId,
      type: 'DELAY',
      truckId: delayTruck.id,
      affectedShipments: [],
      rescuePlans: [],
    })

    const patched = await request(app)
      .patch(`/api/v1/disruptions/${delayId}`)
      .send({ description: 'Delay resolved after route rebooking.' })
    expect(patched.status).toBe(200)
    expect(patched.body.data.description).toBe('Delay resolved after route rebooking.')

    const removed = await request(app).delete(`/api/v1/disruptions/${breachId}`)
    expect(removed.status).toBe(200)
    expect(removed.body.data).toEqual({ id: breachId })
    expect(await prisma.emergency.count({ where: { id: { in: [breakdownId, delayId, breachId] } } })).toBe(2)
  })

  it('returns revision and disruptionId on v1 plans and rejects using expectedRevision', async () => {
    const { affected } = await setupScenario()
    const disruptionId = await createDisruptionV1(affected.id)
    const plan = await generatePlanV1(disruptionId)
    expect(plan).toMatchObject({
      disruptionId,
      revision: 1,
      status: 'PENDING_APPROVAL',
      complete: true,
    })
    expect(plan).not.toHaveProperty('version')

    const plans = await request(app).get(`/api/v1/disruptions/${disruptionId}/rescue-plans`)
    expect(plans.status).toBe(200)
    expect(plans.body.data).toHaveLength(1)
    expect(plans.body.data[0]).toMatchObject({ rescuePlanId: plan.rescuePlanId, disruptionId, revision: 1 })

    const detail = await request(app).get(`/api/v1/rescue-plans/${plan.rescuePlanId}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data).toMatchObject({ rescuePlanId: plan.rescuePlanId, disruptionId, revision: 1 })
    expect(detail.body.data).not.toHaveProperty('version')
    expect(detail.body.data).not.toHaveProperty('emergencyId')

    const disruptionDetail = await request(app).get(`/api/v1/disruptions/${disruptionId}`)
    expect(disruptionDetail.status).toBe(200)
    expect(disruptionDetail.body.data.rescuePlans[0]).toMatchObject({
      rescuePlanId: plan.rescuePlanId,
      disruptionId,
      revision: 1,
    })
    expect(disruptionDetail.body.data.rescuePlans[0]).not.toHaveProperty('version')

    const reject = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/reject`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-reject', reason: 'Alternative transport arranged.' })
    expect(reject.status).toBe(200)
    expect(reject.body.data).toMatchObject({
      rescuePlanId: plan.rescuePlanId,
      disruptionId,
      revision: 2,
      status: 'REJECTED',
      dispatcher: 'dispatcher-reject',
      reason: 'Alternative transport arranged.',
    })
    const storedPlan = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: plan.rescuePlanId } })
    expect(storedPlan).toMatchObject({ status: 'REJECTED', revision: 2 })
    const storedEmergency = await prisma.emergency.findUniqueOrThrow({ where: { id: disruptionId } })
    expect(storedEmergency.status).toBe('REJECTED')
    expect(
      await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_REJECTED', entityId: plan.rescuePlanId } }),
    ).toBe(1)

    const staleReject = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/reject`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-reject', reason: 'Retry.' })
    expect(staleReject.status).toBe(409)
    expect(staleReject.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')
    const conflicts = await prisma.auditLog.findMany({
      where: { action: 'RESCUE_PLAN_CONFLICT', entityId: plan.rescuePlanId },
    })
    expect(conflicts).toHaveLength(1)
    expect(conflicts[0]?.metadata).toMatchObject({ reason: 'RESCUE_PLAN_ALREADY_PROCESSED', mode: 'REJECT' })

    const approveRejected = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/approve`)
      .send({ expectedRevision: 2, dispatcher: 'dispatcher-approve' })
    expect(approveRejected.status).toBe(409)
    expect(approveRejected.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')
    expect(mailClient.attempts).toBe(0)
  })

  it('approves to APPROVED/RESERVED without email, executes to DISPATCHED with one email and blocks stale/duplicate decisions', async () => {
    const { affected, cargo, rescue } = await setupScenario()
    const disruptionId = await createDisruptionV1(affected.id)
    const plan = await generatePlanV1(disruptionId)

    const approve = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'approver-1' })
    expect(approve.status).toBe(200)
    expect(approve.body.data).toMatchObject({
      rescuePlanId: plan.rescuePlanId,
      disruptionId,
      revision: 2,
      status: 'APPROVED',
      approvedBy: 'approver-1',
      allocations: [
        {
          truckId: rescue.id,
          truckNumber: 'TRUCK-V1-RESCUE',
          shipmentId: cargo.shipment.id,
          palletCount: 4,
          status: 'RESERVED',
        },
      ],
    })
    expect(mailClient.attempts).toBe(0)

    const storedPlan = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: plan.rescuePlanId } })
    expect(storedPlan).toMatchObject({ status: 'APPROVED', revision: 2, approvedBy: 'approver-1' })
    const storedEmergency = await prisma.emergency.findUniqueOrThrow({ where: { id: disruptionId } })
    expect(storedEmergency.status).toBe('APPROVED')
    const rescueAllocations = await prisma.rescueAllocation.findMany({ where: { rescuePlanId: plan.rescuePlanId } })
    expect(rescueAllocations).toHaveLength(1)
    expect(rescueAllocations[0]?.status).toBe('RESERVED')
    const sourceAllocation = await prisma.bookingAllocation.findUniqueOrThrow({ where: { id: cargo.allocation.id } })
    expect(sourceAllocation.status).toBe('TRANSFERRED')
    expect(sourceAllocation.releasedAt).not.toBeNull()

    const rescueTruck = await request(app).get(`/api/v1/trucks/${rescue.id}`)
    expect(rescueTruck.body.data).toMatchObject({ allocatedPallets: 4, availablePallets: 2 })
    const affectedTruck = await request(app).get(`/api/v1/trucks/${affected.id}`)
    expect(affectedTruck.body.data.allocatedPallets).toBe(0)
    expect(
      await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_APPROVED', entityId: plan.rescuePlanId } }),
    ).toBe(1)
    expect(
      await prisma.auditLog.count({
        where: { action: 'RESCUE_ALLOCATION_RESERVED', entityId: rescueAllocations[0]?.id },
      }),
    ).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'ALLOCATION_TRANSFERRED' } })).toBe(1)
    expect(
      await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_DISPATCHED', entityId: plan.rescuePlanId } }),
    ).toBe(0)

    const staleApprove = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'approver-2' })
    expect(staleApprove.status).toBe(409)
    expect(staleApprove.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')
    expect(mailClient.attempts).toBe(0)
    expect(await prisma.rescueAllocation.count({ where: { status: 'DISPATCHED' } })).toBe(0)

    const execute = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/execute`)
      .send({ expectedRevision: 2, dispatcher: 'executor-1' })
    expect(execute.status).toBe(200)
    expect(execute.body.data).toMatchObject({
      rescuePlanId: plan.rescuePlanId,
      disruptionId,
      revision: 3,
      status: 'DISPATCHED',
      approvedBy: 'approver-1',
      allocations: [
        {
          truckId: rescue.id,
          truckNumber: 'TRUCK-V1-RESCUE',
          shipmentId: cargo.shipment.id,
          palletCount: 4,
          status: 'DISPATCHED',
        },
      ],
    })
    expect(mailClient.attempts).toBe(1)
    expect(mailClient.messages).toHaveLength(1)
    expect(mailClient.messages[0]).toMatchObject({ subject: 'Rescue plan dispatched: TRUCK-V1-AFFECTED' })
    expect(mailClient.messages[0]?.text).toContain(`Rescue plan ID: ${plan.rescuePlanId}`)
    expect(mailClient.messages[0]?.text).toContain('Status: DISPATCHED')
    expect(mailClient.messages[0]?.text).toContain('Approved by: approver-1')

    const dispatchedPlan = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: plan.rescuePlanId } })
    expect(dispatchedPlan).toMatchObject({ status: 'DISPATCHED', revision: 3 })
    const dispatchedEmergency = await prisma.emergency.findUniqueOrThrow({ where: { id: disruptionId } })
    expect(dispatchedEmergency.status).toBe('DISPATCHED')
    expect(
      await prisma.rescueAllocation.count({ where: { rescuePlanId: plan.rescuePlanId, status: 'DISPATCHED' } }),
    ).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'ALLOCATION_TRANSFERRED' } })).toBe(1)
    expect(
      await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_DISPATCHED', entityId: plan.rescuePlanId } }),
    ).toBe(1)
    expect(
      await prisma.auditLog.count({
        where: { action: 'RESCUE_ALLOCATION_DISPATCHED', entityId: rescueAllocations[0]?.id },
      }),
    ).toBe(1)

    for (const revision of [2, 3]) {
      const duplicateExecute = await request(app)
        .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/execute`)
        .send({ expectedRevision: revision, dispatcher: 'executor-2' })
      expect(duplicateExecute.status).toBe(409)
      expect(duplicateExecute.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')
    }
    expect(mailClient.attempts).toBe(1)
    expect(
      await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_CONFLICT', entityId: plan.rescuePlanId } }),
    ).toBe(3)
  })

  it('lets exactly one concurrent approve and one concurrent execute win with one dispatch email', async () => {
    const { affected } = await setupScenario()
    const disruptionId = await createDisruptionV1(affected.id)
    const plan = await generatePlanV1(disruptionId)

    const approveResponses = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        request(app)
          .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/approve`)
          .send({ expectedRevision: 1, dispatcher: `approver-${index}` }),
      ),
    )
    const approveWins = approveResponses.filter((res) => res.status === 200)
    const approveConflicts = approveResponses.filter((res) => res.status === 409)
    expect(approveWins).toHaveLength(1)
    expect(approveConflicts).toHaveLength(4)
    expect(approveConflicts.every((res) => res.body.error.code === 'RESCUE_PLAN_ALREADY_PROCESSED')).toBe(true)
    expect(mailClient.attempts).toBe(0)

    const approvedPlan = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: plan.rescuePlanId } })
    expect(approvedPlan).toMatchObject({ status: 'APPROVED', revision: 2 })
    expect(
      await prisma.rescueAllocation.count({ where: { rescuePlanId: plan.rescuePlanId, status: 'RESERVED' } }),
    ).toBe(1)

    const executeResponses = await Promise.all(
      Array.from({ length: 5 }, (_, index) =>
        request(app)
          .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/execute`)
          .send({ expectedRevision: 2, dispatcher: `executor-${index}` }),
      ),
    )
    const executeWins = executeResponses.filter((res) => res.status === 200)
    const executeConflicts = executeResponses.filter((res) => res.status === 409)
    expect(executeWins).toHaveLength(1)
    expect(executeConflicts).toHaveLength(4)
    expect(executeConflicts.every((res) => res.body.error.code === 'RESCUE_PLAN_ALREADY_PROCESSED')).toBe(true)
    expect(mailClient.attempts).toBe(1)
    expect(mailClient.messages).toHaveLength(1)

    const dispatchedPlan = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: plan.rescuePlanId } })
    expect(dispatchedPlan).toMatchObject({ status: 'DISPATCHED', revision: 3 })
    expect(
      await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_APPROVED', entityId: plan.rescuePlanId } }),
    ).toBe(1)
    expect(
      await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_DISPATCHED', entityId: plan.rescuePlanId } }),
    ).toBe(1)
    expect(await prisma.auditLog.count({ where: { action: 'ALLOCATION_TRANSFERRED' } })).toBe(1)
    expect(
      await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_CONFLICT', entityId: plan.rescuePlanId } }),
    ).toBe(8)
  })

  it('revalidates candidate capacity on approve and availability/temperature on execute', async () => {
    const capacityScenario = await setupScenario({ suffix: '-CAP' })
    const capacityDisruptionId = await createDisruptionV1(capacityScenario.affected.id)
    const capacityPlan = await generatePlanV1(capacityDisruptionId)
    await createBookedCargo({
      truckId: capacityScenario.rescue.id,
      reference: 'SHIP-V1-FILL-RACE',
      palletCount: 5,
    })
    const capacityApprove = await request(app)
      .post(`/api/v1/rescue-plans/${capacityPlan.rescuePlanId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'approver-cap' })
    expect(capacityApprove.status).toBe(409)
    expect(capacityApprove.body.error.code).toBe('RESCUE_CAPACITY_CHANGED')
    const capacityPlanRow = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: capacityPlan.rescuePlanId } })
    expect(capacityPlanRow).toMatchObject({ status: 'PENDING_APPROVAL', revision: 1 })
    expect(await prisma.rescueAllocation.count({ where: { status: 'RESERVED' } })).toBe(0)
    const capacityConflict = await prisma.auditLog.findFirst({
      where: { action: 'RESCUE_PLAN_CONFLICT', entityId: capacityPlan.rescuePlanId },
    })
    expect(capacityConflict?.metadata).toMatchObject({ reason: 'RESCUE_CAPACITY_CHANGED', mode: 'APPROVE' })
    expect(mailClient.attempts).toBe(0)

    const executeScenario = await setupScenario({ suffix: '-EXECUTE' })
    const executeDisruptionId = await createDisruptionV1(executeScenario.affected.id)
    const executePlan = await generatePlanV1(executeDisruptionId)
    const approve = await request(app)
      .post(`/api/v1/rescue-plans/${executePlan.rescuePlanId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'approver-exec' })
    expect(approve.status).toBe(200)
    expect(mailClient.attempts).toBe(0)

    const maintenance = await request(app)
      .patch(`/api/v1/trucks/${executeScenario.rescue.id}`)
      .send({ status: 'MAINTENANCE' })
    expect(maintenance.status).toBe(200)
    const blockedByAvailability = await request(app)
      .post(`/api/v1/rescue-plans/${executePlan.rescuePlanId}/execute`)
      .send({ expectedRevision: 2, dispatcher: 'executor-exec' })
    expect(blockedByAvailability.status).toBe(409)
    expect(blockedByAvailability.body.error.code).toBe('RESCUE_CAPACITY_CHANGED')

    await request(app).patch(`/api/v1/trucks/${executeScenario.rescue.id}`).send({ status: 'AVAILABLE' })
    await request(app)
      .patch(`/api/v1/trucks/${executeScenario.rescue.id}`)
      .send({ temperatureZones: [{ minTemp: 2, maxTemp: 8 }] })
    const blockedByTemperature = await request(app)
      .post(`/api/v1/rescue-plans/${executePlan.rescuePlanId}/execute`)
      .send({ expectedRevision: 2, dispatcher: 'executor-exec' })
    expect(blockedByTemperature.status).toBe(409)
    expect(blockedByTemperature.body.error.code).toBe('RESCUE_CAPACITY_CHANGED')

    const stillApproved = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: executePlan.rescuePlanId } })
    expect(stillApproved).toMatchObject({ status: 'APPROVED', revision: 2 })
    expect(
      await prisma.rescueAllocation.count({ where: { rescuePlanId: executePlan.rescuePlanId, status: 'RESERVED' } }),
    ).toBe(1)
    expect(mailClient.attempts).toBe(0)

    await request(app)
      .patch(`/api/v1/trucks/${executeScenario.rescue.id}`)
      .send({ temperatureZones: [{ minTemp: -25, maxTemp: -15 }] })
    const execute = await request(app)
      .post(`/api/v1/rescue-plans/${executePlan.rescuePlanId}/execute`)
      .send({ expectedRevision: 2, dispatcher: 'executor-exec' })
    expect(execute.status).toBe(200)
    expect(execute.body.data).toMatchObject({ status: 'DISPATCHED', revision: 3 })
    expect(mailClient.attempts).toBe(1)
    const executeConflict = await prisma.auditLog.findFirst({
      where: { action: 'RESCUE_PLAN_CONFLICT', entityId: executePlan.rescuePlanId },
    })
    expect(executeConflict?.metadata).toMatchObject({ reason: 'RESCUE_CAPACITY_CHANGED', mode: 'EXECUTE' })
  })

  it('rejects incomplete plans and blocks booking cancellation while rescue allocations are active', async () => {
    const incomplete = await setupScenario({ cargoPallets: 6, rescueCapacity: 4, suffix: '-INCOMPLETE' })
    const incompleteDisruptionId = await createDisruptionV1(incomplete.affected.id)
    const incompletePlan = await generatePlanV1(incompleteDisruptionId)
    expect(incompletePlan.complete).toBe(false)
    const incompleteApprove = await request(app)
      .post(`/api/v1/rescue-plans/${incompletePlan.rescuePlanId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'approver-incomplete' })
    expect(incompleteApprove.status).toBe(422)
    expect(incompleteApprove.body.error.code).toBe('TRUCK_NOT_ELIGIBLE')
    const incompleteRow = await prisma.rescuePlan.findUniqueOrThrow({ where: { id: incompletePlan.rescuePlanId } })
    expect(incompleteRow).toMatchObject({ status: 'PENDING_APPROVAL', revision: 1 })
    expect(await prisma.auditLog.count({ where: { action: 'RESCUE_PLAN_CONFLICT' } })).toBe(0)

    const cancelScenario = await setupScenario({ suffix: '-CANCEL' })
    const disruptionId = await createDisruptionV1(cancelScenario.affected.id)
    const plan = await generatePlanV1(disruptionId)
    const approve = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'approver-cancel' })
    expect(approve.status).toBe(200)

    const blockedPatch = await request(app)
      .patch(`/api/v1/bookings/${cancelScenario.cargo.booking.id}`)
      .send(bookingPayload(cancelScenario.cargo.shipment.reference, 4))
    expect(blockedPatch.status).toBe(409)
    expect(blockedPatch.body.error.code).toBe('BOOKING_NOT_EDITABLE')
    expect(
      await prisma.rescueAllocation.findUniqueOrThrow({
        where: {
          id: (await prisma.rescueAllocation.findFirstOrThrow({ where: { rescuePlanId: plan.rescuePlanId } })).id,
        },
      }),
    ).toMatchObject({ status: 'RESERVED', sourceAllocationId: cancelScenario.cargo.allocation.id })

    const blockedReserved = await request(app).post(`/api/v1/bookings/${cancelScenario.cargo.booking.id}/cancel`)
    expect(blockedReserved.status).toBe(409)
    expect(blockedReserved.body.error.code).toBe('BOOKING_NOT_EDITABLE')
    expect(await prisma.booking.findUniqueOrThrow({ where: { id: cancelScenario.cargo.booking.id } })).toMatchObject({
      status: 'CONFIRMED',
    })
    expect(
      await prisma.auditLog.count({
        where: { action: 'ALLOCATION_RELEASED', entityId: cancelScenario.cargo.allocation.id },
      }),
    ).toBe(0)

    const execute = await request(app)
      .post(`/api/v1/rescue-plans/${plan.rescuePlanId}/execute`)
      .send({ expectedRevision: 2, dispatcher: 'executor-cancel' })
    expect(execute.status).toBe(200)

    const blockedDispatched = await request(app).post(`/api/v1/bookings/${cancelScenario.cargo.booking.id}/cancel`)
    expect(blockedDispatched.status).toBe(409)
    expect(blockedDispatched.body.error.code).toBe('BOOKING_NOT_EDITABLE')
    expect(await prisma.booking.findUniqueOrThrow({ where: { id: cancelScenario.cargo.booking.id } })).toMatchObject({
      status: 'CONFIRMED',
    })
  })

  it('keeps an approved disruption protected when a competing plan is rejected and blocks deleting active rescues', async () => {
    const { affected } = await setupScenario({ suffix: '-COMPETE' })
    const disruptionId = await createDisruptionV1(affected.id)
    const planA = await generatePlanV1(disruptionId)
    const planB = await generatePlanV1(disruptionId)
    expect(planB.rescuePlanId).not.toBe(planA.rescuePlanId)

    const approveA = await request(app)
      .post(`/api/v1/rescue-plans/${planA.rescuePlanId}/approve`)
      .send({ expectedRevision: 1, dispatcher: 'approver-a' })
    expect(approveA.status).toBe(200)

    const rejectB = await request(app)
      .post(`/api/v1/rescue-plans/${planB.rescuePlanId}/reject`)
      .send({ expectedRevision: 1, dispatcher: 'rejector-b', reason: 'Competing plan withdrawn.' })
    expect(rejectB.status).toBe(200)
    expect((await prisma.emergency.findUniqueOrThrow({ where: { id: disruptionId } })).status).toBe('APPROVED')

    const deleteApproved = await request(app).delete(`/api/v1/rescue-plans/${planA.rescuePlanId}`)
    expect(deleteApproved.status).toBe(409)
    expect(deleteApproved.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')
    expect(await prisma.rescuePlan.count({ where: { id: planA.rescuePlanId } })).toBe(1)

    const deleteDisruption = await request(app).delete(`/api/v1/disruptions/${disruptionId}`)
    expect(deleteDisruption.status).toBe(409)
    expect(deleteDisruption.body.error.code).toBe('RESCUE_PLAN_ALREADY_PROCESSED')
    expect(await prisma.emergency.count({ where: { id: disruptionId } })).toBe(1)
    expect(await prisma.rescueAllocation.count({ where: { status: 'RESERVED' } })).toBe(1)
    expect(mailClient.attempts).toBe(0)
  })

  it('keeps legacy /api rescue responses on version and one-step approve', async () => {
    const { affected } = await setupScenario({ suffix: '-LEGACY' })
    const disruptionId = await createDisruptionV1(affected.id)
    const plan = await generatePlanV1(disruptionId)
    const legacyDetail = await request(app).get(`/api/rescue-plans/${plan.rescuePlanId}`)
    expect(legacyDetail.status).toBe(200)
    expect(legacyDetail.body.data).toMatchObject({
      rescuePlanId: plan.rescuePlanId,
      emergencyId: disruptionId,
      version: 1,
    })
    expect(legacyDetail.body.data).not.toHaveProperty('revision')
    expect(legacyDetail.body.data).not.toHaveProperty('disruptionId')

    const legacyApprove = await request(app)
      .post(`/api/rescue-plans/${plan.rescuePlanId}/approve`)
      .send({ expectedVersion: 1, dispatcher: 'legacy-approver' })
    expect(legacyApprove.status).toBe(200)
    expect(legacyApprove.body.data).toEqual({
      rescuePlanId: plan.rescuePlanId,
      status: 'DISPATCHED',
      approvedBy: 'legacy-approver',
      allocations: [
        {
          truckId: expect.any(String),
          truckNumber: 'TRUCK-V1-RESCUE-LEGACY',
          shipmentId: expect.any(String),
          palletCount: 4,
        },
      ],
    })
    expect(mailClient.attempts).toBe(1)
  })
})
