import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './bootstrap/env.js'
import { logger } from './bootstrap/logger.js'
import { mountSwaggerDocs } from './docs/swagger.js'
import { auditRouter } from './features/audit/audit.router.js'
import { bookingsRouter } from './features/bookings/bookings.router.js'
import { dashboardRouter } from './features/dashboard/dashboard.router.js'
import { disruptionsV1Router } from './features/disruptions/disruptions.router.js'
import { emergenciesRouter } from './features/emergencies/emergencies.router.js'
import { healthRouter } from './features/health/health.router.js'
import { rescueRouter } from './features/rescue/rescue.router.js'
import { searchRouter } from './features/search/search.router.js'
import { simulationsRouter } from './features/simulations/simulations.router.js'
import { telemetryRouter } from './features/telemetry/telemetry.router.js'
import { trucksV1Router } from './features/trucks/trucks.v1.router.js'
import { trucksRouter } from './features/trucks/trucks.router.js'
import { asyncHandler } from './shared/async.js'
import { buildCacheKey, getCachedJson, getCacheVersion, invalidateCache, setCachedJson } from './shared/cache.js'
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
  app.use(cors({ origin: env.corsOrigins, exposedHeaders: ['X-Cache'] }))
  app.use(express.json({ limit: '100kb' }))
  app.use((req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store')
    }
    next()
  })

  app.use((req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS' || !req.path.startsWith('/api/')) {
      next()
      return
    }
    const originalJson = res.json.bind(res)
    let invalidated = false
    res.json = ((body: unknown) => {
      if (invalidated) return originalJson(body)
      invalidated = true
      if (res.statusCode >= 200 && res.statusCode < 400) {
        void invalidateCache().finally(() => {
          originalJson(body)
        })
        return res
      }
      return originalJson(body)
    }) as typeof res.json
    next()
  })

  app.use(
    asyncHandler(async (req, res, next) => {
      const cacheableGet = /^\/api\/(?!health(?:\/|$))/.test(req.path)
      if (req.method !== 'GET' || !cacheableGet) {
        next()
        return
      }
      const version = await getCacheVersion()
      if (version === null) {
        res.setHeader('X-Cache', 'BYPASS')
        next()
        return
      }
      const cacheKey = buildCacheKey(version, req.originalUrl)
      const cached = await getCachedJson<{ data: unknown; meta?: unknown }>(cacheKey)
      if (cached !== null) {
        res.setHeader('X-Cache', 'HIT')
        res.status(200).json(cached)
        return
      }
      res.setHeader('X-Cache', 'MISS')
      const originalJson = res.json.bind(res)
      let finalized = false
      res.json = ((body: unknown) => {
        if (finalized) return originalJson(body)
        finalized = true
        if (res.statusCode === 200) {
          void setCachedJson(cacheKey, body).finally(() => {
            originalJson(body)
          })
          return res
        }
        return originalJson(body)
      }) as typeof res.json
      next()
    }),
  )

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

  const apiV1 = express.Router()
  apiV1.use('/trucks', trucksV1Router)
  apiV1.use('/trucks', telemetryRouter)
  apiV1.use('/bookings', bookingsRouter)
  apiV1.use('/audit-logs', auditRouter)
  apiV1.use('/simulations', simulationsRouter)
  apiV1.use('/', disruptionsV1Router)
  app.use('/api/v1', apiV1)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
