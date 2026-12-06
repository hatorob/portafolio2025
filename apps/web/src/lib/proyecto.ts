import type { Project } from "../../core/domain/entities";
import { periodLabel } from "./home";

/** Orden del listado: destacados primero y, dentro de cada grupo, por prioridad (menor número, primero). */
export const projectOrder = (projects: readonly Project[]): Project[] =>
  [...projects].sort((a, b) => Number(b.featured) - Number(a.featured) || a.priority - b.priority);

/** Anterior y siguiente dentro de la misma lista ordenada (null en los extremos o si el proyecto no está). */
export function neighbours(ordered: readonly Project[], id: string): { prev: Project | null; next: Project | null } {
  const i = ordered.findIndex((p) => p.id === id);
  if (i < 0) return { prev: null, next: null };
  return { prev: ordered[i - 1] ?? null, next: ordered[i + 1] ?? null };
}

/** «Ene 2026 — Sept 2026»; sin fin, el proyecto sigue en curso («— hoy»). Sin inicio no hay periodo. */
export function projectPeriod(p: Pick<Project, "periodStart" | "periodEnd">): string | null {
  if (!p.periodStart) return null;
  return periodLabel({ dateInit: p.periodStart, dateEnd: p.periodEnd ?? null, current: !p.periodEnd });
}

/** Año para el kicker: el del inicio del periodo o, si falta, el de publicación. */
export function projectYear(p: Pick<Project, "periodStart" | "publishedAt">): string | null {
  const source = p.periodStart ?? p.publishedAt;
  return source ? source.slice(0, 4) : null;
}

/** Dominio de una URL para el marco de navegador («https://www.x.com/a» → «x.com»); null si no es válida. */
export function hostOf(url?: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** Si el texto empieza con una cifra («40 % menos tiempo»), la separa para resaltarla: [cifra, resto]. */
export function splitFigure(text: string): [string, string] {
  const m = /^([+\-−~]?\d[\d.,]*(?:\s?(?:%|x|×|k|K|M|ms|s|h|min|mil|millones))?)(?=\s|$)(.*)$/s.exec(text.trim());
  return m ? [m[1]!, m[2]!] : ["", text];
}

/** ¿Tiene algo del caso de estudio? Si no, la página muestra la descripción corta. */
export const hasCaseStudy = (p: Pick<Project, "challenge" | "contributions" | "results">): boolean =>
  !!p.challenge?.trim() || (p.contributions?.length ?? 0) > 0 || (p.results?.length ?? 0) > 0;
