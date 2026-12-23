import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { createTruck, deleteTruck, listTrucks, updateTruck, type Truck } from '@/services/trucks'
import { Trucks } from './Trucks.Layout'

const searchParamsMock = vi.hoisted(() => ({ current: new URLSearchParams() }))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => searchParamsMock.current,
  usePathname: () => '/trucks',
}))

vi.mock('@/services/trucks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/trucks')>()
  return {
    ...actual,
    listTrucks: vi.fn(),
    createTruck: vi.fn(),
    updateTruck: vi.fn(),
    deleteTruck: vi.fn(),
  }
})

const mockedListTrucks = vi.mocked(listTrucks)
const mockedCreateTruck = vi.mocked(createTruck)
const mockedUpdateTruck = vi.mocked(updateTruck)
const mockedDeleteTruck = vi.mocked(deleteTruck)

const sampleTruck: Truck = {
  id: 'truck-1',
  truckNumber: 'TRUCK-001',
  status: 'AVAILABLE',
  version: 3,
  totalCapacity: 10,
  allocatedPallets: 8,
  availablePallets: 2,
  temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  temperatureBounds: { minTemp: -25, maxTemp: -15 },
  origin: 'Dhaka',
  destination: 'Chattogram',
  originHub: null,
  destinationHub: null,
  latitude: 23.81,
  longitude: 90.41,
}

describe('Trucks page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchParamsMock.current = new URLSearchParams()
    mockedListTrucks.mockResolvedValue({ data: [sampleTruck], meta: { page: 1, limit: 10, total: 1 } })
    mockedCreateTruck.mockResolvedValue(sampleTruck)
    mockedUpdateTruck.mockResolvedValue(sampleTruck)
    mockedDeleteTruck.mockResolvedValue({ id: 'truck-1' })
  })

  it('shows the loading state', () => {
    mockedListTrucks.mockReturnValue(new Promise(() => undefined))
    renderWithProviders(<Trucks />)
    expect(screen.getByText('Loading trucks…')).toBeInTheDocument()
  })

  it('renders fleet rows with derived capacity and status', async () => {
    renderWithProviders(<Trucks />)
    const row = (await screen.findByText('TRUCK-001')).closest('tr')
    expect(row).not.toBeNull()
    if (!row) return
    expect(within(row).getByRole('link', { name: 'TRUCK-001' })).toHaveAttribute('href', '/trucks/truck-1')
    expect(within(row).getByText('Available')).toBeInTheDocument()
    expect(within(row).getByText('Dhaka → Chattogram')).toBeInTheDocument()
    expect(within(row).getByText(/8\/10/)).toBeInTheDocument()
    expect(within(row).getByText('2 available')).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'Edit TRUCK-001' })).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'Delete TRUCK-001' })).toBeInTheDocument()
  })

  it('filters and highlights a truck from URL query parameters', async () => {
    searchParamsMock.current = new URLSearchParams('search=TRUCK-001&highlight=truck-1')
    const { container } = renderWithProviders(<Trucks />)
    await screen.findByText('TRUCK-001')

    expect(screen.getByPlaceholderText('Truck number, origin or destination')).toHaveValue('TRUCK-001')
    const highlightedRow = container.querySelector('tbody tr[data-highlighted="true"]')
    expect(highlightedRow).toHaveTextContent('TRUCK-001')
  })

  it('opens the delete confirmation with cascade details and cancels cleanly', async () => {
    renderWithProviders(<Trucks />)
    await screen.findByText('TRUCK-001')

    await userEvent.click(screen.getByRole('button', { name: 'Delete TRUCK-001' }))
    expect(await screen.findByRole('dialog', { name: 'Delete truck TRUCK-001?' })).toBeInTheDocument()
    expect(screen.getByText(/temperature zones, pallet allocations/)).toBeInTheDocument()
    expect(screen.getByText(/Audit history is kept/)).toBeInTheDocument()
    expect(mockedDeleteTruck).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Delete truck TRUCK-001?' })).not.toBeInTheDocument(),
    )
    expect(mockedDeleteTruck).not.toHaveBeenCalled()
  })

  it('deletes a truck after confirmation and shows a success toast', async () => {
    renderWithProviders(<Trucks />)
    await screen.findByText('TRUCK-001')

    await userEvent.click(screen.getByRole('button', { name: 'Delete TRUCK-001' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete truck TRUCK-001?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete truck' }))

    await waitFor(() => expect(mockedDeleteTruck).toHaveBeenCalledWith('truck-1'))
    expect(await screen.findByText('Truck deleted')).toBeInTheDocument()
    expect(screen.getByText('TRUCK-001 was deleted.')).toBeInTheDocument()
  })

  it('keeps the delete dialog open and shows a plain-language error on failure', async () => {
    mockedDeleteTruck.mockRejectedValueOnce(new Error('Truck has active allocations.'))
    renderWithProviders(<Trucks />)
    await screen.findByText('TRUCK-001')

    await userEvent.click(screen.getByRole('button', { name: 'Delete TRUCK-001' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delete truck TRUCK-001?' })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete truck' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Truck has active allocations.')
    expect(screen.getByRole('dialog', { name: 'Delete truck TRUCK-001?' })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Delete truck' })).toBeEnabled()
  })

  it('shows a tooltip when hovering an action icon', async () => {
    renderWithProviders(<Trucks />)
    await screen.findByText('TRUCK-001')

    await userEvent.hover(screen.getByRole('button', { name: 'Edit TRUCK-001' }))
    expect(await screen.findByText('Edit truck')).toBeInTheDocument()
  })

  it('shows the empty state with the search controls still visible', async () => {
    mockedListTrucks.mockResolvedValueOnce({ data: [], meta: { page: 1, limit: 10, total: 0 } })
    const { container } = renderWithProviders(<Trucks />)
    expect(await screen.findByText('No trucks found')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Truck number, origin or destination')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="empty"]')).not.toBeNull()
  })

  it('debounces search requests by 500ms while typing', async () => {
    renderWithProviders(<Trucks />)
    await waitFor(() => expect(mockedListTrucks).toHaveBeenCalledTimes(1))

    const searchInput = screen.getByPlaceholderText('Truck number, origin or destination')
    fireEvent.change(searchInput, { target: { value: 'T' } })
    fireEvent.change(searchInput, { target: { value: 'TR' } })
    fireEvent.change(searchInput, { target: { value: 'TRU' } })

    expect(mockedListTrucks).toHaveBeenCalledTimes(1)
    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(mockedListTrucks).toHaveBeenCalledTimes(1)

    await waitFor(() => expect(mockedListTrucks).toHaveBeenCalledTimes(2))
    expect(mockedListTrucks).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'TRU' }))
  })

  it('shows an error state with retry', async () => {
    mockedListTrucks.mockRejectedValueOnce(new Error('Trucks unavailable'))
    renderWithProviders(<Trucks />)
    expect(await screen.findByText('Trucks unavailable')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('TRUCK-001')).toBeInTheDocument()
  })

  it('shows divisions first and fills coordinates when a district is selected from the side menu', async () => {
    renderWithProviders(<Trucks />)
    await screen.findByText('TRUCK-001')
    await userEvent.click(screen.getByRole('button', { name: 'Add Truck' }))

    await userEvent.click(screen.getByRole('button', { name: 'Origin' }))
    expect(await screen.findByRole('menuitem', { name: 'Dhaka' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Gazipur' })).not.toBeInTheDocument()

    await userEvent.hover(screen.getByRole('menuitem', { name: 'Dhaka' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Gazipur' }))
    expect(screen.getByLabelText('Latitude')).toHaveValue(24.0022858)
    expect(screen.getByLabelText('Longitude')).toHaveValue(90.4264283)

    await userEvent.click(screen.getByRole('button', { name: 'Destination' }))
    await userEvent.hover(await screen.findByRole('menuitem', { name: 'Sylhet' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Habiganj' }))
    expect(screen.getByLabelText('Latitude')).toHaveValue(24.374945)
    expect(screen.getByLabelText('Longitude')).toHaveValue(91.41553)
  })

  it('creates a truck through the form and shows a success toast', async () => {
    mockedCreateTruck.mockResolvedValueOnce({ ...sampleTruck, id: 'truck-10', truckNumber: 'TRUCK-010' })
    renderWithProviders(<Trucks />)
    await screen.findByText('TRUCK-001')
    await userEvent.click(screen.getByRole('button', { name: 'Add Truck' }))
    expect(screen.getByRole('dialog', { name: 'Add Truck' })).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Truck number'), 'TRUCK-010')
    await userEvent.type(screen.getByLabelText('Total capacity (pallets)'), '12')
    await userEvent.type(screen.getByLabelText('Min °C'), '-25')
    await userEvent.type(screen.getByLabelText('Max °C'), '-15')
    await userEvent.click(screen.getByRole('button', { name: 'Create Truck' }))

    await waitFor(() => expect(mockedCreateTruck).toHaveBeenCalledOnce())
    expect(mockedCreateTruck.mock.calls[0]?.[0]).toMatchObject({
      truckNumber: 'TRUCK-010',
      totalCapacity: 12,
      temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
    })
    expect(await screen.findByText('Truck created')).toBeInTheDocument()
    expect(screen.getByText('TRUCK-010 was created successfully.')).toBeInTheDocument()
  })

  it('sends null coordinates when clearing them in the edit form', async () => {
    renderWithProviders(<Trucks />)
    await screen.findByText('TRUCK-001')
    await userEvent.click(screen.getByRole('button', { name: 'Edit TRUCK-001' }))
    expect(screen.getByRole('dialog', { name: 'Edit TRUCK-001' })).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '' } })
    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

    await waitFor(() => expect(mockedUpdateTruck).toHaveBeenCalledOnce())
    expect(mockedUpdateTruck).toHaveBeenCalledWith(
      'truck-1',
      expect.objectContaining({
        origin: 'Dhaka',
        destination: 'Chattogram',
        latitude: null,
        longitude: null,
        expectedVersion: 3,
      }),
    )
  })
})
