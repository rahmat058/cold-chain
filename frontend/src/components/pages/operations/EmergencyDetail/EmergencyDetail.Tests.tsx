import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { getEmergency, type EmergencyDetail as EmergencyDetailData } from '@/services/emergencies'
import { generatePlan } from '@/services/rescue'
import { EmergencyDetail } from './EmergencyDetail.Layout'

vi.mock('@/services/emergencies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/emergencies')>()
  return { ...actual, getEmergency: vi.fn() }
})

vi.mock('@/services/rescue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/rescue')>()
  return { ...actual, generatePlan: vi.fn() }
})

const mockedGetEmergency = vi.mocked(getEmergency)
const mockedGeneratePlan = vi.mocked(generatePlan)

const sampleDetail: EmergencyDetailData = {
  id: 'emergency-1',
  truckId: 'truck-1',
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
  rescuePlans: [
    {
      rescuePlanId: 'plan-1',
      status: 'PENDING_APPROVAL',
      version: 1,
      plannerVersion: 'heuristic-v1',
      complete: true,
      createdAt: '2026-12-17T08:45:00.000Z',
    },
  ],
}

describe('Emergency detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedGetEmergency.mockResolvedValue(sampleDetail)
    mockedGeneratePlan.mockResolvedValue({
      rescuePlanId: 'plan-2',
      version: 1,
      status: 'PENDING_APPROVAL',
      plannerVersion: 'heuristic-v1',
      createdAt: '2026-12-17T09:00:00.000Z',
      complete: true,
      candidates: [],
      rejectedCandidates: [],
      limitations: [],
    })
  })

  it('renders emergency summary, affected cargo and rescue plan history', async () => {
    renderWithProviders(<EmergencyDetail emergencyId="emergency-1" />)
    expect(await screen.findByRole('heading', { name: 'Emergency TRUCK-001' })).toBeInTheDocument()
    expect(screen.getByText('Compressor failed')).toBeInTheDocument()
    expect(screen.getByText('Report details')).toBeInTheDocument()
    expect(screen.getByText('Rescue planning')).toBeInTheDocument()
    expect(screen.getByText('SHIP-1001')).toBeInTheDocument()
    expect(screen.getAllByText('8').length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: 'View plan plan-1' })).toHaveAttribute('href', '/rescue-plans/plan-1')
  })

  it('generates a rescue plan from the emergency', async () => {
    renderWithProviders(<EmergencyDetail emergencyId="emergency-1" />)
    await screen.findByRole('heading', { name: 'Emergency TRUCK-001' })
    await userEvent.click(screen.getByRole('button', { name: 'Generate Rescue Plan' }))

    expect(mockedGeneratePlan).toHaveBeenCalledWith('emergency-1')
    expect(await screen.findByRole('link', { name: 'Open rescue plan' })).toHaveAttribute(
      'href',
      '/rescue-plans/plan-2',
    )
  })

  it('disables rescue plan generation once the emergency is dispatched', async () => {
    mockedGetEmergency.mockResolvedValueOnce({ ...sampleDetail, status: 'DISPATCHED' })
    renderWithProviders(<EmergencyDetail emergencyId="emergency-1" />)
    await screen.findByRole('heading', { name: 'Emergency TRUCK-001' })

    expect(screen.getByRole('button', { name: 'Generate Rescue Plan' })).toBeDisabled()
    expect(
      screen.getByText(
        'Rescue plans cannot be generated after the emergency has been dispatched, completed, cancelled or failed.',
      ),
    ).toBeInTheDocument()
  })
})
