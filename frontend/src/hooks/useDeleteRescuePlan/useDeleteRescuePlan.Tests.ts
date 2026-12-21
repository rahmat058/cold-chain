import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { deletePlan } from '@/services/rescue'
import { renderHookWithProviders } from '@/test/render'
import { useDeleteRescuePlan } from './useDeleteRescuePlan'

vi.mock('@/services/rescue', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/rescue')>()
  return { ...actual, deletePlan: vi.fn() }
})

const mockedDeletePlan = vi.mocked(deletePlan)

describe('useDeleteRescuePlan', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedDeletePlan.mockResolvedValue({ id: 'plan-1' })
  })

  it('confirms and cancels rescue plan deletion with a success toast', async () => {
    const { result } = renderHookWithProviders(() => useDeleteRescuePlan())
    const target = { rescuePlanId: 'plan-1', label: 'plan-1 for TRUCK-001' }

    act(() => result.current.requestDelete(target))
    expect(result.current.deleteTarget?.rescuePlanId).toBe('plan-1')

    act(() => result.current.dismissDelete())
    expect(result.current.deleteTarget).toBeNull()

    act(() => result.current.requestDelete(target))
    act(() => result.current.confirmDelete())

    await waitFor(() => expect(mockedDeletePlan).toHaveBeenCalledWith('plan-1'))
    await waitFor(() => expect(result.current.deleteTarget).toBeNull())
    expect(await screen.findByText('Rescue plan deleted')).toBeInTheDocument()
    expect(screen.getByText('Rescue plan plan-1 for TRUCK-001 was deleted.')).toBeInTheDocument()
  })

  it('keeps the confirmation open and exposes a plain-language error on failure', async () => {
    mockedDeletePlan.mockRejectedValueOnce(new Error('Rescue plan was already dispatched.'))
    const { result } = renderHookWithProviders(() => useDeleteRescuePlan())

    act(() => result.current.requestDelete({ rescuePlanId: 'plan-1', label: 'plan-1' }))
    act(() => result.current.confirmDelete())

    await waitFor(() => expect(result.current.deleteError).toBe('Rescue plan was already dispatched.'))
    expect(result.current.deleteTarget?.rescuePlanId).toBe('plan-1')
    expect(result.current.isDeleting).toBe(false)
  })

  it('prevents closing the confirmation while deletion is pending', async () => {
    let resolveDelete: (value: { id: string }) => void = () => undefined
    mockedDeletePlan.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveDelete = resolve
      }),
    )
    const { result } = renderHookWithProviders(() => useDeleteRescuePlan())

    act(() => result.current.requestDelete({ rescuePlanId: 'plan-1', label: 'plan-1' }))
    act(() => result.current.confirmDelete())
    await waitFor(() => expect(result.current.isDeleting).toBe(true))

    act(() => result.current.dismissDelete())
    expect(result.current.deleteTarget?.rescuePlanId).toBe('plan-1')

    act(() => {
      resolveDelete({ id: 'plan-1' })
    })
    await waitFor(() => expect(result.current.deleteTarget).toBeNull())
  })
})
