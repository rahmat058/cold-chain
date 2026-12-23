import { Router } from 'express'
import * as controller from './trucks.controller.js'

export const trucksV1Router = Router()

trucksV1Router.get('/', controller.list)
trucksV1Router.post('/', controller.create)
trucksV1Router.get('/:truckId/slots', controller.listTruckSlots)
trucksV1Router.get('/:truckId', controller.getById)
trucksV1Router.patch('/:truckId', controller.update)
trucksV1Router.delete('/:truckId', controller.remove)
