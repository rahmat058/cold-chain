import { Router } from 'express'
import * as controller from './trucks.controller.js'

export const trucksRouter = Router()

trucksRouter.get('/', controller.list)
trucksRouter.get('/:truckId', controller.getById)
trucksRouter.post('/', controller.create)
trucksRouter.patch('/:truckId', controller.update)
trucksRouter.delete('/:truckId', controller.remove)
