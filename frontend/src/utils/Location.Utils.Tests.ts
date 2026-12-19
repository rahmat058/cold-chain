import { describe, expect, it } from 'vitest'
import { bdDistricts, bdDivisions, findDistrictLocation } from './Location.Utils'

describe('Location.Utils', () => {
  it('builds divisions with their districts and coordinates', () => {
    expect(bdDivisions).toHaveLength(8)
    expect(bdDistricts).toHaveLength(64)

    const dhaka = bdDivisions.find((division) => division.name === 'Dhaka')
    expect(dhaka).toBeDefined()
    expect(dhaka?.districts).toHaveLength(13)

    const dhakaDistrict = dhaka?.districts.find((district) => district.name === 'Dhaka')
    expect(dhakaDistrict?.divisionName).toBe('Dhaka')
    expect(dhakaDistrict?.latitude).toBeCloseTo(23.7115253)
    expect(dhakaDistrict?.longitude).toBeCloseTo(90.4111451)

    const gazipur = dhaka?.districts.find((district) => district.name === 'Gazipur')
    expect(gazipur?.latitude).toBeCloseTo(24.0022858)
    expect(gazipur?.longitude).toBeCloseTo(90.4264283)
  })

  it('looks up district coordinates by name case-insensitively', () => {
    expect(findDistrictLocation(' gazipur ')?.latitude).toBeCloseTo(24.0022858)
    expect(findDistrictLocation('Unknown')).toBeUndefined()
  })
})
