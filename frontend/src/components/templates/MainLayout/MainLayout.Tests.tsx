import { afterEach, describe, expect, it } from 'vitest'
import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { useAlertStore } from '@/store/alerts'
import { useCommandPaletteStore } from '@/store/commandPalette'
import { MainLayout } from './MainLayout.Component'

describe('MainLayout', () => {
  afterEach(() => {
    useAlertStore.setState({ alertCount: 0 })
    useCommandPaletteStore.setState({ isOpen: false })
  })
  it('renders children inside the main slot', () => {
    renderWithProviders(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByText('Console content')).toBeInTheDocument()
  })

  it('marks the active navigation item and links to real routes', () => {
    renderWithProviders(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )
    const dashboardLink = screen.getByRole('link', { name: 'Dashboard' })
    expect(dashboardLink).toHaveAttribute('aria-current', 'page')
    expect(dashboardLink).toHaveAttribute('href', '/dashboard')
    expect(dashboardLink).toHaveClass('bg-brand-50', 'text-brand-700')
    expect(screen.getByRole('link', { name: 'Trucks' })).toHaveAttribute('href', '/trucks')
    expect(screen.getByRole('link', { name: 'Bookings' })).toHaveAttribute('href', '/bookings')
    expect(screen.getByRole('link', { name: /Emergencies/ })).toHaveAttribute('href', '/emergencies')
    expect(screen.getByRole('link', { name: 'Rescue Operations' })).toHaveAttribute('href', '/rescue-plans')
    expect(screen.getByRole('link', { name: 'Load Tests' })).toHaveAttribute('href', '/simulations')
    expect(screen.getByRole('link', { name: 'Audit log' })).toHaveAttribute('href', '/audit-logs')
  })

  it('links the brand back to the landing page and shows system status', () => {
    renderWithProviders(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByRole('link', { name: 'ColdChain Pro home' })).toHaveAttribute('href', '/')
    expect(screen.getByText('System Online')).toBeInTheDocument()
    const searchTrigger = screen.getByRole('button', { name: 'Search shipments, trucks, or locations' })
    expect(searchTrigger).toBeInTheDocument()
    expect(searchTrigger).toHaveAttribute('aria-keyshortcuts', 'Control+K Meta+K')
    expect(screen.getByText('Ctrl K')).toBeInTheDocument()
  })

  it('opens the command palette from the search trigger', async () => {
    renderWithProviders(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Search shipments, trucks, or locations' }))
    expect(useCommandPaletteStore.getState().isOpen).toBe(true)
  })

  it('toggles the sidebar collapsed state from the header button', async () => {
    renderWithProviders(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )

    const collapseButton = screen.getByRole('button', { name: 'Collapse sidebar' })
    expect(collapseButton).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(collapseButton)

    const expandButton = screen.getByRole('button', { name: 'Expand sidebar' })
    expect(expandButton).toHaveAttribute('aria-expanded', 'false')
  })

  it('shows the route name tooltip on hover when the sidebar is collapsed', async () => {
    renderWithProviders(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )

    await userEvent.hover(screen.getByRole('link', { name: 'Trucks' }))
    expect(screen.queryByText('Trucks', { selector: '[data-slot="tooltip-content"]' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))
    await userEvent.hover(screen.getByRole('link', { name: 'Trucks' }))

    const tooltip = await screen.findByText('Trucks', { selector: '[data-slot="tooltip-content"]' })
    expect(tooltip).toBeInTheDocument()
  })

  it('shows the global alert count on the emergencies link and notification bell', () => {
    useAlertStore.getState().setAlertCount(3)

    renderWithProviders(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument()
    expect(screen.getAllByText('3')).toHaveLength(2)
  })

  it('updates both badges when the global alert store changes', () => {
    renderWithProviders(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument()
    expect(screen.queryByText('5')).not.toBeInTheDocument()

    act(() => {
      useAlertStore.getState().setAlertCount(5)
    })

    expect(screen.getAllByText('5')).toHaveLength(2)
  })
})
