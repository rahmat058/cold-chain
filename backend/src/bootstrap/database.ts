import { PrismaClient } from "@prisma/client";
import { env } from "./env.js";
import { logger } from "./logger.js";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: env.nodeEnv === "development" ? ["warn", "error"] : ["error"],
  });

if (env.nodeEnv !== "production") globalForPrisma.prisma = prisma;

export const connectDatabase = async (): Promise<void> => {
  await prisma.$connect();
  logger.info("PostgreSQL connected");
};

export const disconnectDatabase = async (): Promise<void> => {
  await prisma.$disconnect();
  logger.info("Prisma disconnected");
};

export const checkDatabase = async (): Promise<void> => {
  await prisma.$queryRaw`SELECT 1`;
};
