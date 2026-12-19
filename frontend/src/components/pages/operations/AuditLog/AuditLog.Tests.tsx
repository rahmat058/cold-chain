import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { listAuditLogs, type AuditLog as AuditLogEntry } from '@/services/audit'
import { AuditLog } from './AuditLog.Layout'
import { auditActionTone } from './AuditLog.Services'

vi.mock('@/services/audit', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/audit')>()
  return { ...actual, listAuditLogs: vi.fn() }
})

const mockedListAuditLogs = vi.mocked(listAuditLogs)

const sampleLog: AuditLogEntry = {
  id: 'log-1',
  actor: 'system',
  action: 'RESCUE_PLAN_GENERATED',
  entityType: 'RESCUE_PLAN',
  entityId: 'b1111111-1111-4111-8111-111111111111',
  metadata: { emergencyId: 'a1111111-1111-4111-8111-111111111111', complete: true },
  createdAt: '2026-12-17T08:45:00.000Z',
}

describe('Audit log page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedListAuditLogs.mockResolvedValue({ data: [sampleLog], meta: { page: 1, limit: 10, total: 1 } })
  })

  it('lists audit entries with metadata summary', async () => {
    renderWithProviders(<AuditLog />)
    expect(await screen.findByText('RESCUE_PLAN_GENERATED')).toHaveClass('bg-emerald-50')
    expect(screen.getByText('system')).toBeInTheDocument()
    expect(screen.getByText('RESCUE_PLAN')).toBeInTheDocument()
    expect(screen.getByText(/complete/)).toBeInTheDocument()
  })

  it('maps audit actions to semantic badge tones', () => {
    expect(auditActionTone('TRUCK_CREATED')).toBe('success')
    expect(auditActionTone('TRUCK_UPDATED')).toBe('info')
    expect(auditActionTone('TRUCK_STATUS_CHANGED')).toBe('warning')
    expect(auditActionTone('BOOKING_CANCELLED')).toBe('danger')
    expect(auditActionTone('IDEMPOTENCY_CONFLICT')).toBe('danger')
    expect(auditActionTone('RESCUE_PLAN_GENERATED')).toBe('success')
    expect(auditActionTone('UNKNOWN_EVENT')).toBe('neutral')
  })

  it('applies filters and sends them to the service', async () => {
    renderWithProviders(<AuditLog />)
    await screen.findByText('RESCUE_PLAN_GENERATED')
    await userEvent.type(screen.getByLabelText('Entity type'), 'TRUCK')
    await userEvent.click(screen.getByRole('button', { name: 'Apply Filters' }))

    await waitFor(() =>
      expect(mockedListAuditLogs).toHaveBeenLastCalledWith(
        expect.objectContaining({ entityType: 'TRUCK', page: 1, limit: 10 }),
      ),
    )
  })
})
