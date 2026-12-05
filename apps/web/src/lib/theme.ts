import { ACCENTS, type Accent } from "../../core/domain/entities";

const KEY = "acento";

/** Solo los cuatro acentos permitidos: lo guardado en el navegador o llegado de la red no se aplica sin comprobar. */
export const isAccent = (value: unknown): value is Accent => (ACCENTS as readonly unknown[]).includes(value);

/** Sobrescribe `--color-acento` y recuerda la elección para la próxima visita (así no parpadea el color por defecto). */
export function applyAccent(accent: string): void {
  if (!isAccent(accent)) return;
  document.documentElement.style.setProperty("--color-acento", accent);
  try {
    localStorage.setItem(KEY, accent);
  } catch {
    // Sin almacenamiento (modo privado): el acento se aplica igual, solo que no se recuerda.
  }
}

/** Al arrancar, antes de pintar: aplica el último acento guardado (si es válido). */
export function applyStoredAccent(): void {
  try {
    const stored = localStorage.getItem(KEY);
    if (isAccent(stored)) document.documentElement.style.setProperty("--color-acento", stored);
  } catch {
    // Sin almacenamiento: se queda el color del CSS.
  }
}
