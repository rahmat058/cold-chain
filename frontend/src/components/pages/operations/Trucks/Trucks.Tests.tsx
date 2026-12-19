import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { createTruck, listTrucks, updateTruck, type Truck } from '@/services/trucks'
import { Trucks } from './Trucks.Layout'

vi.mock('@/services/trucks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/trucks')>()
  return { ...actual, listTrucks: vi.fn(), createTruck: vi.fn(), updateTruck: vi.fn() }
})

const mockedListTrucks = vi.mocked(listTrucks)
const mockedCreateTruck = vi.mocked(createTruck)
const mockedUpdateTruck = vi.mocked(updateTruck)

const sampleTruck: Truck = {
  id: 'truck-1',
  truckNumber: 'TRUCK-001',
  status: 'AVAILABLE',
  totalCapacity: 10,
  allocatedPallets: 8,
  availablePallets: 2,
  temperatureZones: [{ minTemp: -25, maxTemp: -15 }],
  origin: 'Dhaka',
  destination: 'Chattogram',
  latitude: 23.81,
  longitude: 90.41,
}

describe('Trucks page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockedListTrucks.mockResolvedValue({ data: [sampleTruck], meta: { page: 1, limit: 10, total: 1 } })
    mockedCreateTruck.mockResolvedValue(sampleTruck)
    mockedUpdateTruck.mockResolvedValue(sampleTruck)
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
    expect(within(row).getByText('Available')).toBeInTheDocument()
    expect(within(row).getByText('Dhaka → Chattogram')).toBeInTheDocument()
    expect(within(row).getByText(/8\/10/)).toBeInTheDocument()
    expect(within(row).getByText('2 available')).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'Edit TRUCK-001' })).toBeInTheDocument()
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
      }),
    )
  })
})
