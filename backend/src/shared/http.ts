import type { Response } from "express";

export const sendSuccess = <T>(
  res: Response,
  data: T,
  meta?: Record<string, unknown>,
  status = 200,
): void => {
  if (meta === undefined) {
    res.status(status).json({ data });
    return;
  }
  res.status(status).json({ data, meta });
};
