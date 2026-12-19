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

const locatedTruck: RouteMapMarker = {
  id: 'truck-1',
  label: 'TRUCK-001',
  detail: 'Available · 8/10 pallets',
  tone: 'healthy',
  origin: 'Dhaka',
  destination: 'Chattogram',
  latitude: 23.8103,
  longitude: 90.4125,
}

const secondLocatedTruck: RouteMapMarker = {
  id: 'truck-2',
  label: 'TRUCK-005',
  detail: 'Maintenance',
  tone: 'warning',
  origin: 'Dhaka',
  destination: 'Khulna',
  latitude: 24.0023,
  longitude: 91.4155,
}

describe('RouteMap', () => {
  it('renders an accessible map image with a marker list alternative', () => {
    render(<RouteMap markers={markers} mapLabel="Fleet map" />)
    expect(screen.getByRole('img', { name: 'Fleet map' })).toBeInTheDocument()
    expect(screen.getAllByText(/TRUCK-001/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Dhaka to Chattogram/)).toBeInTheDocument()
  })

  it('projects located markers from their coordinates deterministically', () => {
    const { container, rerender } = render(<RouteMap markers={[locatedTruck, secondLocatedTruck]} />)
    const firstTransform = container.querySelector('g[data-marker-id="truck-1"]')?.getAttribute('transform')
    const secondTransform = container.querySelector('g[data-marker-id="truck-2"]')?.getAttribute('transform')

    expect(firstTransform).toBeTruthy()
    expect(secondTransform).toBeTruthy()
    expect(firstTransform).not.toBe(secondTransform)

    rerender(<RouteMap markers={[locatedTruck, secondLocatedTruck]} />)
    expect(container.querySelector('g[data-marker-id="truck-1"]')?.getAttribute('transform')).toBe(firstTransform)
    expect(container.querySelector('g[data-marker-id="truck-2"]')?.getAttribute('transform')).toBe(secondTransform)
  })

  it('changes a marker transform when its stored coordinates change', () => {
    const { container, rerender } = render(<RouteMap markers={[locatedTruck, secondLocatedTruck]} />)
    const initialTransform = container.querySelector('g[data-marker-id="truck-1"]')?.getAttribute('transform')

    rerender(<RouteMap markers={[{ ...locatedTruck, latitude: 30, longitude: 120 }, secondLocatedTruck]} />)
    const movedTransform = container.querySelector('g[data-marker-id="truck-1"]')?.getAttribute('transform')

    expect(initialTransform).toBeTruthy()
    expect(movedTransform).toBeTruthy()
    expect(movedTransform).not.toBe(initialTransform)
  })

  it('centers a single located marker in the map', () => {
    const { container } = render(<RouteMap markers={[locatedTruck]} />)
    expect(container.querySelector('g[data-marker-id="truck-1"]')?.getAttribute('transform')).toBe('translate(178 103)')
  })

  it('falls back to index positions when markers have no coordinates', () => {
    const { container } = render(<RouteMap markers={markers} />)
    expect(container.querySelector('g[data-marker-id="truck-1"]')?.getAttribute('transform')).toBe('translate(46 110)')
    expect(container.querySelector('g[data-marker-id="truck-2"]')?.getAttribute('transform')).toBe('translate(136 44)')
  })
})
