import { Prisma } from '@prisma/client'
import { prisma } from '../../bootstrap/database.js'
import { getTruckAllocatedPallets } from '../../shared/capacity.js'
import { AppError, appError } from '../../shared/error.js'
import { hashRequest } from '../../shared/idempotency.js'
import { claimIdempotencyRecord, completeIdempotencyRecord } from '../../shared/idempotencyStore.js'
import { lockEmergencyRows, lockTruckRows } from '../../shared/locks.js'
import { withTransactionRetry } from '../../shared/retry.js'
import { toRequiredNumber } from '../../shared/numbers.js'
import { allocatePalletsDeterministic, routeFitScore } from '../../shared/routing.js'
import { zonesCoverRange } from '../../shared/temperature.js'
import { recordAudit } from '../audit/audit.service.js'
import * as model from './bookings.model.js'
import { sendBookingConfirmationEmail } from './bookings.mail.js'
import type { BookingRecord } from './bookings.model.js'
import type {
  AllocationStatus,
  BookingCreationDto,
  BookingDto,
  BookingCreationAllocationDto,
  BookingListFilters,
  BookingListResult,
  BookingStatus,
  CreateBookingInput,
  ShipmentStatus,
  UpdateBookingInput,
  Urgency,
} from './bookings.types.js'

const mapBooking = (record: BookingRecord): BookingDto => {
  const allocations = record.allocations.map((allocation) => ({
    id: allocation.id,
    truckId: allocation.truckId,
    truckNumber: allocation.truck.truckNumber,
    palletCount: allocation.palletCount,
    status: allocation.status as AllocationStatus,
  }))
  return {
    bookingId: record.id,
    shipmentId: record.shipmentId,
    status: record.status as BookingStatus,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    shipment: {
      id: record.shipment.id,
      reference: record.shipment.reference,
      palletCount: record.shipment.palletCount,
      requiredMinTemp: toRequiredNumber(record.shipment.requiredMinTemp),
      requiredMaxTemp: toRequiredNumber(record.shipment.requiredMaxTemp),
      origin: record.shipment.origin,
      destination: record.shipment.destination,
      urgency: record.shipment.urgency as Urgency,
      status: record.shipment.status as ShipmentStatus,
      deliveryBy: record.shipment.deliveryBy ? record.shipment.deliveryBy.toISOString() : null,
    },
    allocations,
    totalAllocated: allocations.reduce((sum, allocation) => sum + allocation.palletCount, 0),
  }
}

const mapBookingCreation = (record: BookingRecord): BookingCreationDto => {
  const allocations: BookingCreationAllocationDto[] = record.allocations.map((allocation) => ({
    truckId: allocation.truckId,
    truckNumber: allocation.truck.truckNumber,
    palletCount: allocation.palletCount,
  }))
  return {
    bookingId: record.id,
    shipmentId: record.shipmentId,
    status: 'CONFIRMED',
    allocations,
    totalAllocated: allocations.reduce((sum, allocation) => sum + allocation.palletCount, 0),
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const parseStoredResponse = (value: Prisma.JsonValue): BookingCreationDto => {
  if (!isRecord(value)) {
    throw appError('INTERNAL_ERROR', 'Stored idempotency response is invalid.')
  }
  const allocationsValue = value.allocations
  if (
    typeof value.bookingId !== 'string' ||
    typeof value.shipmentId !== 'string' ||
    typeof value.totalAllocated !== 'number' ||
    !Array.isArray(allocationsValue)
  ) {
    throw appError('INTERNAL_ERROR', 'Stored idempotency response is invalid.')
  }
  const allocations: BookingCreationAllocationDto[] = allocationsValue.map((entry) => {
    if (
      !isRecord(entry) ||
      typeof entry.truckId !== 'string' ||
      typeof entry.truckNumber !== 'string' ||
      typeof entry.palletCount !== 'number'
    ) {
      throw appError('INTERNAL_ERROR', 'Stored idempotency response is invalid.')
    }
    return {
      truckId: entry.truckId,
      truckNumber: entry.truckNumber,
      palletCount: entry.palletCount,
    }
  })
  return {
    bookingId: value.bookingId,
    shipmentId: value.shipmentId,
    status: 'CONFIRMED',
    allocations,
    totalAllocated: value.totalAllocated,
  }
}

const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'

const shipmentDataFromInput = (input: CreateBookingInput) => ({
  reference: input.shipment.reference,
  palletCount: input.shipment.palletCount,
  requiredMinTemp: input.shipment.requiredMinTemp,
  requiredMaxTemp: input.shipment.requiredMaxTemp,
  origin: input.shipment.origin,
  destination: input.shipment.destination,
  urgency: (input.shipment.urgency ?? 'MEDIUM') as Urgency,
  deliveryBy: input.shipment.deliveryBy ? new Date(input.shipment.deliveryBy) : null,
})

export const createBooking = async (input: CreateBookingInput, idempotencyKey: string): Promise<BookingCreationDto> => {
  const requestHash = hashRequest(input)
  try {
    const result = await withTransactionRetry(() =>
      prisma.$transaction(
        async (tx) => {
          const idempotencyRecord = await claimIdempotencyRecord(tx, 'BOOKING', idempotencyKey, requestHash)
          if (!idempotencyRecord) {
            throw appError('INTERNAL_ERROR', 'Unable to claim idempotency record.')
          }
          if (idempotencyRecord.requestHash !== requestHash) {
            throw appError('IDEMPOTENCY_KEY_REUSED', 'This Idempotency-Key was already used with a different payload.')
          }
          if (idempotencyRecord.status === 'COMPLETED' && idempotencyRecord.response !== null) {
            return { response: parseStoredResponse(idempotencyRecord.response), created: false }
          }
          if (idempotencyRecord.status !== 'PROCESSING') {
            throw appError(
              'CAPACITY_CHANGED_RETRY',
              'The previous booking request did not complete. Retry the request.',
            )
          }

          const existingShipment = await model.findShipmentByReference(input.shipment.reference, tx)
          if (existingShipment && existingShipment.bookings.length > 0) {
            throw appError(
              'SHIPMENT_ALREADY_BOOKED',
              `Shipment ${input.shipment.reference} already has an active booking.`,
            )
          }

          const requirement = {
            requiredMinTemp: input.shipment.requiredMinTemp,
            requiredMaxTemp: input.shipment.requiredMaxTemp,
          }
          const availableTrucks = await model.listAvailableTrucksWithZones(tx)
          const tempCompatible = availableTrucks.filter((truck) =>
            zonesCoverRange(
              truck.temperatureZones.map((zone) => ({
                minTemp: toRequiredNumber(zone.minTemp),
                maxTemp: toRequiredNumber(zone.maxTemp),
              })),
              requirement,
            ),
          )
          if (tempCompatible.length === 0) {
            throw appError(
              'NO_TEMPERATURE_COMPATIBLE_TRUCK',
              'No available truck covers the required temperature range.',
            )
          }

          await lockTruckRows(
            tx,
            tempCompatible.map((truck) => truck.id),
          )

          const revalidated = await Promise.all(
            tempCompatible.map(async (candidate) => {
              const truck = await model.findTruckWithZonesById(candidate.id, tx)
              if (!truck || truck.status !== 'AVAILABLE') return null
              const coversRange = zonesCoverRange(
                truck.temperatureZones.map((zone) => ({
                  minTemp: toRequiredNumber(zone.minTemp),
                  maxTemp: toRequiredNumber(zone.maxTemp),
                })),
                requirement,
              )
              if (!coversRange) return null
              const allocatedPallets = await getTruckAllocatedPallets(tx, truck.id)
              const availablePallets = Math.max(0, truck.totalCapacity - allocatedPallets)
              return {
                truckId: truck.id,
                truckNumber: truck.truckNumber,
                availablePallets,
                routeFit: routeFitScore(truck, {
                  origin: input.shipment.origin,
                  destination: input.shipment.destination,
                }),
              }
            }),
          )
          const eligibleTrucks = revalidated.filter((truck) => truck !== null)
          if (eligibleTrucks.length === 0) {
            throw appError('INSUFFICIENT_CAPACITY', 'No eligible truck capacity is available for this shipment.')
          }
          const { allocations, uncoveredPallets } = allocatePalletsDeterministic(
            eligibleTrucks,
            input.shipment.palletCount,
          )
          if (uncoveredPallets > 0) {
            throw appError('INSUFFICIENT_CAPACITY', 'No complete allocation is possible for this shipment.')
          }

          const shipmentData = shipmentDataFromInput(input)
          const shipment = existingShipment
            ? await model.updateShipmentRecord(existingShipment.id, shipmentData, tx)
            : await model.createShipmentRecord(shipmentData, tx)

          const booking = await model.createBookingRecord(
            shipment.id,
            allocations.map((allocation) => ({
              truckId: allocation.truckId,
              palletCount: allocation.palletCount,
            })),
            tx,
          )
          const response = mapBookingCreation(booking)

          await recordAudit(
            {
              actor: 'system',
              action: 'BOOKING_CREATED',
              entityType: 'BOOKING',
              entityId: booking.id,
              metadata: {
                shipmentId: shipment.id,
                shipmentReference: shipment.reference,
                palletCount: input.shipment.palletCount,
                totalAllocated: response.totalAllocated,
                allocations: response.allocations.map((allocation) => ({
                  truckId: allocation.truckId,
                  truckNumber: allocation.truckNumber,
                  palletCount: allocation.palletCount,
                })),
              },
            },
            tx,
          )
          for (const allocation of booking.allocations) {
            await recordAudit(
              {
                actor: 'system',
                action: 'ALLOCATION_CREATED',
                entityType: 'BOOKING_ALLOCATION',
                entityId: allocation.id,
                metadata: {
                  bookingId: booking.id,
                  truckId: allocation.truckId,
                  palletCount: allocation.palletCount,
                },
              },
              tx,
            )
          }

          await completeIdempotencyRecord(tx, idempotencyRecord.id, response as unknown as Prisma.InputJsonValue)
          return { response, created: true }
        },
        { timeout: 15000, maxWait: 5000 },
      ),
    )
    if (result.created) {
      await sendBookingConfirmationEmail(input, result.response)
    }
    return result.response
  } catch (error: unknown) {
    if (error instanceof AppError && error.code === 'IDEMPOTENCY_KEY_REUSED') {
      await recordAudit({
        actor: 'system',
        action: 'IDEMPOTENCY_CONFLICT',
        entityType: 'IDEMPOTENCY_RECORD',
        entityId: idempotencyKey,
        metadata: { reason: 'IDEMPOTENCY_KEY_REUSED', scope: 'BOOKING' },
      })
    }
    if (isUniqueViolation(error)) {
      throw appError('SHIPMENT_ALREADY_BOOKED', `Shipment ${input.shipment.reference} already has an active booking.`)
    }
    throw error
  }
}

export const listBookings = async (filters: BookingListFilters): Promise<BookingListResult> => {
  const [records, total] = await Promise.all([model.listBookingRecords(filters), model.countBookingRecords(filters)])
  return {
    data: records.map(mapBooking),
    meta: { page: filters.page, limit: filters.limit, total },
  }
}

export const getBooking = async (bookingId: string): Promise<BookingDto> => {
  const booking = await model.findBookingById(bookingId)
  if (!booking) {
    throw appError('NOT_FOUND', 'Booking not found.')
  }
  return mapBooking(booking)
}

export const cancelBooking = async (bookingId: string): Promise<BookingDto> => {
  return withTransactionRetry(() =>
    prisma.$transaction(
      async (tx) => {
        const locked = await model.lockBookingRow(tx, bookingId)
        if (!locked) {
          throw appError('NOT_FOUND', 'Booking not found.')
        }
        const booking = await model.findBookingById(bookingId, tx)
        if (!booking) {
          throw appError('NOT_FOUND', 'Booking not found.')
        }
        if (booking.status === 'CANCELLED') {
          return mapBooking(booking)
        }

        const activeAllocations = booking.allocations.filter((allocation) => allocation.status === 'ACTIVE')
        await lockTruckRows(
          tx,
          activeAllocations.map((allocation) => allocation.truckId),
        )
        const releasedAt = new Date()
        await model.releaseActiveAllocations(bookingId, releasedAt, tx)
        await model.updateBookingStatus(bookingId, 'CANCELLED', tx)
        await model.updateShipmentStatus(booking.shipmentId, 'CANCELLED', tx)

        await recordAudit(
          {
            actor: 'system',
            action: 'BOOKING_CANCELLED',
            entityType: 'BOOKING',
            entityId: bookingId,
            metadata: {
              shipmentId: booking.shipmentId,
              releasedAllocations: activeAllocations.length,
              releasedPallets: activeAllocations.reduce((sum, allocation) => sum + allocation.palletCount, 0),
            },
          },
          tx,
        )
        for (const allocation of activeAllocations) {
          await recordAudit(
            {
              actor: 'system',
              action: 'ALLOCATION_RELEASED',
              entityType: 'BOOKING_ALLOCATION',
              entityId: allocation.id,
              metadata: {
                bookingId,
                truckId: allocation.truckId,
                palletCount: allocation.palletCount,
              },
            },
            tx,
          )
        }

        const updated = await model.findBookingById(bookingId, tx)
        if (!updated) {
          throw appError('INTERNAL_ERROR', 'Booking could not be reloaded after cancellation.')
        }
        return mapBooking(updated)
      },
      { timeout: 15000, maxWait: 5000 },
    ),
  )
}

export const updateBooking = async (bookingId: string, input: UpdateBookingInput): Promise<BookingDto> => {
  try {
    return await withTransactionRetry(() =>
      prisma.$transaction(
        async (tx) => {
          const locked = await model.lockBookingRow(tx, bookingId)
          if (!locked) {
            throw appError('NOT_FOUND', 'Booking not found.')
          }
          const existing = await model.findBookingById(bookingId, tx)
          if (!existing) {
            throw appError('NOT_FOUND', 'Booking not found.')
          }
          if (existing.status !== 'CONFIRMED' && existing.status !== 'DISRUPTED') {
            throw appError('BOOKING_NOT_EDITABLE', 'Only active bookings can be edited.')
          }

          if (input.shipment.reference !== existing.shipment.reference) {
            const duplicate = await model.findShipmentByReference(input.shipment.reference, tx)
            if (duplicate && duplicate.id !== existing.shipmentId) {
              throw appError('SHIPMENT_ALREADY_BOOKED', `Shipment ${input.shipment.reference} is already booked.`)
            }
          }

          const initialTrucks = await model.listAllTrucksWithZones(tx)
          await lockTruckRows(
            tx,
            initialTrucks.map((truck) => truck.id),
          )
          const trucks = await model.listAllTrucksWithZones(tx)

          const previousAllocations = existing.allocations.map((allocation) => ({
            truckId: allocation.truckId,
            truckNumber: allocation.truck.truckNumber,
            palletCount: allocation.palletCount,
            status: allocation.status,
          }))

          await model.deleteBookingAllocations(bookingId, tx)

          const requirement = {
            requiredMinTemp: input.shipment.requiredMinTemp,
            requiredMaxTemp: input.shipment.requiredMaxTemp,
          }
          const tempCompatible = trucks.filter(
            (truck) =>
              truck.status === 'AVAILABLE' &&
              zonesCoverRange(
                truck.temperatureZones.map((zone) => ({
                  minTemp: toRequiredNumber(zone.minTemp),
                  maxTemp: toRequiredNumber(zone.maxTemp),
                })),
                requirement,
              ),
          )
          if (tempCompatible.length === 0) {
            throw appError(
              'NO_TEMPERATURE_COMPATIBLE_TRUCK',
              'No available truck covers the required temperature range.',
            )
          }

          const candidates = await Promise.all(
            tempCompatible.map(async (truck) => {
              const allocatedPallets = await getTruckAllocatedPallets(tx, truck.id)
              return {
                truckId: truck.id,
                truckNumber: truck.truckNumber,
                availablePallets: Math.max(0, truck.totalCapacity - allocatedPallets),
                routeFit: routeFitScore(truck, {
                  origin: input.shipment.origin,
                  destination: input.shipment.destination,
                }),
              }
            }),
          )
          const { allocations, uncoveredPallets } = allocatePalletsDeterministic(candidates, input.shipment.palletCount)
          if (uncoveredPallets > 0) {
            throw appError('INSUFFICIENT_CAPACITY', 'No complete allocation is possible for this shipment.')
          }

          await model.createBookingAllocations(
            bookingId,
            allocations.map((allocation) => ({
              truckId: allocation.truckId,
              palletCount: allocation.palletCount,
            })),
            tx,
          )

          const shipmentData = shipmentDataFromInput(input)
          await model.updateShipmentDetailsRecord(
            existing.shipmentId,
            {
              ...shipmentData,
              status: existing.status === 'DISRUPTED' ? 'DISRUPTED' : 'BOOKED',
            },
            tx,
          )

          const updated = await model.findBookingById(bookingId, tx)
          if (!updated) {
            throw appError('INTERNAL_ERROR', 'Booking could not be reloaded after update.')
          }
          const newAllocations = updated.allocations.map((allocation) => ({
            allocationId: allocation.id,
            truckId: allocation.truckId,
            truckNumber: allocation.truck.truckNumber,
            palletCount: allocation.palletCount,
            status: allocation.status,
          }))
          const changedFields = [
            ['reference', existing.shipment.reference, input.shipment.reference],
            ['palletCount', existing.shipment.palletCount, input.shipment.palletCount],
            ['requiredMinTemp', toRequiredNumber(existing.shipment.requiredMinTemp), input.shipment.requiredMinTemp],
            ['requiredMaxTemp', toRequiredNumber(existing.shipment.requiredMaxTemp), input.shipment.requiredMaxTemp],
            ['origin', existing.shipment.origin, input.shipment.origin],
            ['destination', existing.shipment.destination, input.shipment.destination],
            ['urgency', existing.shipment.urgency, input.shipment.urgency ?? 'MEDIUM'],
            [
              'deliveryBy',
              existing.shipment.deliveryBy ? existing.shipment.deliveryBy.toISOString() : null,
              input.shipment.deliveryBy ? new Date(input.shipment.deliveryBy).toISOString() : null,
            ],
          ]
            .filter(([, previous, next]) => previous !== next)
            .map(([field]) => field as string)

          await recordAudit(
            {
              actor: 'system',
              action: 'BOOKING_UPDATED',
              entityType: 'BOOKING',
              entityId: bookingId,
              metadata: {
                bookingId,
                shipmentId: existing.shipmentId,
                shipmentReference: input.shipment.reference,
                changedFields,
                previousAllocations,
                newAllocations,
                totalAllocated: newAllocations.reduce((sum, allocation) => sum + allocation.palletCount, 0),
              },
            },
            tx,
          )

          return mapBooking(updated)
        },
        { timeout: 15000, maxWait: 5000 },
      ),
    )
  } catch (error: unknown) {
    if (isUniqueViolation(error)) {
      throw appError('SHIPMENT_ALREADY_BOOKED', `Shipment ${input.shipment.reference} is already booked.`)
    }
    throw error
  }
}

export const deleteBooking = async (bookingId: string): Promise<{ id: string }> => {
  return withTransactionRetry(() =>
    prisma.$transaction(
      async (tx) => {
        const existing = await model.findBookingById(bookingId, tx)
        if (!existing) {
          throw appError('NOT_FOUND', 'Booking not found.')
        }

        const initialSourceIds = existing.allocations.map((allocation) => allocation.id)
        const initialPlans = await model.findRescuePlansForBookingDeletion(existing.shipmentId, initialSourceIds, tx)
        await lockEmergencyRows(
          tx,
          initialPlans.map((plan) => plan.emergencyId),
        )
        const locked = await model.lockBookingRow(tx, bookingId)
        if (!locked) {
          throw appError('NOT_FOUND', 'Booking not found.')
        }

        const booking = await model.findBookingById(bookingId, tx)
        if (!booking) {
          throw appError('NOT_FOUND', 'Booking not found.')
        }

        const sourceAllocationIds = booking.allocations.map((allocation) => allocation.id)
        const plans = await model.findRescuePlansForBookingDeletion(booking.shipmentId, sourceAllocationIds, tx)
        const planIds = [...new Set(plans.map((plan) => plan.id))]
        await lockTruckRows(
          tx,
          booking.allocations.map((allocation) => allocation.truckId),
        )

        const deletedPlans = planIds.length > 0 ? await model.deleteRescuePlansByIds(planIds, tx) : { count: 0 }
        const deletedAllocations = await model.deleteBookingAllocations(bookingId, tx)
        await model.deleteBookingRecord(bookingId, tx)

        let deletedShipment = false
        const remainingBookings = await model.countBookingsByShipment(booking.shipmentId, tx)
        if (remainingBookings === 0) {
          await model.deleteShipmentRecord(booking.shipmentId, tx)
          deletedShipment = true
        }

        await recordAudit(
          {
            actor: 'system',
            action: 'BOOKING_DELETED',
            entityType: 'BOOKING',
            entityId: bookingId,
            metadata: {
              bookingId,
              shipmentId: booking.shipmentId,
              shipmentReference: booking.shipment.reference,
              deletedAllocations: deletedAllocations.count,
              deletedRescuePlans: deletedPlans.count,
              deletedShipment,
            },
          },
          tx,
        )

        return { id: bookingId }
      },
      { timeout: 15000, maxWait: 5000 },
    ),
  )
}
