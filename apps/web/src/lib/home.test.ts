import { describe, expect, it } from "vitest";
import type { Experience } from "../../core/domain/entities";
import { hopsOf, isLongStat, periodLabel, postDate, readingMinutes, splitHighlight, terminalLines } from "./home";

const exp = (company: string, dateInit: string, extra: Partial<Experience> = {}): Experience =>
  ({ id: company, company, role: "Ingeniero", area: null, responsibilities: [], skills: [], dateInit, dateEnd: null, current: false, showInTerminal: false, createdAt: "", updatedAt: "", ...extra });

describe("periodLabel", () => {
  it("trabajo actual, mismo año y años distintos", () => {
    expect(periodLabel({ dateInit: "2026-05-01", dateEnd: null, current: true })).toBe("May 2026 — hoy");
    expect(periodLabel({ dateInit: "2025-10-01", dateEnd: "2025-12-31", current: false })).toBe("Oct — Dic 2025");
    expect(periodLabel({ dateInit: "2023-03-01", dateEnd: "2024-01-31", current: false })).toBe("Mar 2023 — Ene 2024");
  });
  it("sin fecha de fin y sin ser actual muestra solo el inicio; el día 1 no se mueve por la zona horaria", () => {
    expect(periodLabel({ dateInit: "2020-01-01", dateEnd: null, current: false })).toBe("Ene 2020");
  });
});

describe("hopsOf", () => {
  const list = [exp("C", "2024-01-01", { current: true }), exp("A", "2020-01-01"), exp("B", "2022-01-01")];

  it("numera de la más antigua (01) a la actual y devuelve la más reciente arriba", () => {
    expect(hopsOf(list).map((h) => [h.experience.company, h.number])).toEqual([["C", "03"], ["B", "02"], ["A", "01"]]);
  });
  it("no depende del orden en que llegan", () => {
    expect(hopsOf([...list].reverse()).map((h) => h.number)).toEqual(["03", "02", "01"]);
  });
  it("sin experiencias devuelve una lista vacía", () => {
    expect(hopsOf([])).toEqual([]);
  });
});

describe("terminalLines", () => {
  it("toma la primera, una intermedia y la actual, con el area o, si falta, el cargo", () => {
    const hops = hopsOf([exp("A", "2018-01-01", { area: "telecomunicaciones" }), exp("B", "2021-01-01", { area: "redes → software" }), exp("C", "2024-01-01", { area: "full stack", current: true })]);
    expect(terminalLines(hops)).toEqual([
      { number: "01", text: "telecomunicaciones", last: false },
      { number: "02", text: "redes → software", last: false },
      { number: "03", text: "full stack", last: true },
    ]);
    expect(terminalLines(hopsOf([exp("A", "2018-01-01")]))).toEqual([{ number: "01", text: "Ingeniero", last: true }]);
  });
  it("con experiencias marcadas salen solo esas, con su texto propio o el area, y la ✓ en la última", () => {
    const hops = hopsOf([
      exp("A", "2018-01-01", { area: "telecomunicaciones", showInTerminal: true }),
      exp("B", "2021-01-01", { area: "redes", showInTerminal: false }),
      exp("C", "2024-01-01", { area: "full stack", current: true, showInTerminal: true, terminalLabel: "Desarrollo backend" }),
      exp("D", "2022-01-01", { area: "docencia" }),
    ]);
    expect(terminalLines(hops)).toEqual([
      { number: "01", text: "telecomunicaciones", last: false },
      { number: "04", text: "Desarrollo backend", last: true },
    ]);
  });
  it("sin experiencias no hay líneas", () => {
    expect(terminalLines([])).toEqual([]);
  });
});

describe("readingMinutes y postDate", () => {
  it("mínimo 1 minuto y 200 palabras por minuto", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes("palabra ".repeat(201))).toBe(2);
  });
  it("fecha en UTC", () => {
    expect(postDate("2026-12-05T23:30:00.000Z")).toBe("05 dic 2026");
  });
});

describe("splitHighlight", () => {
  it("separa el resaltado y tolera que no esté", () => {
    expect(splitHighlight("¿Tienes un sistema? Hablemos.", "Hablemos.")).toEqual(["¿Tienes un sistema? ", "Hablemos.", ""]);
    expect(splitHighlight("Hola", "")).toEqual(["Hola", "", ""]);
    expect(splitHighlight("Hola", "adiós")).toEqual(["Hola", "", ""]);
  });
});

describe("isLongStat", () => {
  it("cifras cortas grandes; textos largos pequeños", () => {
    expect(isLongStat("+8")).toBe(false);
    expect(isLongStat("120 mil")).toBe(false);
    expect(isLongStat("PHP · Node · React")).toBe(true);
  });
});
