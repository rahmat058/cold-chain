import { asyncHandler } from '../../shared/async.js'
import { sendSuccess } from '../../shared/http.js'
import * as service from './trucks.service.js'
import { createTruckSchema, listTrucksQuerySchema, truckIdParamSchema, updateTruckSchema } from './trucks.validation.js'
import type { CreateTruckInput, TruckListFilters, UpdateTruckInput } from './trucks.types.js'

export const list = asyncHandler(async (req, res) => {
  const filters = listTrucksQuerySchema.parse(req.query) as TruckListFilters
  const result = await service.listTrucks(filters)
  sendSuccess(res, result.data, { ...result.meta })
})

export const getById = asyncHandler(async (req, res) => {
  const { truckId } = truckIdParamSchema.parse(req.params)
  const result = await service.getTruck(truckId)
  sendSuccess(res, result)
})

export const listTruckSlots = asyncHandler(async (req, res) => {
  const { truckId } = truckIdParamSchema.parse(req.params)
  const result = await service.getTruckSlots(truckId)
  sendSuccess(res, result)
})

export const create = asyncHandler(async (req, res) => {
  const input = createTruckSchema.parse(req.body) as CreateTruckInput
  const result = await service.createTruck(input)
  sendSuccess(res, result, undefined, 201)
})

export const update = asyncHandler(async (req, res) => {
  const { truckId } = truckIdParamSchema.parse(req.params)
  const input = updateTruckSchema.parse(req.body) as UpdateTruckInput
  const result = await service.updateTruck(truckId, input)
  sendSuccess(res, result)
})

export const remove = asyncHandler(async (req, res) => {
  const { truckId } = truckIdParamSchema.parse(req.params)
  const result = await service.deleteTruck(truckId)
  sendSuccess(res, result)
})
