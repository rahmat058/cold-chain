import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/render'
import { loadRescuePlans } from './RescuePlans.Services'
import { RescuePlans } from './RescuePlans.Layout'

vi.mock('./RescuePlans.Services', () => ({ loadRescuePlans: vi.fn() }))

const mockedLoadRescuePlans = vi.mocked(loadRescuePlans)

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
        version: 1,
        plannerVersion: 'heuristic-v1',
        complete: true,
        createdAt: '2026-12-17T08:45:00.000Z',
      },
    ])
  })

  it('lists rescue plans and links to the plan detail', async () => {
    renderWithProviders(<RescuePlans />)
    expect(await screen.findByText('b1111111')).toBeInTheDocument()
    expect(screen.getByText('TRUCK-001')).toBeInTheDocument()
    expect(screen.getByText('Complete')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View plan b1111111' })).toHaveAttribute(
      'href',
      '/rescue-plans/b1111111-1111-4111-8111-111111111111',
    )
    const emergencyLink = screen.getByRole('link', { name: 'View emergency for TRUCK-001' })
    expect(emergencyLink).toHaveAttribute('href', '/emergencies/a1111111-1111-4111-8111-111111111111')
    expect(emergencyLink).toHaveClass('text-amber-600')
  })
})
