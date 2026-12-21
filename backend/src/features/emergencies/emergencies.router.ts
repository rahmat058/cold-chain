import { Router } from 'express'
import * as controller from './emergencies.controller.js'

export const emergenciesRouter = Router()

emergenciesRouter.post('/', controller.create)
emergenciesRouter.get('/', controller.list)
emergenciesRouter.get('/:emergencyId', controller.getById)
emergenciesRouter.patch('/:emergencyId', controller.update)
emergenciesRouter.delete('/:emergencyId', controller.remove)
