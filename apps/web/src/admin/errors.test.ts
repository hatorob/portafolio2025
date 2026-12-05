import { describe, expect, it } from "vitest";
import { ApiError } from "../../core/domain/errors";
import { describeError } from "./errors";

describe("describeError", () => {
  it("un error de validación lista cada campo que falló", () => {
    const error = new ApiError("VALIDATION_ERROR", "Datos inválidos", 400, [
      { path: "slug", message: "solo minúsculas, números y guiones" },
      { path: "", message: "algo general" },
    ]);
    expect(describeError(error)).toEqual({ message: "Datos inválidos", details: ["slug: solo minúsculas, números y guiones", "algo general"] });
  });

  it("los códigos que piden una acción tienen su propio texto", () => {
    expect(describeError(new ApiError("UNAUTHORIZED", "Sesión no válida", 401)).message).toContain("Inicia sesión");
    expect(describeError(new ApiError("CONFLICT", "El registro ya existe", 409)).message).toContain("slug");
    expect(describeError(new ApiError("NETWORK_ERROR", "x", 0)).message).toContain("conexión");
    expect(describeError(new ApiError("RATE_LIMITED", "x", 429)).message).toContain("Espera");
  });

  it("el resto usa el mensaje de la API (los de archivos ya vienen en español)", () => {
    expect(describeError(new ApiError("FILE_TOO_LARGE", "La imagen supera 5 MB", 413)).message).toBe("La imagen supera 5 MB");
  });

  it("un error que no es de la API no filtra su mensaje interno", () => {
    expect(describeError(new TypeError("Cannot read properties of undefined")).message).not.toContain("undefined");
    expect(describeError("x").details).toEqual([]);
  });
});
