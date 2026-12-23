import { describe, expect, it } from 'vitest'
import { buildTruckSlotProjection } from '../../src/features/trucks/trucks.slots.js'

const createdAt = new Date('2026-12-17T10:00:00.000Z')

describe('derived truck slot projection', () => {
  it('orders booking and rescue allocations deterministically and fills available slots', () => {
    const projection = buildTruckSlotProjection({
      truckId: 'truck-1',
      totalCapacity: 6,
      allocatedPallets: 5,
      bookingAllocations: [
        {
          allocationId: 'booking-b',
          shipmentId: 'ship-2',
          shipmentReference: 'SHIP-2',
          palletCount: 2,
          createdAt,
        },
      ],
      rescueAllocations: [
        {
          allocationId: 'rescue-a',
          shipmentId: 'ship-1',
          shipmentReference: 'SHIP-1',
          palletCount: 3,
          createdAt: new Date('2026-12-17T09:00:00.000Z'),
        },
      ],
    })

    expect(projection).toMatchObject({
      truckId: 'truck-1',
      totalCapacity: 6,
      allocatedPallets: 5,
      availablePallets: 1,
    })
    expect(projection.slots).toHaveLength(6)
    expect(projection.slots.map((slot) => slot.slotNumber)).toEqual([1, 2, 3, 4, 5, 6])
    expect(projection.slots.slice(0, 3)).toEqual([
      {
        id: 'truck-1:1',
        slotNumber: 1,
        status: 'RESERVED',
        shipmentId: 'ship-1',
        shipmentReference: 'SHIP-1',
        allocationId: 'rescue-a',
        allocationType: 'RESCUE',
      },
      {
        id: 'truck-1:2',
        slotNumber: 2,
        status: 'RESERVED',
        shipmentId: 'ship-1',
        shipmentReference: 'SHIP-1',
        allocationId: 'rescue-a',
        allocationType: 'RESCUE',
      },
      {
        id: 'truck-1:3',
        slotNumber: 3,
        status: 'RESERVED',
        shipmentId: 'ship-1',
        shipmentReference: 'SHIP-1',
        allocationId: 'rescue-a',
        allocationType: 'RESCUE',
      },
    ])
    expect(projection.slots[3]).toMatchObject({
      slotNumber: 4,
      status: 'OCCUPIED',
      allocationId: 'booking-b',
      allocationType: 'BOOKING',
      shipmentReference: 'SHIP-2',
    })
    expect(projection.slots[5]).toEqual({
      id: 'truck-1:6',
      slotNumber: 6,
      status: 'AVAILABLE',
      shipmentId: null,
      shipmentReference: null,
      allocationId: null,
      allocationType: null,
    })
  })

  it('breaks createdAt ties by stable allocation id', () => {
    const projection = buildTruckSlotProjection({
      truckId: 'truck-2',
      totalCapacity: 2,
      allocatedPallets: 2,
      bookingAllocations: [
        { allocationId: 'b', shipmentId: 's1', shipmentReference: 'SHIP-B', palletCount: 1, createdAt },
        { allocationId: 'a', shipmentId: 's2', shipmentReference: 'SHIP-A', palletCount: 1, createdAt },
      ],
      rescueAllocations: [],
    })
    expect(projection.slots.map((slot) => slot.allocationId)).toEqual(['a', 'b'])
  })

  it('never emits more slots than total capacity even if allocations exceed it', () => {
    const projection = buildTruckSlotProjection({
      truckId: 'truck-3',
      totalCapacity: 2,
      allocatedPallets: 5,
      bookingAllocations: [
        { allocationId: 'a', shipmentId: 's1', shipmentReference: 'SHIP-A', palletCount: 5, createdAt },
      ],
      rescueAllocations: [],
    })
    expect(projection.slots).toHaveLength(2)
    expect(projection.slots.every((slot) => slot.status === 'OCCUPIED')).toBe(true)
    expect(projection.availablePallets).toBe(0)
  })
})
