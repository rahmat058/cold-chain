import { Router } from 'express'
import * as controller from './bookings.controller.js'

export const bookingsRouter = Router()

bookingsRouter.post('/', controller.create)
bookingsRouter.get('/', controller.list)
bookingsRouter.get('/:bookingId', controller.getById)
bookingsRouter.patch('/:bookingId', controller.update)
bookingsRouter.delete('/:bookingId', controller.remove)
bookingsRouter.post('/:bookingId/cancel', controller.cancel)
