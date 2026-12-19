import barishalDistricts from '../../data/barishal.json'
import chattogramDistricts from '../../data/chattogram.json'
import dhakaDistricts from '../../data/dhaka.json'
import khulnaDistricts from '../../data/khulna.json'
import mymensinghDistricts from '../../data/mymensingh.json'
import rajshahiDistricts from '../../data/rajshahi.json'
import rangpurDistricts from '../../data/rangpur.json'
import sylhetDistricts from '../../data/sylhet.json'

export interface DistrictLocation {
  id: string
  name: string
  divisionId: string
  divisionName: string
  latitude: number
  longitude: number
}

export interface DivisionLocation {
  id: string
  name: string
  districts: DistrictLocation[]
}

const slug = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const divisionSources = [
  { name: 'Barishal', districts: barishalDistricts },
  { name: 'Chattogram', districts: chattogramDistricts },
  { name: 'Dhaka', districts: dhakaDistricts },
  { name: 'Khulna', districts: khulnaDistricts },
  { name: 'Mymensingh', districts: mymensinghDistricts },
  { name: 'Rajshahi', districts: rajshahiDistricts },
  { name: 'Rangpur', districts: rangpurDistricts },
  { name: 'Sylhet', districts: sylhetDistricts },
]

export const bdDivisions: DivisionLocation[] = divisionSources
  .map((division) => {
    const divisionId = slug(division.name)
    return {
      id: divisionId,
      name: division.name,
      districts: [...division.districts]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((district) => ({
          id: district.id,
          name: district.name,
          divisionId,
          divisionName: division.name,
          latitude: district.latitude,
          longitude: district.longitude,
        })),
    }
  })
  .sort((a, b) => a.name.localeCompare(b.name))

export const bdDistricts: DistrictLocation[] = bdDivisions.flatMap((division) => division.districts)

const districtsByName = new Map(bdDistricts.map((district) => [district.name.toLowerCase(), district]))

export function findDistrictLocation(name: string): DistrictLocation | undefined {
  return districtsByName.get(name.trim().toLowerCase())
}
