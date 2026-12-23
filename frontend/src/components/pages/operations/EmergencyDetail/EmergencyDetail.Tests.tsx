import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { getEmergency, type EmergencyDetail as EmergencyDetailData } from '@/services/emergencies'
import { deletePlan, generatePlan } from '@/services/rescue'
import { EmergencyDetail } from './EmergencyDetail.Layout'

const searchParamsMock = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock('next/navigation', () => ({
  useSearchParams: () => searchParamsMock.current,
}))

vi.mock('@/services/emergencies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/emergencies')>()
  return { ...actual, getEmergency: vi.fn() }
})

vi.mock('@/services/rescue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/rescue')>()
  return { ...actual, generatePlan: vi.fn(), deletePlan: vi.fn() }
})

const mockedGetEmergency = vi.mocked(getEmergency)
const mockedGeneratePlan = vi.mocked(generatePlan)
const mockedDeletePlan = vi.mocked(deletePlan)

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
      disruptionId: 'emergency-1',
      status: 'PENDING_APPROVAL',
      revision: 1,
      plannerVersion: 'heuristic-v1',
      complete: true,
      createdAt: '2026-12-17T08:45:00.000Z',
    },
  ],
}

describe('Emergency detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchParamsMock.current = new URLSearchParams()
    mockedGetEmergency.mockResolvedValue(sampleDetail)
    mockedDeletePlan.mockResolvedValue({ id: 'plan-1' })
    mockedGeneratePlan.mockResolvedValue({
      rescuePlanId: 'plan-2',
      disruptionId: 'emergency-1',
      revision: 1,
      status: 'PENDING_APPROVAL',
      plannerVersion: 'heuristic-v1',
      createdAt: '2026-12-17T09:00:00.000Z',
      complete: true,
      candidates: [],
      rejectedCandidates: [],
      limitations: [],
      assistant: null,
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

  it('highlights and scrolls the header when the highlight query matches the emergency id', async () => {
    searchParamsMock.current = new URLSearchParams('highlight=emergency-1')
    const scrollSpy = vi.spyOn(Element.prototype, 'scrollIntoView')
    renderWithProviders(<EmergencyDetail emergencyId="emergency-1" />)
    const heading = await screen.findByRole('heading', { name: 'Emergency TRUCK-001' })
    const header = heading.closest('header')
    expect(header).toHaveAttribute('data-highlighted', 'true')
    expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' })
    scrollSpy.mockRestore()
  })

  it('does not highlight the header for a different emergency id', async () => {
    searchParamsMock.current = new URLSearchParams('highlight=emergency-other')
    renderWithProviders(<EmergencyDetail emergencyId="emergency-1" />)
    const heading = await screen.findByRole('heading', { name: 'Emergency TRUCK-001' })
    expect(heading.closest('header')).not.toHaveAttribute('data-highlighted', 'true')
  })

  it('deletes a rescue plan from the plans table after confirmation', async () => {
    renderWithProviders(<EmergencyDetail emergencyId="emergency-1" />)
    await screen.findByRole('heading', { name: 'Emergency TRUCK-001' })

    await userEvent.click(screen.getByRole('button', { name: 'Delete plan plan-1' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete rescue plan plan-1 for TRUCK-001?' })
    expect(within(dialog).getByText(/Audit history is kept/)).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete rescue plan' }))

    await waitFor(() => expect(mockedDeletePlan).toHaveBeenCalledWith('plan-1'))
    expect(await screen.findByText('Rescue plan deleted')).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Delete rescue plan plan-1 for TRUCK-001?' }),
      ).not.toBeInTheDocument(),
    )
  })

  it('keeps the delete plan confirmation open with a plain-language error on failure', async () => {
    mockedDeletePlan.mockRejectedValueOnce(new Error('Rescue plan was already dispatched.'))
    renderWithProviders(<EmergencyDetail emergencyId="emergency-1" />)
    await screen.findByRole('heading', { name: 'Emergency TRUCK-001' })

    await userEvent.click(screen.getByRole('button', { name: 'Delete plan plan-1' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete rescue plan plan-1 for TRUCK-001?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete rescue plan' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Rescue plan was already dispatched.')
    expect(screen.getByRole('dialog', { name: 'Delete rescue plan plan-1 for TRUCK-001?' })).toBeInTheDocument()
  })
})
