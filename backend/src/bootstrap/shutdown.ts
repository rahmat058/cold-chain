import type { Server } from 'node:http'
import { logger } from './logger.js'
import { disconnectDatabase } from './database.js'
import { disconnectRedis } from './redis.js'

export const registerProcessHandlers = (): void => {
  process.on('uncaughtException', (err: Error) => {
    logger.error(`Uncaught exception: ${err.stack ?? err.message}`)
    process.exit(1)
  })

  process.on('unhandledRejection', (reason: unknown) => {
    logger.error(`Unhandled rejection: ${String(reason)}`)
    process.exit(1)
  })
}

export const registerGracefulShutdown = (server: Server): void => {
  const shutdown = (signal: string): void => {
    logger.info(`${signal} received, shutting down gracefully`)
    server.close(() => {
      void Promise.allSettled([disconnectDatabase(), disconnectRedis()])
        .then((results) => {
          for (const result of results) {
            if (result.status === 'rejected') {
              logger.error(
                `Shutdown cleanup failed: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`,
              )
            }
          }
        })
        .finally(() => process.exit(0))
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))
}
