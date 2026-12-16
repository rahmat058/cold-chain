import { describe, expect, it } from "vitest";
import { canonicalizeRequest, hashRequest } from "../../src/shared/idempotency.js";

describe("idempotency request hashing", () => {
  it("is independent of object key order", () => {
    const a = { shipment: { reference: "SHIP-1", palletCount: 2 } };
    const b = { shipment: { palletCount: 2, reference: "SHIP-1" } };
    expect(canonicalizeRequest(a)).toBe(canonicalizeRequest(b));
    expect(hashRequest(a)).toBe(hashRequest(b));
  });

  it("produces a different hash for a different payload", () => {
    expect(hashRequest({ palletCount: 2 })).not.toBe(hashRequest({ palletCount: 3 }));
  });

  it("ignores undefined values", () => {
    expect(canonicalizeRequest({ a: 1, b: undefined })).toBe('{"a":1}');
  });
});
