import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { searchGlobal, type GlobalSearchResponse } from '@/services/search'
import { useCommandPaletteStore } from '@/store/commandPalette'
import { renderWithProviders } from '@/test/render'
import { GlobalSearch } from './GlobalSearch.Component'

const routerPush = vi.hoisted(() => vi.fn())

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: routerPush }),
}))

vi.mock('@/services/search', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/search')>()
  return { ...actual, searchGlobal: vi.fn() }
})

const mockedSearchGlobal = vi.mocked(searchGlobal)

const searchResponse: GlobalSearchResponse = {
  query: 'ship',
  results: [
    {
      id: 'truck-1',
      entityType: 'TRUCK',
      title: 'TRUCK-001',
      subtitle: 'Dhaka → Chattogram',
      reference: 'TRUCK-001',
      matchedField: 'truckNumber',
    },
    {
      id: 'booking-1',
      entityType: 'BOOKING',
      title: 'SHIP-1001',
      subtitle: 'Confirmed · 8 pallets',
      reference: 'SHIP-1001',
      matchedField: 'reference',
    },
    {
      id: 'emergency-1',
      entityType: 'EMERGENCY',
      title: 'Cooling failure · TRUCK-002',
      subtitle: 'Critical',
      reference: null,
      matchedField: 'truckNumber',
    },
  ],
}

const expectedHrefs = {
  'TRUCK-001': '/trucks?search=TRUCK-001&highlight=truck-1',
  'SHIP-1001': '/bookings?shipmentReference=SHIP-1001&highlight=booking-1',
}

function openPalette() {
  act(() => {
    useCommandPaletteStore.setState({ isOpen: true })
  })
}

function selectedItemText() {
  return document.querySelector('[data-slot="command-item"][aria-selected="true"]')?.textContent ?? ''
}

describe('GlobalSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useCommandPaletteStore.setState({ isOpen: false })
    mockedSearchGlobal.mockResolvedValue(searchResponse)
  })

  it('opens with Ctrl+K and Meta+K and shows quick navigation when the query is empty', async () => {
    renderWithProviders(<GlobalSearch />)

    const ctrlK = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true, bubbles: true })
    act(() => {
      window.dispatchEvent(ctrlK)
    })

    expect(await screen.findByRole('dialog', { name: 'Global search' })).toBeInTheDocument()
    for (const label of [
      'Dashboard',
      'Trucks',
      'Bookings',
      'Emergencies',
      'Rescue Operations',
      'Load Tests',
      'Audit log',
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }

    await userEvent.click(screen.getByText('Dashboard'))
    expect(routerPush).toHaveBeenCalledWith('/dashboard')
    expect(useCommandPaletteStore.getState().isOpen).toBe(false)

    const metaK = new KeyboardEvent('keydown', { key: 'K', metaKey: true, cancelable: true, bubbles: true })
    act(() => {
      window.dispatchEvent(metaK)
    })
    expect(await screen.findByRole('dialog', { name: 'Global search' })).toBeInTheDocument()
  })

  it('navigates with ArrowDown and Enter from the quick navigation list', async () => {
    renderWithProviders(<GlobalSearch />)
    openPalette()
    await screen.findByRole('dialog', { name: 'Global search' })

    const input = screen.getByRole('combobox')
    input.focus()
    await userEvent.keyboard('{ArrowDown}')
    const selected = selectedItemText()
    expect(
      ['Dashboard', 'Trucks', 'Bookings', 'Emergencies', 'Rescue Operations', 'Load Tests', 'Audit log'].some((label) =>
        selected.includes(label),
      ),
    ).toBe(true)

    await userEvent.keyboard('{Enter}')
    expect(routerPush).toHaveBeenCalledTimes(1)
    expect(routerPush.mock.calls[0]?.[0]).toMatch(
      /^\/(dashboard|trucks|bookings|emergencies|rescue-plans|simulations|audit-logs)$/,
    )
    expect(useCommandPaletteStore.getState().isOpen).toBe(false)
  })

  it('shows grouped server results and navigates to the mapped target with click', async () => {
    renderWithProviders(<GlobalSearch />)
    openPalette()
    await screen.findByRole('dialog', { name: 'Global search' })

    await userEvent.type(screen.getByRole('combobox'), 'ship')
    expect(await screen.findByText('Dhaka → Chattogram')).toBeInTheDocument()
    expect(screen.getAllByText('TRUCK-001').length).toBeGreaterThan(0)
    expect(screen.getByText('Trucks')).toBeInTheDocument()
    expect(screen.getByText('Bookings')).toBeInTheDocument()
    expect(screen.getByText('Emergencies')).toBeInTheDocument()

    await userEvent.click(screen.getByText('Confirmed · 8 pallets'))
    expect(routerPush).toHaveBeenCalledWith(expectedHrefs['SHIP-1001'])
    expect(useCommandPaletteStore.getState().isOpen).toBe(false)
  })

  it('navigates through server results with ArrowUp/ArrowDown and Enter', async () => {
    renderWithProviders(<GlobalSearch />)
    openPalette()
    await screen.findByRole('dialog', { name: 'Global search' })

    const input = screen.getByRole('combobox')
    await userEvent.type(input, 'ship')
    await screen.findByText('Dhaka → Chattogram')

    input.focus()
    await userEvent.keyboard('{ArrowDown}')
    const firstSelected = selectedItemText()
    await userEvent.keyboard('{ArrowDown}')
    const secondSelected = selectedItemText()
    expect(secondSelected).not.toBe(firstSelected)

    await userEvent.keyboard('{ArrowUp}')
    const afterArrowUp = selectedItemText()
    expect(afterArrowUp).toBe(firstSelected)

    await userEvent.keyboard('{Enter}')
    expect(routerPush).toHaveBeenCalledTimes(1)
    const pushedTarget = routerPush.mock.calls[0]?.[0] as string
    expect(Object.values(expectedHrefs)).toContain(pushedTarget)
  })

  it('shows loading, empty and error states for server searches', async () => {
    mockedSearchGlobal.mockReturnValueOnce(new Promise(() => undefined))
    const { unmount } = renderWithProviders(<GlobalSearch />)
    openPalette()
    await screen.findByRole('dialog', { name: 'Global search' })
    await userEvent.type(screen.getByRole('combobox'), 'ship')
    expect(await screen.findByRole('status')).toHaveTextContent('Searching…')
    await waitFor(() => expect(mockedSearchGlobal).toHaveBeenCalledTimes(1), { timeout: 1200 })
    unmount()

    useCommandPaletteStore.setState({ isOpen: false })
    mockedSearchGlobal.mockResolvedValueOnce({ query: 'zzz', results: [] })
    const emptyRender = renderWithProviders(<GlobalSearch />)
    openPalette()
    await screen.findByRole('dialog', { name: 'Global search' })
    await userEvent.type(screen.getByRole('combobox'), 'zzz')
    expect(await screen.findByText(/No results for/)).toBeInTheDocument()
    emptyRender.unmount()

    useCommandPaletteStore.setState({ isOpen: false })
    mockedSearchGlobal.mockRejectedValueOnce(new Error('Search service is unavailable.'))
    renderWithProviders(<GlobalSearch />)
    openPalette()
    await screen.findByRole('dialog', { name: 'Global search' })
    await userEvent.type(screen.getByRole('combobox'), 'ship')
    expect(await screen.findByRole('alert')).toHaveTextContent('Search service is unavailable.')

    mockedSearchGlobal.mockResolvedValueOnce(searchResponse)
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(mockedSearchGlobal).toHaveBeenCalledTimes(4))
  })
})
