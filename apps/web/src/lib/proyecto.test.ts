import { describe, expect, it } from "vitest";
import type { Project } from "../../core/domain/entities";
import { hasCaseStudy, hostOf, neighbours, projectOrder, projectPeriod, projectYear, splitFigure } from "./proyecto";

const p = (id: string, priority: number, featured = false): Project =>
  ({ id, title: id, slug: id, shortDescription: "", skills: [], featured, published: true, priority, createdAt: "", updatedAt: "" });

describe("projectOrder y neighbours", () => {
  const list = projectOrder([p("c", 3), p("a", 1), p("d", 9, true), p("b", 2)]);
  it("destacados primero y luego prioridad ascendente", () => {
    expect(list.map((x) => x.id)).toEqual(["d", "a", "b", "c"]);
  });
  it("anterior y siguiente; null en los extremos o si no está", () => {
    expect(neighbours(list, "a")).toMatchObject({ prev: { id: "d" }, next: { id: "b" } });
    expect(neighbours(list, "d").prev).toBeNull();
    expect(neighbours(list, "c").next).toBeNull();
    expect(neighbours(list, "zzz")).toEqual({ prev: null, next: null });
  });
});

describe("projectPeriod y projectYear", () => {
  it("con fin, sin fin (en curso) y sin inicio", () => {
    expect(projectPeriod({ periodStart: "2026-01-05", periodEnd: "2026-09-30" })).toBe("Ene — Sep 2026");
    expect(projectPeriod({ periodStart: "2026-01-05", periodEnd: null })).toContain("hoy");
    expect(projectPeriod({ periodStart: null, periodEnd: null })).toBeNull();
  });
  it("el año sale del inicio o, si falta, de la publicación", () => {
    expect(projectYear({ periodStart: "2025-03-01", publishedAt: "2026-01-01T00:00:00Z" })).toBe("2025");
    expect(projectYear({ periodStart: null, publishedAt: "2026-01-01T00:00:00Z" })).toBe("2026");
    expect(projectYear({ periodStart: null, publishedAt: null })).toBeNull();
  });
});

describe("hostOf", () => {
  it("dominio sin www; inválida o vacía → null", () => {
    expect(hostOf("https://www.sapiens.com/ranking")).toBe("sapiens.com");
    expect(hostOf("nada")).toBeNull();
    expect(hostOf(null)).toBeNull();
  });
});

describe("splitFigure", () => {
  it("separa una cifra inicial y deja el resto", () => {
    expect(splitFigure("40 % menos de tiempo")).toEqual(["40 %", " menos de tiempo"]);
    expect(splitFigure("-30% en costos")).toEqual(["-30%", " en costos"]);
    expect(splitFigure("3x más rápido")).toEqual(["3x", " más rápido"]);
    expect(splitFigure("12 sedes conectadas")).toEqual(["12", " sedes conectadas"]);
  });
  it("sin cifra al inicio no resalta nada", () => {
    expect(splitFigure("Menos errores")).toEqual(["", "Menos errores"]);
    expect(splitFigure("2026 fue el año")[0]).toBe("2026");
  });
});

describe("hasCaseStudy", () => {
  it("basta con una de las tres partes", () => {
    expect(hasCaseStudy({ challenge: null, contributions: [], results: [] })).toBe(false);
    expect(hasCaseStudy({ challenge: "  ", contributions: [], results: [] })).toBe(false);
    expect(hasCaseStudy({ challenge: null, contributions: ["x"], results: [] })).toBe(true);
  });
});
