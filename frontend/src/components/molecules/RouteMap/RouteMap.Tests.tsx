import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RouteMap } from './RouteMap.Component'
import type { RouteMapMarker } from './RouteMap.Types'

const markers: RouteMapMarker[] = [
  {
    id: 'truck-1',
    label: 'TRUCK-001',
    detail: 'Available · 8/10 pallets',
    tone: 'healthy',
    origin: 'Dhaka',
    destination: 'Chattogram',
  },
  {
    id: 'truck-2',
    label: 'TRUCK-005',
    detail: 'Maintenance',
    tone: 'warning',
    origin: 'Dhaka',
    destination: 'Khulna',
  },
]

describe('RouteMap', () => {
  it('renders an accessible map image with a marker list alternative', () => {
    render(<RouteMap markers={markers} mapLabel="Fleet map" />)
    expect(screen.getByRole('img', { name: 'Fleet map' })).toBeInTheDocument()
    expect(screen.getAllByText(/TRUCK-001/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Dhaka to Chattogram/)).toBeInTheDocument()
  })
})
