import request from "supertest";
import { describe, expect, it } from "vitest";
import { buildApp } from "../../src/app.js";

describe("GET /health", () => {
  it("returns the standard success envelope", async () => {
    const res = await request(buildApp()).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { status: "ok", service: "rajtech-api" } });
  });
});

describe("error envelope", () => {
  it("returns NOT_FOUND for an unknown route", async () => {
    const res = await request(buildApp()).get("/api/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("returns IDEMPOTENCY_KEY_REQUIRED when booking without the header", async () => {
    const res = await request(buildApp()).post("/api/bookings").send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("IDEMPOTENCY_KEY_REQUIRED");
  });
});
