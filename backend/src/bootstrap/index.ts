import { env } from "./env.js";
import { logger } from "./logger.js";
import { connectDatabase } from "./database.js";
import { registerProcessHandlers } from "./shutdown.js";

export const bootstrap = async () => {
  registerProcessHandlers();
  await connectDatabase();
  logger.info(`Bootstrap complete — env: ${env.nodeEnv}`);
  return { logger, env };
};
