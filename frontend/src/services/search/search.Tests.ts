import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, http } from '@/services/http'
import { searchGlobal } from './search.service'
import type { GlobalSearchResponse } from './search.types'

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

const response: GlobalSearchResponse = {
  query: 'truck',
  results: [
    {
      id: 'truck-1',
      entityType: 'TRUCK',
      title: 'TRUCK-001',
      subtitle: 'Dhaka to Chattogram',
      reference: 'TRUCK-001',
      matchedField: 'truckNumber',
    },
  ],
}

describe('search.service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('requests the global search endpoint with the query parameter', async () => {
    vi.mocked(http.get).mockResolvedValue(response)

    await expect(searchGlobal('truck')).resolves.toEqual(response)
    expect(http.get).toHaveBeenCalledWith('/search', { params: { q: 'truck' } })
  })

  it('propagates a typed ApiError from the http layer', async () => {
    vi.mocked(http.get).mockRejectedValue(new ApiError(400, 'VALIDATION_ERROR', 'Search query is required.'))
    await expect(searchGlobal('')).rejects.toMatchObject({
      status: 400,
      code: 'VALIDATION_ERROR',
    })
  })
})
