import { describe, expect, it } from "vitest";
import { ApiError } from "../core/domain/errors";
import { shouldRetryQuery } from "./queryRetry";

describe("shouldRetryQuery", () => {
  it("reintenta fallos pasajeros: sin conexión y errores del servidor", () => {
    expect(shouldRetryQuery(0, new ApiError("NETWORK_ERROR", "x", 0))).toBe(true);
    expect(shouldRetryQuery(1, new ApiError("INTERNAL_ERROR", "x", 500))).toBe(true);
    expect(shouldRetryQuery(0, new TypeError("fetch failed"))).toBe(true);
  });

  it("no reintenta errores del cliente (400, 401, 404, 429): se repetirían igual", () => {
    for (const status of [400, 401, 404, 429]) expect(shouldRetryQuery(0, new ApiError("X", "x", status))).toBe(false);
  });

  it("se rinde tras 2 reintentos", () => {
    expect(shouldRetryQuery(2, new ApiError("NETWORK_ERROR", "x", 0))).toBe(false);
  });
});
