import type { LandingFleetRow } from '../Landing.Types'

export const landingFleet: readonly LandingFleetRow[] = [
  {
    id: 'T-001',
    name: 'Truck T-001',
    temperature: '2 to 8°C',
    zone: 'Chilled',
    capacity: '12/16 pallets',
    percent: 0.75,
    status: 'Online',
  },
  {
    id: 'T-002',
    name: 'Truck T-002',
    temperature: '-20°C',
    zone: 'Frozen',
    capacity: '8/12 pallets',
    percent: 0.67,
    status: 'Online',
  },
  {
    id: 'T-003',
    name: 'Truck T-003',
    temperature: '2 to 8°C',
    zone: 'Chilled',
    capacity: '6/10 pallets',
    percent: 0.6,
    status: 'Online',
  },
  {
    id: 'T-004',
    name: 'Truck T-004',
    temperature: '-20°C',
    zone: 'Frozen',
    capacity: '4/8 pallets',
    percent: 0.5,
    status: 'At Risk',
  },
]
