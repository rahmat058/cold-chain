import { Router } from 'express'
import { checkDatabase } from '../../bootstrap/database.js'
import { checkRedis } from '../../bootstrap/redis.js'
import { asyncHandler } from '../../shared/async.js'
import { appError } from '../../shared/error.js'
import { sendSuccess } from '../../shared/http.js'

export const healthRouter = Router()

healthRouter.get('/', (_req, res) => {
  sendSuccess(res, { status: 'ok', service: 'rajtech-api' })
})

healthRouter.get(
  '/ready',
  asyncHandler(async (_req, res) => {
    try {
      await checkDatabase()
    } catch {
      throw appError('DATABASE_UNAVAILABLE', 'Database is not ready.')
    }
    const redisAvailable = await checkRedis()
    sendSuccess(res, { status: 'ready', database: 'up', redis: redisAvailable ? 'up' : 'down' })
  }),
)
