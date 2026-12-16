import { createHash } from "node:crypto";

const normalizeValue = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(normalizeValue);
  if (value !== null && typeof value === "object") {
    const source = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(source).sort()) {
      const entry = source[key];
      if (entry === undefined) continue;
      sorted[key] = normalizeValue(entry);
    }
    return sorted;
  }
  return value;
};

export const canonicalizeRequest = (payload: unknown): string =>
  JSON.stringify(normalizeValue(payload));

export const hashRequest = (payload: unknown): string =>
  createHash("sha256").update(canonicalizeRequest(payload)).digest("hex");
