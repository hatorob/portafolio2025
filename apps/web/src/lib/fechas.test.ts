import { describe, expect, it } from "vitest";
import { toLocalInput } from "./fechas";

describe("toLocalInput", () => {
  it("vuelve a dar la misma fecha al reconvertirla (sin deriva por zona horaria)", () => {
    const iso = "2026-12-05T23:30:00.000Z";
    expect(new Date(toLocalInput(iso)).toISOString()).toBe(iso);
  });
  it("vacío o inválido → cadena vacía", () => {
    expect(toLocalInput(null)).toBe("");
    expect(toLocalInput("basura")).toBe("");
  });
});
