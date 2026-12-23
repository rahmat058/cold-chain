import { compareStableStrings } from '../../shared/routing.js'
import type { TruckSlotAllocationType, TruckSlotDto, TruckSlotsDto, TruckSlotStatus } from './trucks.types.js'

export interface SlotAllocationInput {
  allocationId: string
  shipmentId: string
  shipmentReference: string
  palletCount: number
  createdAt: Date
  allocationType: TruckSlotAllocationType
}

export const buildTruckSlotProjection = (params: {
  truckId: string
  totalCapacity: number
  allocatedPallets: number
  bookingAllocations: Array<Omit<SlotAllocationInput, 'allocationType'>>
  rescueAllocations: Array<Omit<SlotAllocationInput, 'allocationType'>>
}): TruckSlotsDto => {
  const entries: SlotAllocationInput[] = [
    ...params.bookingAllocations.map((allocation) => ({ ...allocation, allocationType: 'BOOKING' as const })),
    ...params.rescueAllocations.map((allocation) => ({ ...allocation, allocationType: 'RESCUE' as const })),
  ].sort(
    (a, b) =>
      a.createdAt.getTime() - b.createdAt.getTime() ||
      compareStableStrings(a.allocationId, b.allocationId) ||
      compareStableStrings(a.allocationType, b.allocationType),
  )

  const slots: TruckSlotDto[] = []
  let slotNumber = 1
  for (const entry of entries) {
    for (let pallet = 0; pallet < entry.palletCount && slotNumber <= params.totalCapacity; pallet += 1) {
      const status: TruckSlotStatus = entry.allocationType === 'BOOKING' ? 'OCCUPIED' : 'RESERVED'
      slots.push({
        id: `${params.truckId}:${slotNumber}`,
        slotNumber,
        status,
        shipmentId: entry.shipmentId,
        shipmentReference: entry.shipmentReference,
        allocationId: entry.allocationId,
        allocationType: entry.allocationType,
      })
      slotNumber += 1
    }
    if (slotNumber > params.totalCapacity) break
  }
  while (slotNumber <= params.totalCapacity) {
    slots.push({
      id: `${params.truckId}:${slotNumber}`,
      slotNumber,
      status: 'AVAILABLE',
      shipmentId: null,
      shipmentReference: null,
      allocationId: null,
      allocationType: null,
    })
    slotNumber += 1
  }

  return {
    truckId: params.truckId,
    totalCapacity: params.totalCapacity,
    allocatedPallets: params.allocatedPallets,
    availablePallets: Math.max(0, params.totalCapacity - params.allocatedPallets),
    slots,
  }
}
