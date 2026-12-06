import type { Experience, SiteSectionKey } from "../../core/domain/entities";

// Lógica de presentación de la Home. Se mantiene fuera de los componentes para probarla sin navegador.

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

/** "2026-05-01" → { year: 2026, month: 4 }. Se lee el texto, no un Date: una fecha sin hora no debe moverse por la zona horaria. */
const ymd = (date: string) => {
  const [year, month] = date.split("-").map(Number);
  return { year: year!, month: month! - 1 };
};

/** "May 2026 — hoy", "Oct — Dic 2025" (mismo año) o "Mar 2023 — Ene 2024". */
export function periodLabel(e: Pick<Experience, "dateInit" | "dateEnd" | "current">): string {
  const start = ymd(e.dateInit);
  const from = `${MONTHS[start.month]} ${start.year}`;
  if (e.current) return `${from} — hoy`;
  if (!e.dateEnd) return from;
  const end = ymd(e.dateEnd);
  return start.year === end.year
    ? `${MONTHS[start.month]} — ${MONTHS[end.month]} ${end.year}`
    : `${from} — ${MONTHS[end.month]} ${end.year}`;
}

export interface Hop {
  experience: Experience;
  /** Numeración cronológica: la primera experiencia es la 01 y la actual, la última. */
  number: string;
  period: string;
}

/** Los saltos de la ruta: numerados del más antiguo al más reciente y devueltos con el más reciente arriba. */
export function hopsOf(experiences: readonly Experience[]): Hop[] {
  const ascending = [...experiences].sort((a, b) => a.dateInit.localeCompare(b.dateInit));
  return ascending
    .map((experience, i) => ({ experience, number: String(i + 1).padStart(2, "0"), period: periodLabel(experience) }))
    .reverse();
}

export interface TerminalLine {
  number: string;
  text: string;
  /** La última línea (el trabajo actual) lleva la marca ✓. */
  last: boolean;
}

/**
 * Líneas de la tarjeta de terminal. Si el administrador marcó experiencias con «Mostrar en el terminal», salen esas
 * (de la más antigua a la más reciente) con su texto o, si falta, el área o el cargo. Si no marcó ninguna, la primera,
 * una intermedia y la más reciente. La última línea lleva la marca ✓.
 */
export function terminalLines(hops: readonly Hop[]): TerminalLine[] {
  const ascending = [...hops].reverse();
  if (ascending.length === 0) return [];
  const chosen = ascending.filter((h) => h.experience.showInTerminal);
  const shown = chosen.length > 0
    ? chosen
    : [...new Set([0, Math.floor((ascending.length - 1) / 2), ascending.length - 1])].map((i) => ascending[i]!);
  return shown.map((hop, i) => ({
    number: hop.number,
    text: hop.experience.terminalLabel || hop.experience.area || hop.experience.role,
    last: i === shown.length - 1,
  }));
}

/** Minutos de lectura (200 palabras por minuto, mínimo 1). */
export const readingMinutes = (content: string) => Math.max(1, Math.ceil(content.trim().split(/\s+/).filter(Boolean).length / 200));

const SHORT_MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "2026-12-05T…" → "05 dic 2026" (en UTC, como las guarda la API). */
export function postDate(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getUTCDate()).padStart(2, "0")} ${SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/** Parte `text` en [antes, resaltado, después]. Sin resaltado, o si no aparece en el texto, todo queda como "antes". */
export function splitHighlight(text: string, highlight: string): [string, string, string] {
  const at = highlight ? text.indexOf(highlight) : -1;
  return at < 0 ? [text, "", ""] : [text.slice(0, at), highlight, text.slice(at + highlight.length)];
}

/** Sección del sitio → ancla de la Home. */
export const SECTION_ANCHORS: Record<SiteSectionKey, string> = {
  experience: "experiencia",
  projects: "proyectos",
  skills: "habilidades",
  blog: "blog",
  contact: "contacto",
};

/** Un valor largo («PHP · Node · React») no cabe al tamaño de una cifra: se pinta más pequeño para no desalinear la fila. */
export const isLongStat = (value: string): boolean => value.trim().length > 8;
