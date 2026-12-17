export interface TemperatureRange {
  minTemp: number
  maxTemp: number
}

export interface TemperatureRequirement {
  requiredMinTemp: number
  requiredMaxTemp: number
}

export const zoneCoversRange = (zone: TemperatureRange, requirement: TemperatureRequirement): boolean =>
  zone.minTemp <= requirement.requiredMinTemp && zone.maxTemp >= requirement.requiredMaxTemp

export const zonesCoverRange = (zones: TemperatureRange[], requirement: TemperatureRequirement): boolean =>
  zones.some((zone) => zoneCoversRange(zone, requirement))
