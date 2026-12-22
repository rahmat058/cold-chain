import { env } from './env.js'
import { logger } from './logger.js'
import { connectDatabase } from './database.js'
import { configureMailer } from './mail.js'
import { connectRedis } from './redis.js'
import { registerProcessHandlers } from './shutdown.js'

export const bootstrap = async () => {
  registerProcessHandlers()
  await connectDatabase()
  await connectRedis()
  configureMailer()
  logger.info(`Bootstrap complete — env: ${env.nodeEnv}`)
  return { logger, env }
}
