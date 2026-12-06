/** ISO en UTC ("2026-12-05T23:30:00Z") → valor de un `datetime-local` en la hora del navegador ("2026-12-05T18:30"). Cortar el texto movería la fecha en cada edición. */
export function toLocalInput(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
