import { Router } from 'express'
import * as controller from './simulations.controller.js'

export const simulationsRouter = Router()

simulationsRouter.post('/flash-surge', controller.flashSurge)
simulationsRouter.post('/retry-storm', controller.retryStorm)
