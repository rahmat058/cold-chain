import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { setMailClient, type MailClient, type MailMessage } from '../../src/shared/mail.js'
import { resetDatabase } from './helpers.js'

class FakeMailClient implements MailClient {
  messages: MailMessage[] = []
  attempts = 0

  async send(message: MailMessage): Promise<void> {
    this.attempts += 1
    this.messages.push(message)
  }
}

const app = buildApp()

describe('simulation endpoints integration', () => {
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

  it('runs flash-surge concurrently without overselling and cleans up the synthetic truck', async () => {
    const response = await request(app)
      .post('/api/v1/simulations/flash-surge')
      .send({ attempts: 6, palletCount: 1, capacity: 3 })
    expect(response.status).toBe(200)
    expect(response.body.data).toMatchObject({
      scenario: 'flash-surge',
      attempts: 6,
      succeeded: 3,
      conflicted: 3,
      failed: 0,
      capacity: 3,
      palletCount: 1,
      allocatedPallets: 3,
      oversold: false,
    })
    expect(typeof response.body.data.simulationId).toBe('string')
    expect(response.body.data.durationMs).toBeGreaterThanOrEqual(0)
    expect(mailClient.attempts).toBe(0)
    expect(await prisma.truck.count()).toBe(0)
    expect(await prisma.booking.count()).toBe(0)
    expect(await prisma.shipment.count()).toBe(0)
    expect(
      await prisma.auditLog.count({
        where: { action: 'SIMULATION_FLASH_SURGE_COMPLETED', entityId: response.body.data.simulationId as string },
      }),
    ).toBe(1)
  })

  it('supports partial-pallet demand and bounded defaults for flash-surge', async () => {
    const partial = await request(app)
      .post('/api/v1/simulations/flash-surge')
      .send({ attempts: 5, palletCount: 2, capacity: 5 })
    expect(partial.status).toBe(200)
    expect(partial.body.data).toMatchObject({
      attempts: 5,
      succeeded: 2,
      conflicted: 3,
      failed: 0,
      capacity: 5,
      palletCount: 2,
      allocatedPallets: 4,
      oversold: false,
    })
    expect(await prisma.truck.count()).toBe(0)

    const defaults = await request(app).post('/api/v1/simulations/flash-surge').send({})
    expect(defaults.status).toBe(200)
    expect(defaults.body.data).toMatchObject({
      attempts: 8,
      succeeded: 4,
      conflicted: 4,
      failed: 0,
      capacity: 4,
      palletCount: 1,
      allocatedPallets: 4,
      oversold: false,
    })
    expect(await prisma.truck.count()).toBe(0)
  })

  it('runs retry-storm with one booking across concurrent identical-key retries', async () => {
    const response = await request(app).post('/api/v1/simulations/retry-storm').send({ attempts: 8, palletCount: 2 })
    expect(response.status).toBe(200)
    expect(response.body.data).toMatchObject({
      scenario: 'retry-storm',
      attempts: 8,
      created: 1,
      replayed: 7,
      conflicted: 0,
      failed: 0,
      distinctBookingIds: 1,
      allocatedPallets: 2,
      idempotencyHeld: true,
    })
    expect(typeof response.body.data.simulationId).toBe('string')
    expect(mailClient.attempts).toBe(0)
    expect(await prisma.truck.count()).toBe(0)
    expect(await prisma.booking.count()).toBe(0)
    expect(await prisma.shipment.count()).toBe(0)
    expect(
      await prisma.auditLog.count({
        where: { action: 'SIMULATION_RETRY_STORM_COMPLETED', entityId: response.body.data.simulationId as string },
      }),
    ).toBe(1)
  })

  it('validates bounded simulation payloads', async () => {
    const tooFewAttempts = await request(app).post('/api/v1/simulations/retry-storm').send({ attempts: 1 })
    expect(tooFewAttempts.status).toBe(400)
    expect(tooFewAttempts.body.error.code).toBe('VALIDATION_ERROR')

    const tooManyAttempts = await request(app).post('/api/v1/simulations/flash-surge').send({ attempts: 21 })
    expect(tooManyAttempts.status).toBe(400)

    const badPallets = await request(app).post('/api/v1/simulations/flash-surge').send({ palletCount: 21 })
    expect(badPallets.status).toBe(400)

    const capacityNotSmaller = await request(app)
      .post('/api/v1/simulations/flash-surge')
      .send({ attempts: 3, palletCount: 2, capacity: 6 })
    expect(capacityNotSmaller.status).toBe(400)

    const unknownField = await request(app)
      .post('/api/v1/simulations/retry-storm')
      .send({ attempts: 4, unexpected: true })
    expect(unknownField.status).toBe(400)
    expect(await prisma.truck.count()).toBe(0)
  })
})
