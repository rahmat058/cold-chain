import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { deletePlan } from '@/services/rescue'
import { loadRescuePlans } from './RescuePlans.Services'
import { RescuePlans } from './RescuePlans.Layout'

vi.mock('./RescuePlans.Services', () => ({ loadRescuePlans: vi.fn() }))

vi.mock('@/services/rescue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/rescue')>()
  return { ...actual, deletePlan: vi.fn() }
})

const mockedLoadRescuePlans = vi.mocked(loadRescuePlans)
const mockedDeletePlan = vi.mocked(deletePlan)

describe('Rescue plans page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedLoadRescuePlans.mockResolvedValue([
      {
        rescuePlanId: 'b1111111-1111-4111-8111-111111111111',
        emergencyId: 'a1111111-1111-4111-8111-111111111111',
        truckId: 'truck-1',
        truckNumber: 'TRUCK-001',
        emergencyType: 'COOLING_FAILURE',
        emergencySeverity: 'CRITICAL',
        emergencyStatus: 'PENDING_APPROVAL',
        status: 'PENDING_APPROVAL',
        revision: 1,
        plannerVersion: 'heuristic-v1',
        complete: true,
        createdAt: '2026-12-17T08:45:00.000Z',
      },
    ])
    mockedDeletePlan.mockResolvedValue({ id: 'b1111111-1111-4111-8111-111111111111' })
  })

  it('lists rescue plans and links to the plan detail', async () => {
    renderWithProviders(<RescuePlans />)
    expect(await screen.findByText('b1111111')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'b1111111' })).toHaveAttribute(
      'href',
      '/rescue-plans/b1111111-1111-4111-8111-111111111111',
    )
    expect(screen.getByText('TRUCK-001')).toBeInTheDocument()
    expect(screen.getByText('Complete')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View plan b1111111' })).toHaveAttribute(
      'href',
      '/rescue-plans/b1111111-1111-4111-8111-111111111111',
    )
    const emergencyLink = screen.getByRole('link', { name: 'View emergency for TRUCK-001' })
    expect(emergencyLink).toHaveAttribute('href', '/emergencies/a1111111-1111-4111-8111-111111111111')
    expect(emergencyLink).toHaveClass('text-amber-600')
    expect(screen.getByRole('button', { name: 'Delete plan b1111111' })).toBeInTheDocument()
  })

  it('opens the delete confirmation, cancels cleanly and deletes after confirmation', async () => {
    renderWithProviders(<RescuePlans />)
    await screen.findByText('b1111111')

    await userEvent.click(screen.getByRole('button', { name: 'Delete plan b1111111' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete rescue plan b1111111 for TRUCK-001?' })
    expect(within(dialog).getByText(/proposed candidates, rescue allocations/)).toBeInTheDocument()
    expect(within(dialog).getByText(/Audit history is kept/)).toBeInTheDocument()
    expect(mockedDeletePlan).not.toHaveBeenCalled()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Delete rescue plan b1111111 for TRUCK-001?' }),
      ).not.toBeInTheDocument(),
    )
    expect(mockedDeletePlan).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Delete plan b1111111' }))
    const secondDialog = await screen.findByRole('dialog', {
      name: 'Delete rescue plan b1111111 for TRUCK-001?',
    })
    await userEvent.click(within(secondDialog).getByRole('button', { name: 'Delete rescue plan' }))

    await waitFor(() => expect(mockedDeletePlan).toHaveBeenCalledWith('b1111111-1111-4111-8111-111111111111'))
    expect(await screen.findByText('Rescue plan deleted')).toBeInTheDocument()
    expect(screen.getByText('Rescue plan b1111111 for TRUCK-001 was deleted.')).toBeInTheDocument()
  })

  it('keeps the delete confirmation open with a plain-language error on failure', async () => {
    mockedDeletePlan.mockRejectedValueOnce(new Error('Rescue plan was already dispatched.'))
    renderWithProviders(<RescuePlans />)
    await screen.findByText('b1111111')

    await userEvent.click(screen.getByRole('button', { name: 'Delete plan b1111111' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete rescue plan b1111111 for TRUCK-001?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete rescue plan' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Rescue plan was already dispatched.')
    expect(screen.getByRole('dialog', { name: 'Delete rescue plan b1111111 for TRUCK-001?' })).toBeInTheDocument()
  })
})
