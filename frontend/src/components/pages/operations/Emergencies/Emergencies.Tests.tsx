import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import {
  createEmergency,
  deleteEmergency,
  listEmergencies,
  updateEmergency,
  type Emergency,
} from '@/services/emergencies'
import { listTrucks } from '@/services/trucks'
import { Emergencies } from './Emergencies.Layout'

vi.mock('@/services/emergencies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/emergencies')>()
  return {
    ...actual,
    listEmergencies: vi.fn(),
    createEmergency: vi.fn(),
    updateEmergency: vi.fn(),
    deleteEmergency: vi.fn(),
  }
})

vi.mock('@/services/trucks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/trucks')>()
  return { ...actual, listTrucks: vi.fn() }
})

const mockedListEmergencies = vi.mocked(listEmergencies)
const mockedCreateEmergency = vi.mocked(createEmergency)
const mockedUpdateEmergency = vi.mocked(updateEmergency)
const mockedDeleteEmergency = vi.mocked(deleteEmergency)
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

describe('Emergencies page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedListEmergencies.mockResolvedValue({ data: [sampleEmergency], meta: { page: 1, limit: 10, total: 1 } })
    mockedCreateEmergency.mockResolvedValue(sampleEmergency)
    mockedUpdateEmergency.mockResolvedValue({
      ...sampleEmergency,
      rescuePlans: [],
      description: 'Updated report notes',
    })
    mockedDeleteEmergency.mockResolvedValue({ id: 'emergency-1' })
    mockedListTrucks.mockResolvedValue({
      data: [
        {
          id: '11111111-1111-4111-8111-111111111111',
          truckNumber: 'TRUCK-001',
          status: 'OUT_OF_SERVICE',
          version: 2,
          totalCapacity: 10,
          allocatedPallets: 8,
          availablePallets: 2,
          temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
          temperatureBounds: { minTemp: -25, maxTemp: -15 },
          origin: 'Dhaka',
          destination: 'Chattogram',
          originHub: null,
          destinationHub: null,
          latitude: null,
          longitude: null,
        },
      ],
      meta: { page: 1, limit: 100, total: 1 },
    })
  })

  it('lists emergencies with affected cargo summary', async () => {
    renderWithProviders(<Emergencies />)
    expect(await screen.findByText('TRUCK-001')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'TRUCK-001' })).toHaveAttribute('href', '/emergencies/emergency-1')
    expect(screen.getAllByText('Cooling failure').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Pending approval').length).toBeGreaterThan(0)
    expect(screen.getByText('1 shipment · 8 pallets')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View details for TRUCK-001' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit emergency for TRUCK-001' })).toBeInTheDocument()
  })

  it('creates an emergency and shows affected cargo', async () => {
    renderWithProviders(<Emergencies />)
    await screen.findByText('TRUCK-001')
    await userEvent.click(screen.getByRole('button', { name: 'New Emergency' }))
    expect(screen.getByRole('dialog', { name: 'Report Emergency' })).toBeInTheDocument()
    const truckSelect = await screen.findByLabelText('Truck')
    await waitFor(() => expect(truckSelect).toHaveTextContent('TRUCK-001'))
    await userEvent.type(screen.getByLabelText('Description'), 'Compressor failed')
    const idempotencyKey = screen.getByLabelText('Idempotency key')
    expect(idempotencyKey).not.toHaveAttribute('readonly')
    await userEvent.clear(idempotencyKey)
    await userEvent.type(idempotencyKey, 'emergency-key-test')
    await userEvent.click(screen.getByRole('button', { name: 'Create Emergency' }))

    await waitFor(() => expect(mockedCreateEmergency).toHaveBeenCalledOnce())
    expect(mockedCreateEmergency.mock.calls[0]?.[0]).toMatchObject({
      truckId: '11111111-1111-4111-8111-111111111111',
      type: 'COOLING_FAILURE',
      description: 'Compressor failed',
    })
    expect(mockedCreateEmergency.mock.calls[0]?.[1]).toBe('emergency-key-test')
    expect(await screen.findByText('Emergency reported for TRUCK-001')).toBeInTheDocument()
    expect(
      screen.getByText('Cooling failure · Critical severity · 1 affected shipment — SHIP-1001: 8 pallets.'),
    ).toBeInTheDocument()
  })

  it('edits an emergency from the row action', async () => {
    renderWithProviders(<Emergencies />)
    await screen.findByText('TRUCK-001')
    await userEvent.click(screen.getByRole('button', { name: 'Edit emergency for TRUCK-001' }))
    expect(screen.getByRole('dialog', { name: 'Edit Emergency TRUCK-001' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Idempotency key')).not.toBeInTheDocument()

    const description = screen.getByLabelText('Description')
    await userEvent.clear(description)
    await userEvent.type(description, 'Updated report notes')
    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

    await waitFor(() =>
      expect(mockedUpdateEmergency).toHaveBeenCalledWith('emergency-1', {
        severity: 'CRITICAL',
        description: 'Updated report notes',
        observedTemp: -8.5,
      }),
    )
    expect(await screen.findByText('Emergency updated')).toBeInTheDocument()
  })

  it('opens the delete confirmation, cancels cleanly and deletes after confirmation', async () => {
    renderWithProviders(<Emergencies />)
    await screen.findByText('TRUCK-001')

    await userEvent.click(screen.getByRole('button', { name: 'Delete emergency for TRUCK-001' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete emergency for TRUCK-001?' })
    expect(within(dialog).getByText(/rescue plans, proposed rescue allocations/)).toBeInTheDocument()
    expect(within(dialog).getByText(/Audit history is kept/)).toBeInTheDocument()
    expect(mockedDeleteEmergency).not.toHaveBeenCalled()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Delete emergency for TRUCK-001?' })).not.toBeInTheDocument(),
    )
    expect(mockedDeleteEmergency).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Delete emergency for TRUCK-001' }))
    const secondDialog = await screen.findByRole('dialog', { name: 'Delete emergency for TRUCK-001?' })
    await userEvent.click(within(secondDialog).getByRole('button', { name: 'Delete emergency' }))

    await waitFor(() => expect(mockedDeleteEmergency).toHaveBeenCalledWith('emergency-1'))
    expect(await screen.findByText('Emergency deleted')).toBeInTheDocument()
    expect(screen.getByText('Emergency for TRUCK-001 was deleted.')).toBeInTheDocument()
  })

  it('keeps the delete confirmation open with a plain-language error on failure', async () => {
    mockedDeleteEmergency.mockRejectedValueOnce(new Error('Emergency is still pending approval.'))
    renderWithProviders(<Emergencies />)
    await screen.findByText('TRUCK-001')

    await userEvent.click(screen.getByRole('button', { name: 'Delete emergency for TRUCK-001' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete emergency for TRUCK-001?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete emergency' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Emergency is still pending approval.')
    expect(screen.getByRole('dialog', { name: 'Delete emergency for TRUCK-001?' })).toBeInTheDocument()
  })
})
