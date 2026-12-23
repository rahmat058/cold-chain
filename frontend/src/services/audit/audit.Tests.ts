import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, http } from '@/services/http'
import { listAuditLogs } from './audit.service'
import type { AuditLog } from './audit.types'

vi.mock('@/services/http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/http')>()
  return {
    ...actual,
    http: {
      get: vi.fn(),
      getWithMeta: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
    },
  }
})

const entry: AuditLog = {
  id: 'audit-1',
  actor: 'system',
  action: 'BOOKING_CREATED',
  entityType: 'BOOKING',
  entityId: 'booking-1',
  metadata: { allocationCount: 2 },
  createdAt: '2026-12-17T10:00:00.000Z',
}

describe('audit.service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists audit logs with filters and pagination meta', async () => {
    vi.mocked(http.getWithMeta).mockResolvedValue({
      data: [entry],
      meta: { page: 1, limit: 20, total: 1 },
    })
    const query = {
      entityType: 'BOOKING',
      action: 'BOOKING_CREATED',
      from: '2026-12-01T00:00:00.000Z',
      to: '2026-12-31T23:59:59.000Z',
      page: 1,
      limit: 20,
    }
    const result = await listAuditLogs(query)
    expect(http.getWithMeta).toHaveBeenCalledWith('/v1/audit-logs', { params: query })
    expect(result.data).toEqual([entry])
    expect(result.meta).toEqual({ page: 1, limit: 20, total: 1 })
  })

  it('propagates a typed ApiError from the http layer', async () => {
    vi.mocked(http.getWithMeta).mockRejectedValue(new ApiError(503, 'DATABASE_UNAVAILABLE', 'Database is not ready.'))
    await expect(listAuditLogs()).rejects.toMatchObject({
      status: 503,
      code: 'DATABASE_UNAVAILABLE',
    })
  })
})
