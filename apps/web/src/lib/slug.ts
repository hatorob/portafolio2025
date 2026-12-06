/** "Cómo organizo mi API en Node.js" → "como-organizo-mi-api-en-node-js" (minúsculas, sin acentos, guiones; coincide con slugSchema de la API). */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
    .replace(/-+$/g, '')
}
