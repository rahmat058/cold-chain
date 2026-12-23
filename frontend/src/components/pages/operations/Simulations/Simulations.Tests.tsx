import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { runFlashSurge, runRetryStorm, type FlashSurgeResult, type RetryStormResult } from '@/services/simulations'
import { renderWithProviders } from '@/test/render'
import { Simulations } from './Simulations.Layout'

vi.mock('@/services/simulations', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/simulations')>()
  return { ...actual, runFlashSurge: vi.fn(), runRetryStorm: vi.fn() }
})

const mockedRunFlashSurge = vi.mocked(runFlashSurge)
const mockedRunRetryStorm = vi.mocked(runRetryStorm)

const flashSurgeResult: FlashSurgeResult = {
  simulationId: 'simulation-flash-1234',
  scenario: 'flash-surge',
  attempts: 8,
  succeeded: 2,
  conflicted: 6,
  failed: 0,
  capacity: 2,
  palletCount: 1,
  allocatedPallets: 2,
  oversold: false,
  durationMs: 42,
}

const retryStormResult: RetryStormResult = {
  simulationId: 'simulation-retry-5678',
  scenario: 'retry-storm',
  attempts: 10,
  created: 1,
  replayed: 9,
  conflicted: 0,
  failed: 0,
  distinctBookingIds: 1,
  allocatedPallets: 1,
  idempotencyHeld: true,
  durationMs: 55,
}

function expectStat(section: HTMLElement, label: string, value: string) {
  const term = within(section).getByText(label)
  const container = term.closest('div')
  expect(container).not.toBeNull()
  if (container) {
    expect(within(container).getByText(value)).toBeInTheDocument()
  }
}

describe('Load Tests page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedRunFlashSurge.mockResolvedValue(flashSurgeResult)
    mockedRunRetryStorm.mockResolvedValue(retryStormResult)
  })

  it('renders both simulation cards with bounded defaults and accessible headings', () => {
    renderWithProviders(<Simulations />)

    expect(screen.getByRole('heading', { name: 'Load Tests' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Flash Surge' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Retry Storm' })).toBeInTheDocument()
    expect(screen.getByLabelText('Flash surge attempts')).toHaveValue(8)
    expect(screen.getByLabelText('Flash surge capacity (pallets)')).toHaveValue(1)
    expect(screen.getByLabelText('Flash surge truck capacity (pallets, optional)')).toHaveValue(null)
    expect(screen.getByLabelText('Retry storm attempts')).toHaveValue(10)
    expect(screen.getByLabelText('Retry storm capacity (pallets)')).toHaveValue(1)
    expect(screen.getByRole('button', { name: 'Run Flash Surge' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Run Retry Storm' })).toBeEnabled()
  })

  it('validates bounded attempts and capacity before calling the service', async () => {
    renderWithProviders(<Simulations />)

    const attempts = screen.getByLabelText('Flash surge attempts')
    await userEvent.clear(attempts)
    await userEvent.type(attempts, '1')
    await userEvent.click(screen.getByRole('button', { name: 'Run Flash Surge' }))

    expect(await screen.findByText('Attempts must be a whole number between 2 and 20.')).toBeInTheDocument()
    expect(mockedRunFlashSurge).not.toHaveBeenCalled()

    await userEvent.clear(attempts)
    await userEvent.type(attempts, '2')
    await userEvent.type(screen.getByLabelText('Flash surge truck capacity (pallets, optional)'), '2')
    await userEvent.click(screen.getByRole('button', { name: 'Run Flash Surge' }))

    expect(
      await screen.findByText('Truck capacity must be smaller than attempts × capacity (pallets).'),
    ).toBeInTheDocument()
    expect(mockedRunFlashSurge).not.toHaveBeenCalled()
  })

  it('runs a flash surge simulation and renders the verified result summary', async () => {
    renderWithProviders(<Simulations />)

    await userEvent.type(screen.getByLabelText('Flash surge truck capacity (pallets, optional)'), '2')
    await userEvent.click(screen.getByRole('button', { name: 'Run Flash Surge' }))

    await waitFor(() => expect(mockedRunFlashSurge).toHaveBeenCalledWith({ attempts: 8, palletCount: 1, capacity: 2 }))
    const resultHeading = await screen.findByRole('heading', { name: 'Flash surge result' })
    const resultSection = resultHeading.closest('section')
    expect(resultSection).not.toBeNull()
    if (resultSection) {
      expect(within(resultSection).getByText('No oversell')).toBeInTheDocument()
      expectStat(resultSection, 'Attempts', '8')
      expectStat(resultSection, 'Succeeded', '2')
      expectStat(resultSection, 'Conflicted', '6')
      expectStat(resultSection, 'Truck capacity (pallets)', '2')
      expectStat(resultSection, 'Allocated capacity (pallets)', '2')
      expectStat(resultSection, 'Duration', '42 ms')
    }
    expect(await screen.findByText('Flash surge completed')).toBeInTheDocument()
  })

  it('disables the run button while pending and only renders the result after completion', async () => {
    let resolveFlash: (result: FlashSurgeResult) => void = () => undefined
    mockedRunFlashSurge.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveFlash = resolve
      }),
    )
    renderWithProviders(<Simulations />)

    await userEvent.click(screen.getByRole('button', { name: 'Run Flash Surge' }))
    expect(await screen.findByRole('button', { name: 'Running…' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('Running flash surge simulation…')
    expect(screen.queryByRole('heading', { name: 'Flash surge result' })).not.toBeInTheDocument()

    resolveFlash(flashSurgeResult)
    expect(await screen.findByRole('heading', { name: 'Flash surge result' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Run Flash Surge' })).toBeEnabled()
  })

  it('shows a plain-language API error and preserves inputs', async () => {
    mockedRunFlashSurge.mockRejectedValueOnce(new Error('Simulation capacity is invalid.'))
    renderWithProviders(<Simulations />)

    const attempts = screen.getByLabelText('Flash surge attempts')
    await userEvent.clear(attempts)
    await userEvent.type(attempts, '7')
    await userEvent.click(screen.getByRole('button', { name: 'Run Flash Surge' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Simulation capacity is invalid.')
    expect(screen.getByLabelText('Flash surge attempts')).toHaveValue(7)
    expect(screen.queryByRole('heading', { name: 'Flash surge result' })).not.toBeInTheDocument()
  })

  it('runs a retry storm simulation and renders the idempotency result', async () => {
    renderWithProviders(<Simulations />)

    await userEvent.click(screen.getByRole('button', { name: 'Run Retry Storm' }))

    await waitFor(() => expect(mockedRunRetryStorm).toHaveBeenCalledWith({ attempts: 10, palletCount: 1 }))
    const resultHeading = await screen.findByRole('heading', { name: 'Retry storm result' })
    const resultSection = resultHeading.closest('section')
    expect(resultSection).not.toBeNull()
    if (resultSection) {
      expect(within(resultSection).getByText('Idempotency held')).toBeInTheDocument()
      expectStat(resultSection, 'Attempts', '10')
      expectStat(resultSection, 'Created', '1')
      expectStat(resultSection, 'Replayed', '9')
      expectStat(resultSection, 'Distinct bookings', '1')
      expectStat(resultSection, 'Allocated capacity (pallets)', '1')
      expectStat(resultSection, 'Duration', '55 ms')
    }
    expect(await screen.findByText('Retry storm completed')).toBeInTheDocument()
  })
})
