import { Router } from 'express'
import * as controller from './telemetry.controller.js'

export const telemetryRouter = Router()

telemetryRouter.post('/:truckId/telemetry', controller.ingest)
