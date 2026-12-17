export interface LandingFeature {
  id: 'allocation' | 'spoilage' | 'recovery' | 'visibility'
  title: string
  description: string
}

export interface LandingFleetItem {
  id: string
  truck: string
  percent: number
  temperature: string
  tone: 'success' | 'brand' | 'warning'
}

export interface LandingIndustry {
  id: string
  title: string
  description: string
  image: string
  alt: string
}
