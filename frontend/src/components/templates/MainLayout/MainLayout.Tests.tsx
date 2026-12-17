import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MainLayout } from './MainLayout.Component'

describe('MainLayout', () => {
  it('renders children inside the main slot', () => {
    render(
      <MainLayout active="overview" onNavigate={() => undefined}>
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByText('Console content')).toBeInTheDocument()
  })

  it('marks the active navigation item and calls onNavigate on click', async () => {
    const onNavigate = vi.fn()
    render(
      <MainLayout active="overview" onNavigate={onNavigate}>
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByRole('button', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
    await userEvent.click(screen.getByRole('button', { name: 'Trucks' }))
    expect(onNavigate).toHaveBeenCalledWith('trucks')
  })

  it('links the brand back to the landing page and shows system status', () => {
    render(
      <MainLayout active="overview" onNavigate={() => undefined}>
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByRole('link', { name: 'ColdChain Pro home' })).toHaveAttribute('href', '/')
    expect(screen.getByText('System Online')).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: /Search shipments/ })).toBeInTheDocument()
  })

  it('shows the active alert count on the emergencies link and notification bell', () => {
    render(
      <MainLayout active="overview" onNavigate={() => undefined} alertCount={3}>
        <p>Console content</p>
      </MainLayout>,
    )
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument()
    expect(screen.getAllByText('3')).toHaveLength(2)
  })
})
