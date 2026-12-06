/**
 * Nombres canónicos de tecnologías. Solo cambia cómo se MUESTRAN y qué se sugiere en el panel:
 * lo guardado en la base no se toca. La clave se compara sin mayúsculas, espacios, puntos ni guiones.
 */
const NAMES = [
  "React", "Next.js", "Vue.js", "Angular", "Svelte", "TypeScript", "JavaScript", "Node.js", "NestJS", "Express",
  "Tailwind CSS", "Sass", "CSS", "HTML", "GraphQL", "REST", "PostgreSQL", "MySQL", "MongoDB", "SQL", "NoSQL",
  "Prisma", "Docker", "Git", "GitHub Actions", "AWS", "AWS Lambda", "AWS Amplify", "Python", "PHP", "Laravel",
  "CodeIgniter", "Java", "Spring Boot", "C#", ".NET", "Redis", "Zustand", "Redux", "TanStack Query", "Vite",
  "Linux", "Scrum", "Figma", "Firebase", "Supabase", "Flutter", "React Native", "Bootstrap",
] as const;

const key = (s: string) => s.toLowerCase().replace(/[\s.\-_]/g, "");

const BY_KEY = new Map<string, string>(NAMES.map((n) => [key(n), n]));
// Variantes habituales que no se reducen a la misma clave.
const ALIASES: Record<string, string> = {
  node: "Node.js", nodejs: "Node.js", reactjs: "React", nextjs: "Next.js", vuejs: "Vue.js", vue: "Vue.js",
  tailwind: "Tailwind CSS", tailwindcss: "Tailwind CSS", ts: "TypeScript", js: "JavaScript", postgres: "PostgreSQL",
  mongo: "MongoDB", gha: "GitHub Actions", tanstack: "TanStack Query", reactquery: "TanStack Query", restapi: "REST", api: "REST",
};

/** "react.js" → "React"; un nombre desconocido se devuelve tal cual (recortado). */
export function canonicalSkill(name: string): string {
  const trimmed = name.trim();
  const k = key(trimmed);
  return ALIASES[k] ?? BY_KEY.get(k) ?? trimmed;
}

/** Normaliza una lista y quita repetidos (sin distinguir mayúsculas), conservando el orden. */
export function canonicalSkills(list: readonly string[]): string[] {
  const seen = new Set<string>();
  return list.map(canonicalSkill).filter((s) => s && !seen.has(s.toLowerCase()) && !!seen.add(s.toLowerCase()));
}

/** Sugerencias del panel: los nombres canónicos y los ya usados, sin repetir. */
export const skillSuggestions = (used: readonly string[] = []): string[] => canonicalSkills([...NAMES, ...used]).sort((a, b) => a.localeCompare(b));
