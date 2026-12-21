import { Router } from 'express'
import * as controller from './rescue.controller.js'

export const rescueRouter = Router()

rescueRouter.post('/emergencies/:emergencyId/plan', controller.generate)
rescueRouter.get('/emergencies/:emergencyId/plans', controller.list)
rescueRouter.get('/rescue-plans/:rescuePlanId', controller.getById)
rescueRouter.delete('/rescue-plans/:rescuePlanId', controller.remove)
rescueRouter.post('/rescue-plans/:rescuePlanId/approve', controller.approve)
rescueRouter.post('/rescue-plans/:rescuePlanId/reject', controller.reject)
