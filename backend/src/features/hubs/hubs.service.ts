import type { DatabaseClient } from '../../shared/capacity.js'
import { toNumber } from '../../shared/numbers.js'
import * as model from './hubs.model.js'
import type { HubDto } from './hubs.types.js'

export const mapHub = (hub: model.HubRecord): HubDto => ({
  id: hub.id,
  code: hub.code,
  name: hub.name,
  region: hub.region,
  latitude: toNumber(hub.latitude),
  longitude: toNumber(hub.longitude),
})

export const resolveHubId = async (
  value: string | null | undefined,
  client: DatabaseClient,
): Promise<string | null> => {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed === '') return null
  const hubs = await model.findMatchingHubs(trimmed, client)
  if (hubs.length === 0) return null
  const normalized = trimmed.toLowerCase()
  const codeMatch = hubs.find((hub) => hub.code.toLowerCase() === normalized)
  if (codeMatch) return codeMatch.id
  const nameMatch = hubs.find((hub) => hub.name.toLowerCase() === normalized)
  if (nameMatch) return nameMatch.id
  return hubs[0]?.id ?? null
}

export interface ResolvedHubLinks {
  originHubId?: string | null
  destinationHubId?: string | null
}

export const resolveHubLinks = async (
  origin: string | null | undefined,
  destination: string | null | undefined,
  client: DatabaseClient,
): Promise<{ originHubId: string | null; destinationHubId: string | null }> => {
  const [originHubId, destinationHubId] = await Promise.all([
    resolveHubId(origin, client),
    resolveHubId(destination, client),
  ])
  return { originHubId, destinationHubId }
}
