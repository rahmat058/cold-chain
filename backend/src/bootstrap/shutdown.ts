import type { Server } from "node:http";
import { logger } from "./logger.js";
import { disconnectDatabase } from "./database.js";

export const registerProcessHandlers = (): void => {
  process.on("uncaughtException", (err: Error) => {
    logger.error(`Uncaught exception: ${err.stack ?? err.message}`);
    process.exit(1);
  });

  process.on("unhandledRejection", (reason: unknown) => {
    logger.error(`Unhandled rejection: ${String(reason)}`);
    process.exit(1);
  });
};

export const registerGracefulShutdown = (server: Server): void => {
  const shutdown = (signal: string): void => {
    logger.info(`${signal} received, shutting down gracefully`);
    server.close(() => {
      void disconnectDatabase()
        .catch((err: unknown) => {
          logger.error(`Database disconnect failed: ${err instanceof Error ? err.message : String(err)}`);
        })
        .finally(() => process.exit(0));
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};
