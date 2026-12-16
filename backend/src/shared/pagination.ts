export interface Pagination {
  page: number;
  limit: number;
  skip: number;
}

const toPositiveInt = (value: unknown, fallback: number): number => {
  if (typeof value !== "string" || value.trim() === "") return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

export const parsePagination = (
  query: Record<string, unknown>,
  options: { defaultLimit?: number; maxLimit?: number } = {},
): Pagination => {
  const defaultLimit = options.defaultLimit ?? 20;
  const maxLimit = options.maxLimit ?? 100;
  const page = Math.max(1, toPositiveInt(query.page, 1));
  const limit = Math.min(maxLimit, Math.max(1, toPositiveInt(query.limit, defaultLimit)));
  return { page, limit, skip: (page - 1) * limit };
};
