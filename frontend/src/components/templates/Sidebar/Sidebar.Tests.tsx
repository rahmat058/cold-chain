import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from './Sidebar.Component'

describe('Sidebar', () => {
  it('renders sidebar content inside the provider and exposes the trigger', () => {
    render(
      <SidebarProvider>
        <Sidebar>
          <SidebarHeader>ColdChain</SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>Dashboard</SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarTrigger />
      </SidebarProvider>,
    )

    expect(screen.getAllByText('ColdChain').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Dashboard').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Toggle Sidebar' })).toBeInTheDocument()
  })
})
