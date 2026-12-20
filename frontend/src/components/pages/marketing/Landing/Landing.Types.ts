export interface LandingFeature {
  id: 'allocation' | 'spoilage' | 'recovery' | 'visibility'
  title: string
  description: string
}

export interface LandingFleetRow {
  id: 'T-001' | 'T-002' | 'T-003' | 'T-004'
  name: string
  temperature: string
  zone: 'Chilled' | 'Frozen'
  capacity: string
  percent: number
  status: 'Online' | 'At Risk'
}

export interface LandingIndustry {
  id: string
  title: string
  description: string
  image: string
  alt: string
}
