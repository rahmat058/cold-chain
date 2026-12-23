import request from 'supertest'
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../../src/app.js'
import { prisma } from '../../src/bootstrap/database.js'
import { env } from '../../src/bootstrap/env.js'
import { setMailClient, type MailClient, type MailMessage } from '../../src/shared/mail.js'
import { bookingPayload, createTestTruck, resetDatabase } from './helpers.js'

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

describe('booking confirmation mail integration', () => {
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

  it('sends one confirmation email for a new booking and none on idempotent replay or key reuse', async () => {
    await createTestTruck({ truckNumber: 'TRUCK-MAIL', totalCapacity: 10 })
    const payload = bookingPayload('SHIP-MAIL-INT-1', 4)

    const created = await request(app).post('/api/v1/bookings').set('Idempotency-Key', 'mail-create-key').send(payload)
    expect(created.status).toBe(201)
    expect(mailClient.attempts).toBe(1)
    expect(mailClient.messages).toHaveLength(1)
    expect(mailClient.messages[0]).toMatchObject({
      from: env.mailFrom,
      to: env.bookingConfirmationTo,
      subject: 'Booking confirmed: SHIP-MAIL-INT-1',
    })
    expect(mailClient.messages[0]?.text).toContain(`Booking ID: ${created.body.data.bookingId}`)
    expect(mailClient.messages[0]?.text).toContain('- TRUCK-MAIL: 4 pallets')

    const replay = await request(app).post('/api/v1/bookings').set('Idempotency-Key', 'mail-create-key').send(payload)
    expect(replay.status).toBe(201)
    expect(replay.body.data.bookingId).toBe(created.body.data.bookingId)
    expect(mailClient.attempts).toBe(1)
    expect(mailClient.messages).toHaveLength(1)

    const conflict = await request(app)
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'mail-create-key')
      .send(bookingPayload('SHIP-MAIL-INT-1', 5))
    expect(conflict.status).toBe(409)
    expect(mailClient.attempts).toBe(1)

    const second = await request(app)
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'mail-create-key-2')
      .send(bookingPayload('SHIP-MAIL-INT-2', 2))
    expect(second.status).toBe(201)
    expect(mailClient.attempts).toBe(2)
    expect(mailClient.messages).toHaveLength(2)
    expect(mailClient.messages[1]?.subject).toBe('Booking confirmed: SHIP-MAIL-INT-2')
  })

  it('does not send an email when booking creation rolls back', async () => {
    await createTestTruck({ truckNumber: 'TRUCK-MAIL-SMALL', totalCapacity: 2 })

    const failed = await request(app)
      .post('/api/v1/bookings')
      .set('Idempotency-Key', 'mail-rollback-key')
      .send(bookingPayload('SHIP-MAIL-ROLLBACK', 3))

    expect(failed.status).toBe(409)
    expect(failed.body.error.code).toBe('INSUFFICIENT_CAPACITY')
    expect(mailClient.attempts).toBe(0)
    expect(mailClient.messages).toHaveLength(0)
    expect(await prisma.booking.count()).toBe(0)
  })

  it('keeps the booking successful when mail delivery fails and never retries on replay', async () => {
    mailClient.fail = true
    await createTestTruck({ truckNumber: 'TRUCK-MAIL-FAIL', totalCapacity: 10 })
    const payload = bookingPayload('SHIP-MAIL-FAIL', 3)

    const created = await request(app).post('/api/v1/bookings').set('Idempotency-Key', 'mail-fail-key').send(payload)
    expect(created.status).toBe(201)
    expect(mailClient.attempts).toBe(1)
    expect(await prisma.booking.count()).toBe(1)

    const replay = await request(app).post('/api/v1/bookings').set('Idempotency-Key', 'mail-fail-key').send(payload)
    expect(replay.status).toBe(201)
    expect(replay.body.data.bookingId).toBe(created.body.data.bookingId)
    expect(mailClient.attempts).toBe(1)
  })

  it('sends exactly one email for concurrent same-key requests', async () => {
    await createTestTruck({ truckNumber: 'TRUCK-MAIL-RACE', totalCapacity: 10 })
    const payload = bookingPayload('SHIP-MAIL-RACE', 4)

    const [first, second] = await Promise.all([
      request(app).post('/api/v1/bookings').set('Idempotency-Key', 'mail-race-key').send(payload),
      request(app).post('/api/v1/bookings').set('Idempotency-Key', 'mail-race-key').send(payload),
    ])

    expect([first.status, second.status]).toEqual([201, 201])
    expect(first.body.data.bookingId).toBe(second.body.data.bookingId)
    expect(mailClient.attempts).toBe(1)
    expect(mailClient.messages).toHaveLength(1)
  })
})
