import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './bootstrap/env.js'
import { logger } from './bootstrap/logger.js'
import { mountSwaggerDocs } from './docs/swagger.js'
import { auditRouter } from './features/audit/audit.router.js'
import { bookingsRouter } from './features/bookings/bookings.router.js'
import { dashboardRouter } from './features/dashboard/dashboard.router.js'
import { emergenciesRouter } from './features/emergencies/emergencies.router.js'
import { healthRouter } from './features/health/health.router.js'
import { rescueRouter } from './features/rescue/rescue.router.js'
import { searchRouter } from './features/search/search.router.js'
import { trucksRouter } from './features/trucks/trucks.router.js'
import { errorHandler, notFoundHandler } from './shared/error.js'

export const buildApp = () => {
  const app = express()

  app.disable('x-powered-by')

  app.use((req, res, next) => {
    const startedAt = Date.now()
    res.on('finish', () => {
      logger.http(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - startedAt}ms`)
    })
    next()
  })

  // Mount before Helmet so Swagger UI's inline styles and assets load under the default CSP.
  mountSwaggerDocs(app)

  app.use(helmet())
  app.use(cors({ origin: env.corsOrigins }))
  app.use(express.json({ limit: '100kb' }))

  app.use('/health', healthRouter)
  app.use('/api/health', healthRouter)

  const api = express.Router()
  api.use('/trucks', trucksRouter)
  api.use('/bookings', bookingsRouter)
  api.use('/emergencies', emergenciesRouter)
  api.use('/audit-logs', auditRouter)
  api.use('/dashboard', dashboardRouter)
  api.use('/search', searchRouter)
  api.use('/', rescueRouter)
  app.use('/api', api)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
