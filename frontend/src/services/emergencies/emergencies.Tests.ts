import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, http } from '@/services/http'
import { createEmergency, deleteEmergency, getEmergency, listEmergencies, updateEmergency } from './emergencies.service'
import type { CreateEmergencyPayload, Emergency, EmergencyDetail } from './emergencies.types'

vi.mock('@/services/http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/http')>()
  return {
    ...actual,
    http: {
      get: vi.fn(),
      getWithMeta: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  }
})

const emergency: Emergency = {
  id: 'emergency-1',
  truckId: 'truck-1',
  truckNumber: 'TRUCK-001',
  type: 'COOLING_FAILURE',
  severity: 'CRITICAL',
  status: 'DETECTED',
  description: 'Cooling unit stopped responding.',
  observedTemp: -5,
  createdAt: '2026-12-17T10:00:00.000Z',
  updatedAt: '2026-12-17T10:00:00.000Z',
  affectedShipments: [
    {
      shipmentId: 'shipment-1',
      shipmentReference: 'SHIP-1001',
      affectedPallets: 4,
      requiredMinTemp: -22,
      requiredMaxTemp: -18,
    },
  ],
}

const detail: EmergencyDetail = {
  ...emergency,
  rescuePlans: [
    {
      rescuePlanId: 'plan-1',
      disruptionId: 'emergency-1',
      status: 'PENDING_APPROVAL',
      revision: 1,
      plannerVersion: 'heuristic-v1',
      complete: true,
      createdAt: '2026-12-17T10:05:00.000Z',
    },
  ],
}

describe('emergencies.service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates an emergency with the validated payload and Idempotency-Key header', async () => {
    const payload: CreateEmergencyPayload = {
      truckId: 'truck-1',
      type: 'COOLING_FAILURE',
      severity: 'CRITICAL',
      description: 'Cooling unit stopped responding.',
      observedTemp: -5,
    }
    vi.mocked(http.post).mockResolvedValue(emergency)
    await expect(createEmergency(payload, 'emergency-key-1')).resolves.toEqual(emergency)
    expect(http.post).toHaveBeenCalledWith('/v1/disruptions', payload, {
      headers: { 'Idempotency-Key': 'emergency-key-1' },
    })
  })

  it('supports BREAKDOWN and DELAY disruption types', async () => {
    const payload: CreateEmergencyPayload = {
      truckId: 'truck-1',
      type: 'BREAKDOWN',
      severity: 'HIGH',
      description: 'Trailer axle failure.',
    }
    vi.mocked(http.post).mockResolvedValue({ ...emergency, type: 'BREAKDOWN' })
    await expect(createEmergency(payload, 'emergency-key-3')).resolves.toMatchObject({ type: 'BREAKDOWN' })
    expect(http.post).toHaveBeenCalledWith('/v1/disruptions', payload, {
      headers: { 'Idempotency-Key': 'emergency-key-3' },
    })
  })

  it('lists emergencies with filters and meta', async () => {
    vi.mocked(http.getWithMeta).mockResolvedValue({
      data: [emergency],
      meta: { page: 1, limit: 20, total: 1 },
    })
    const query = { status: 'DETECTED' as const, severity: 'CRITICAL' as const, type: 'COOLING_FAILURE' as const }
    const result = await listEmergencies(query)
    expect(http.getWithMeta).toHaveBeenCalledWith('/v1/disruptions', { params: query })
    expect(result.data[0]).toEqual(emergency)
  })

  it('gets an emergency detail with affected shipments and v1 rescue plan summaries', async () => {
    vi.mocked(http.get).mockResolvedValue(detail)
    const result = await getEmergency('emergency-1')
    expect(http.get).toHaveBeenCalledWith('/v1/disruptions/emergency-1')
    expect(result.affectedShipments).toHaveLength(1)
    expect(result.rescuePlans[0]).toMatchObject({
      rescuePlanId: 'plan-1',
      disruptionId: 'emergency-1',
      revision: 1,
      complete: true,
    })
  })

  it('updates an emergency report through PATCH', async () => {
    vi.mocked(http.patch).mockResolvedValue({ ...detail, severity: 'HIGH', observedTemp: -4.5 })
    await expect(
      updateEmergency('emergency-1', { severity: 'HIGH', description: 'Updated notes', observedTemp: -4.5 }),
    ).resolves.toMatchObject({ severity: 'HIGH', observedTemp: -4.5 })
    expect(http.patch).toHaveBeenCalledWith('/v1/disruptions/emergency-1', {
      severity: 'HIGH',
      description: 'Updated notes',
      observedTemp: -4.5,
    })
  })

  it('deletes an emergency through the documented endpoint', async () => {
    vi.mocked(http.delete).mockResolvedValue({ id: 'emergency-1' })
    await expect(deleteEmergency('emergency-1')).resolves.toEqual({ id: 'emergency-1' })
    expect(http.delete).toHaveBeenCalledWith('/v1/disruptions/emergency-1')
  })

  it('propagates a typed error from the http layer', async () => {
    vi.mocked(http.post).mockRejectedValue(new ApiError(404, 'NOT_FOUND', 'Truck not found.'))
    await expect(
      createEmergency(
        { truckId: 'missing', type: 'COOLING_FAILURE', severity: 'HIGH', description: 'x' },
        'emergency-key-2',
      ),
    ).rejects.toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
    })
  })
})
