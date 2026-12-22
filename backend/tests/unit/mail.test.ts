import { afterEach, describe, expect, it } from 'vitest'
import { buildBookingConfirmationMessage } from '../../src/features/bookings/bookings.mail.js'
import type { BookingCreationDto, CreateBookingInput } from '../../src/features/bookings/bookings.types.js'
import { buildRescueDispatchMessage } from '../../src/features/rescue/rescue.mail.js'
import { sendMail, setMailClient, type MailClient, type MailMessage } from '../../src/shared/mail.js'

const input: CreateBookingInput = {
  shipment: {
    reference: 'SHIP-MAIL-001',
    palletCount: 6,
    requiredMinTemp: -22,
    requiredMaxTemp: -18,
    origin: 'Dhaka',
    destination: 'Chattogram',
    urgency: 'HIGH',
    deliveryBy: '2026-12-30T10:00:00.000Z',
  },
}

const response: BookingCreationDto = {
  bookingId: '11111111-1111-4111-8111-111111111111',
  shipmentId: '22222222-2222-4222-8222-222222222222',
  status: 'CONFIRMED',
  allocations: [
    { truckId: '33333333-3333-4333-8333-333333333333', truckNumber: 'TRUCK-A', palletCount: 4 },
    { truckId: '44444444-4444-4444-8444-444444444444', truckNumber: 'TRUCK-B', palletCount: 2 },
  ],
  totalAllocated: 6,
}

class FakeMailClient implements MailClient {
  messages: MailMessage[] = []
  fail = false

  async send(message: MailMessage): Promise<void> {
    if (this.fail) throw new Error('SMTP unavailable')
    this.messages.push(message)
  }
}

describe('rescue dispatch mail', () => {
  it('formats the dispatch email with plan, emergency, dispatcher and allocation details', () => {
    const message = buildRescueDispatchMessage(
      {
        rescuePlanId: '55555555-5555-4555-8555-555555555555',
        emergencyId: '66666666-6666-4666-8666-666666666666',
        emergencyType: 'COOLING_FAILURE',
        affectedTruckNumber: 'TRUCK-AFFECTED',
        dispatcher: 'Operations Team',
        allocations: [
          {
            truckNumber: 'TRUCK-RESCUE',
            shipmentReference: 'SHIP-AFFECTED',
            palletCount: 4,
          },
        ],
      },
      { from: 'no-reply@test.local', to: 'ops@test.local' },
    )

    expect(message).toMatchObject({
      from: 'no-reply@test.local',
      to: 'ops@test.local',
      subject: 'Rescue plan dispatched: TRUCK-AFFECTED',
    })
    expect(message.text).toContain('Rescue plan ID: 55555555-5555-4555-8555-555555555555')
    expect(message.text).toContain('Status: DISPATCHED')
    expect(message.text).toContain('Emergency ID: 66666666-6666-4666-8666-666666666666')
    expect(message.text).toContain('Emergency type: COOLING_FAILURE')
    expect(message.text).toContain('Affected truck: TRUCK-AFFECTED')
    expect(message.text).toContain('Approved by: Operations Team')
    expect(message.text).toContain('Pallets dispatched: 4')
    expect(message.text).toContain('- TRUCK-RESCUE: 4 pallets (SHIP-AFFECTED)')
  })
})

describe('booking confirmation mail', () => {
  afterEach(() => {
    setMailClient(null)
  })

  it('formats the confirmation email with booking, route, temperature and allocation details', () => {
    const message = buildBookingConfirmationMessage(input, response, {
      from: 'no-reply@test.local',
      to: 'ops@test.local',
    })

    expect(message).toMatchObject({
      from: 'no-reply@test.local',
      to: 'ops@test.local',
      subject: 'Booking confirmed: SHIP-MAIL-001',
    })
    expect(message.text).toContain(`Booking ID: ${response.bookingId}`)
    expect(message.text).toContain('Status: CONFIRMED')
    expect(message.text).toContain('Shipment reference: SHIP-MAIL-001')
    expect(message.text).toContain('Route: Dhaka → Chattogram')
    expect(message.text).toContain('Pallets: 6 (allocated: 6)')
    expect(message.text).toContain('Temperature range: -22°C to -18°C')
    expect(message.text).toContain('Urgency: HIGH')
    expect(message.text).toContain('Delivery by: 2026-12-30T10:00:00.000Z')
    expect(message.text).toContain('- TRUCK-A: 4 pallets')
    expect(message.text).toContain('- TRUCK-B: 2 pallets')
  })

  it('uses defaults for missing urgency and delivery deadline', () => {
    const message = buildBookingConfirmationMessage(
      {
        shipment: {
          reference: 'SHIP-MAIL-002',
          palletCount: 2,
          requiredMinTemp: 2,
          requiredMaxTemp: 8,
          origin: 'Dhaka',
          destination: 'Sylhet',
        },
      },
      { ...response, allocations: [response.allocations[1]!], totalAllocated: 2 },
      { from: 'no-reply@test.local', to: 'ops@test.local' },
    )

    expect(message.text).toContain('Urgency: MEDIUM')
    expect(message.text).toContain('Delivery by: Not specified')
  })

  it('sends mail through the configured client', async () => {
    const client = new FakeMailClient()
    setMailClient(client)

    const sent = await sendMail({
      from: 'no-reply@test.local',
      to: 'ops@test.local',
      subject: 'Hello',
      text: 'Body',
    })

    expect(sent).toBe(true)
    expect(client.messages).toHaveLength(1)
    expect(client.messages[0]).toMatchObject({ subject: 'Hello', text: 'Body' })
  })

  it('skips delivery when no mail client is configured', async () => {
    expect(await sendMail({ from: 'no-reply@test.local', to: 'ops@test.local', subject: 'Hello', text: 'Body' })).toBe(
      false,
    )
  })

  it('swallows delivery failures and reports false', async () => {
    const client = new FakeMailClient()
    client.fail = true
    setMailClient(client)

    await expect(
      sendMail({ from: 'no-reply@test.local', to: 'ops@test.local', subject: 'Hello', text: 'Body' }),
    ).resolves.toBe(false)
  })
})
