import { beforeEach, describe, expect, it, vi } from 'vitest'
import { http, ApiError } from './http.service'

const requestMock = vi.hoisted(() => vi.fn())

vi.mock('./http.config', () => ({
  httpClient: { request: requestMock },
}))

describe('http', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sends a DELETE request and unwraps the success envelope', async () => {
    requestMock.mockResolvedValue({ data: { data: { id: 'truck-1' } } })

    await expect(http.delete<{ id: string }>('/trucks/truck-1')).resolves.toEqual({ id: 'truck-1' })
    expect(requestMock).toHaveBeenCalledWith({ method: 'DELETE', url: '/trucks/truck-1' })
  })

  it('forwards request config on DELETE', async () => {
    requestMock.mockResolvedValue({ data: { data: { id: 'truck-1' } } })

    await http.delete<{ id: string }>('/trucks/truck-1', { params: { force: true } })
    expect(requestMock).toHaveBeenCalledWith({
      method: 'DELETE',
      url: '/trucks/truck-1',
      params: { force: true },
    })
  })

  it('throws a typed ApiError when the error envelope is returned', async () => {
    requestMock.mockRejectedValue({
      isAxiosError: true,
      message: 'Request failed',
      response: {
        status: 409,
        data: { error: { code: 'TRUCK_HAS_ACTIVE_BOOKINGS', message: 'Truck still has active bookings.' } },
      },
    })

    await expect(http.delete('/trucks/truck-1')).rejects.toBeInstanceOf(ApiError)
    await expect(http.delete('/trucks/truck-1')).rejects.toMatchObject({
      status: 409,
      code: 'TRUCK_HAS_ACTIVE_BOOKINGS',
      message: 'Truck still has active bookings.',
    })
  })
})
