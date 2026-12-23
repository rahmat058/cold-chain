import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { env } from '../../src/bootstrap/env.js'
import { setMailClient, type MailClient, type MailMessage } from '../../src/shared/mail.js'
import { createBookedCargo, createTestTruck, resetDatabase } from './helpers.js'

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

const setupRescueScenario = async (
  options: { cargoPallets?: number; rescueCapacity?: number; suffix?: string } = {},
) => {
  const suffix = options.suffix ?? ''
  const affected = await createTestTruck({ truckNumber: `TRUCK-AFFECTED${suffix}`, totalCapacity: 10 })
  await createBookedCargo({
    truckId: affected.id,
    reference: `SHIP-AFFECTED${suffix}`,
    palletCount: options.cargoPallets ?? 4,
  })
  const rescue = await createTestTruck({
    truckNumber: `TRUCK-RESCUE${suffix}`,
    totalCapacity: options.rescueCapacity ?? 6,
    latitude: 23.82,
    longitude: 90.42,
  })
  const disruption = await request(app)
    .post('/api/v1/disruptions')
    .set('Idempotency-Key', `rescue-mail-disruption-${randomUUID()}`)
    .send({
      truckId: affected.id,
      type: 'COOLING_FAILURE',
      severity: 'CRITICAL',
      description: 'Cooling unit stopped responding.',
      observedTemp: -5,
    })
  expect(disruption.status).toBe(201)
  return { disruptionId: disruption.body.data.id as string, rescue }
}

const generatePlan = async (disruptionId: string) => {
  const res = await request(app).post(`/api/v1/disruptions/${disruptionId}/rescue-plans/generate`).send({})
  expect(res.status).toBe(201)
  return res.body.data.rescuePlanId as string
}

const approvePlan = (planId: string, dispatcher: string) =>
  request(app).post(`/api/v1/rescue-plans/${planId}/approve`).send({ expectedRevision: 1, dispatcher })

const executePlan = (planId: string, dispatcher: string, expectedRevision = 2) =>
  request(app).post(`/api/v1/rescue-plans/${planId}/execute`).send({ expectedRevision, dispatcher })

describe('rescue dispatch mail integration', () => {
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

  it('sends one dispatch email when a plan is executed and none on retry', async () => {
    const { disruptionId } = await setupRescueScenario()
    const planId = await generatePlan(disruptionId)
    expect(mailClient.attempts).toBe(0)

    const approved = await approvePlan(planId, 'dispatcher-1')
    expect(approved.status).toBe(200)
    expect(mailClient.attempts).toBe(0)

    const executed = await executePlan(planId, 'dispatcher-1')
    expect(executed.status).toBe(200)
    expect(mailClient.attempts).toBe(1)
    expect(mailClient.messages).toHaveLength(1)
    expect(mailClient.messages[0]).toMatchObject({
      from: env.mailFrom,
      to: env.rescueDispatchTo,
      subject: 'Rescue plan dispatched: TRUCK-AFFECTED',
    })
    expect(mailClient.messages[0]?.text).toContain(`Rescue plan ID: ${planId}`)
    expect(mailClient.messages[0]?.text).toContain('Status: DISPATCHED')
    expect(mailClient.messages[0]?.text).toContain(`Emergency ID: ${disruptionId}`)
    expect(mailClient.messages[0]?.text).toContain('Affected truck: TRUCK-AFFECTED')
    expect(mailClient.messages[0]?.text).toContain('Approved by: dispatcher-1')
    expect(mailClient.messages[0]?.text).toContain('Pallets dispatched: 4')
    expect(mailClient.messages[0]?.text).toContain('- TRUCK-RESCUE: 4 pallets (SHIP-AFFECTED)')

    const retry = await executePlan(planId, 'dispatcher-2', 3)
    expect(retry.status).toBe(409)
    expect(mailClient.attempts).toBe(1)
  })

  it('sends no email for failed approvals or rejected plans', async () => {
    const incomplete = await setupRescueScenario({ cargoPallets: 6, rescueCapacity: 4 })
    const incompletePlanId = await generatePlan(incomplete.disruptionId)

    const refused = await approvePlan(incompletePlanId, 'dispatcher-1')
    expect(refused.status).toBe(422)
    expect(mailClient.attempts).toBe(0)

    const rejected = await request(app)
      .post(`/api/v1/rescue-plans/${incompletePlanId}/reject`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-1', reason: 'Insufficient capacity.' })
    expect(rejected.status).toBe(200)
    expect(mailClient.attempts).toBe(0)

    const complete = await setupRescueScenario({ suffix: '-2' })
    const completePlanId = await generatePlan(complete.disruptionId)
    const rejectedComplete = await request(app)
      .post(`/api/v1/rescue-plans/${completePlanId}/reject`)
      .send({ expectedRevision: 1, dispatcher: 'dispatcher-1', reason: 'Alternative transport arranged.' })
    expect(rejectedComplete.status).toBe(200)
    expect(mailClient.attempts).toBe(0)
  })

  it('keeps the execution successful when mail delivery fails', async () => {
    mailClient.fail = true
    const { disruptionId } = await setupRescueScenario()
    const planId = await generatePlan(disruptionId)
    expect((await approvePlan(planId, 'dispatcher-1')).status).toBe(200)

    const executed = await executePlan(planId, 'dispatcher-1')
    expect(executed.status).toBe(200)
    expect(executed.body.data.status).toBe('DISPATCHED')
    expect(mailClient.attempts).toBe(1)
    expect(mailClient.messages).toHaveLength(0)
  })

  it('sends exactly one email when concurrent executions race', async () => {
    const { disruptionId } = await setupRescueScenario()
    const planId = await generatePlan(disruptionId)
    expect((await approvePlan(planId, 'dispatcher-1')).status).toBe(200)

    const [first, second] = await Promise.all([
      executePlan(planId, 'dispatcher-a', 2),
      executePlan(planId, 'dispatcher-b', 2),
    ])

    expect([first.status, second.status].sort()).toEqual([200, 409])
    expect(mailClient.attempts).toBe(1)
    expect(mailClient.messages).toHaveLength(1)
  })
})
