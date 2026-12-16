import type { Request } from "express";

export const requestQuery = (req: Request): Record<string, unknown> =>
  (req.query ?? {}) as Record<string, unknown>;

export const requestParams = (req: Request): Record<string, string> =>
  (req.params ?? {}) as Record<string, string>;

export const idempotencyKey = (req: Request): string | undefined => {
  const value = req.header("Idempotency-Key");
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
};
