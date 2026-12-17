import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MainLayout } from './MainLayout.Component'

describe('MainLayout', () => {
  it('renders children inside the main slot', () => {
    render(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByText('Console content')).toBeInTheDocument()
  })

  it('marks the active navigation item and links to real routes', () => {
    render(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )
    const dashboardLink = screen.getByRole('link', { name: 'Dashboard' })
    expect(dashboardLink).toHaveAttribute('aria-current', 'page')
    expect(dashboardLink).toHaveAttribute('href', '/dashboard')
    expect(screen.getByRole('link', { name: 'Trucks' })).toHaveAttribute('href', '/trucks')
    expect(screen.getByRole('link', { name: 'Bookings' })).toHaveAttribute('href', '/bookings')
    expect(screen.getByRole('link', { name: /Emergencies/ })).toHaveAttribute('href', '/emergencies')
    expect(screen.getByRole('link', { name: 'Rescue Operations' })).toHaveAttribute('href', '/rescue-plans')
    expect(screen.getByRole('link', { name: 'Audit log' })).toHaveAttribute('href', '/audit-logs')
  })

  it('links the brand back to the landing page and shows system status', () => {
    render(
      <MainLayout active="overview">
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByRole('link', { name: 'ColdChain Pro home' })).toHaveAttribute('href', '/')
    expect(screen.getByText('System Online')).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: /Search shipments/ })).toBeInTheDocument()
  })

  it('toggles the sidebar collapsed state from the header button', async () => {
    render(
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

  it('shows the active alert count on the emergencies link and notification bell', () => {
    render(
      <MainLayout active="overview" alertCount={3}>
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument()
    expect(screen.getAllByText('3')).toHaveLength(2)
  })
})
