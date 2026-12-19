import { act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEmergency, listEmergencies, type Emergency } from '@/services/emergencies'
import { listTrucks } from '@/services/trucks'
import { renderHookWithProviders } from '@/test/render'
import { useEmergencies } from './useEmergencies'

vi.mock('@/services/emergencies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/emergencies')>()
  return { ...actual, listEmergencies: vi.fn(), createEmergency: vi.fn() }
})

vi.mock('@/services/trucks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/trucks')>()
  return { ...actual, listTrucks: vi.fn() }
})

const mockedListEmergencies = vi.mocked(listEmergencies)
const mockedCreateEmergency = vi.mocked(createEmergency)
const mockedListTrucks = vi.mocked(listTrucks)

const sampleEmergency: Emergency = {
  id: 'emergency-1',
  truckId: '11111111-1111-4111-8111-111111111111',
  truckNumber: 'TRUCK-001',
  type: 'COOLING_FAILURE',
  severity: 'CRITICAL',
  status: 'PENDING_APPROVAL',
  description: 'Compressor failed',
  observedTemp: -8.5,
  createdAt: '2026-12-17T08:40:00.000Z',
  updatedAt: '2026-12-17T08:40:00.000Z',
  affectedShipments: [
    {
      shipmentId: 'shipment-1',
      shipmentReference: 'SHIP-1001',
      affectedPallets: 8,
      requiredMinTemp: -22,
      requiredMaxTemp: -18,
    },
  ],
}

describe('useEmergencies', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedListEmergencies.mockResolvedValue({ data: [sampleEmergency], meta: { page: 1, limit: 10, total: 1 } })
    mockedCreateEmergency.mockResolvedValue(sampleEmergency)
    mockedListTrucks.mockResolvedValue({
      data: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          truckNumber: 'TRUCK-001',
          status: 'OUT_OF_SERVICE',
          totalCapacity: 10,
          allocatedPallets: 8,
          availablePallets: 2,
          temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
          origin: 'Dhaka',
          destination: 'Chattogram',
          latitude: null,
          longitude: null,
        },
      ],
      meta: { page: 1, limit: 100, total: 1 },
    })
  })

  it('loads emergencies and trucks and resets pagination when filters change', async () => {
    const { result } = renderHookWithProviders(() => useEmergencies())

    await waitFor(() => expect(result.current.data?.data).toHaveLength(1))
    expect(result.current.trucks).toHaveLength(1)

    act(() => result.current.setPage(4))
    act(() => result.current.updateSeverityFilter('CRITICAL'))
    expect(result.current.page).toBe(1)
  })

  it('creates an emergency and closes the modal on success', async () => {
    const { result } = renderHookWithProviders(() => useEmergencies())
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => result.current.openForm())
    expect(result.current.isFormOpen).toBe(true)

    act(() =>
      result.current.submitEmergency({
        truckId: sampleEmergency.truckId,
        type: 'COOLING_FAILURE',
        severity: 'CRITICAL',
        description: 'Compressor failed',
      }),
    )

    await waitFor(() => expect(mockedCreateEmergency).toHaveBeenCalledOnce())
    await waitFor(() => expect(result.current.isFormOpen).toBe(false))
  })
})
