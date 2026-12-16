import { describe, expect, it } from "vitest";
import { parsePagination } from "../../src/shared/pagination.js";

describe("parsePagination", () => {
  it("uses defaults when query values are missing", () => {
    expect(parsePagination({})).toEqual({ page: 1, limit: 20, skip: 0 });
  });

  it("clamps limit to the configured maximum and rejects invalid values", () => {
    expect(parsePagination({ page: "-3", limit: "999" }, { maxLimit: 100 })).toEqual({
      page: 1,
      limit: 100,
      skip: 0,
    });
  });

  it("derives skip from page and limit", () => {
    expect(parsePagination({ page: "3", limit: "10" })).toEqual({ page: 3, limit: 10, skip: 20 });
  });
});
