import { Router } from 'express'
import * as controller from './disruptions.controller.js'

export const disruptionsV1Router = Router()

disruptionsV1Router.get('/disruptions', controller.list)
disruptionsV1Router.post('/disruptions', controller.create)
disruptionsV1Router.get('/disruptions/:disruptionId', controller.getById)
disruptionsV1Router.patch('/disruptions/:disruptionId', controller.update)
disruptionsV1Router.delete('/disruptions/:disruptionId', controller.remove)
disruptionsV1Router.post('/disruptions/:disruptionId/rescue-plans/generate', controller.generateRescuePlan)
disruptionsV1Router.get('/disruptions/:disruptionId/rescue-plans', controller.listRescuePlans)
disruptionsV1Router.get('/rescue-plans/:rescuePlanId', controller.getRescuePlan)
disruptionsV1Router.delete('/rescue-plans/:rescuePlanId', controller.deleteRescuePlan)
disruptionsV1Router.post('/rescue-plans/:rescuePlanId/approve', controller.approveRescuePlan)
disruptionsV1Router.post('/rescue-plans/:rescuePlanId/execute', controller.executeRescuePlan)
disruptionsV1Router.post('/rescue-plans/:rescuePlanId/reject', controller.rejectRescuePlan)
