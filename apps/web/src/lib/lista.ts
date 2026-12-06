/** Cambia de sitio el elemento `i` (−1 sube, +1 baja); en los extremos no hace nada. */
export const moveItem = <T,>(list: readonly T[], i: number, delta: -1 | 1): T[] => {
  const to = i + delta
  if (to < 0 || to >= list.length) return [...list]
  const next = [...list]
  const [item] = next.splice(i, 1)
  next.splice(to, 0, item as T)
  return next
}
