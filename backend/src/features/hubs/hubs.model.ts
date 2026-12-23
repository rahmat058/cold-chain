import type { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import type { DatabaseClient } from '../../shared/capacity.js'

export const hubSelect = {
  id: true,
  code: true,
  name: true,
  region: true,
  latitude: true,
  longitude: true,
} satisfies Prisma.HubSelect

export type HubRecord = Prisma.HubGetPayload<{ select: typeof hubSelect }>

export const findMatchingHubs = (value: string, client: DatabaseClient = prisma) =>
  client.hub.findMany({
    where: {
      OR: [{ code: { equals: value, mode: 'insensitive' } }, { name: { equals: value, mode: 'insensitive' } }],
    },
    select: hubSelect,
    orderBy: [{ code: 'asc' }, { id: 'asc' }],
  })
