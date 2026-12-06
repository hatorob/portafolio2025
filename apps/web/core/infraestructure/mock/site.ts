import type { SiteContent, SkillGroup } from "../../domain/entities";

// Datos de ejemplo SOLO para el frontend (los textos del mockup, iguales a los que carga la migración de la API).

const day = "2026-12-05T12:00:00.000Z";

const section = (navLabel: string, kicker: string, title: string, subtitle = "", titleHighlight = "") => ({
  visible: true, navLabel, kicker, title, titleHighlight, subtitle,
});

export const siteSeed: SiteContent = {
  id: 1,
  heroKicker: "// Ingeniero de software · Full Stack",
  heroAvailable: true,
  heroAvailabilityLabel: "Disponible para proyectos",
  heroHeadline: "Modernizo sistemas legacy",
  heroHeadlineHighlight: "sin detener la operación.",
  heroIntro: "Empecé en telecomunicaciones y redes; hoy construyo aplicaciones web de punta a punta. Entiendo un sistema desde el cable hasta el código.",
  heroPrimaryCtaLabel: "Ver proyectos",
  heroSecondaryCtaLabel: "Descargar CV",
  terminalCommand: "$ traceroute alejandro",
  stats: [
    { value: "6+", label: "años en tecnología" },
    { value: "3", label: "migraciones de sistemas legacy" },
    { value: "9", label: "roles, de redes a full stack" },
    { value: "PHP · Node · React", label: "stack principal" },
  ],
  sections: {
    experience: section("<Experiencia />", "$ traceroute --carrera", "Experiencia", "Cada salto de mi carrera, como la ruta de un paquete por la red. Toca uno para ver qué hice ahí."),
    projects: section("<Proyectos />", "$ ls ./proyectos", "Proyectos"),
    skills: section("<Habilidades />", "$ cat stack.json", "Habilidades"),
    blog: section("<Blog />", "$ tail -n 2 blog.log", "Blog"),
    contact: section("Hablemos", "Respondo en menos de 24 horas", "¿Tienes un sistema que nadie se atreve a tocar? Hablemos.", "Migraciones, integraciones, APIs y aplicaciones web a medida. Cuéntame qué necesitas y te propongo un camino.", "Hablemos."),
  },
  footerText: "Hecho en mi propio servidor",
  projectCtaTitle: "¿Tienes un proyecto parecido? Hablemos.",
  projectCtaText: "Cuéntame qué necesitas y vemos cómo puedo ayudarte.",
  projectCtaLabel: "Hablemos",
  seoTitle: "Alejandro Toro · Ingeniero de software Full Stack",
  seoDescription: "Modernizo sistemas legacy sin detener la operación. Aplicaciones web de punta a punta, desde el cable hasta el código.",
  ogImageKey: null,
  accent: "#2DD4F0",
  createdAt: day,
  updatedAt: day,
};

const group = (n: number, name: string, items: string[]): SkillGroup => ({
  id: `00000000-0000-4000-8000-${String(900 + n).padStart(12, "0")}`,
  name, order: n, items, createdAt: day, updatedAt: day,
});

export const skillGroupsSeed: SkillGroup[] = [
  group(0, "Backend", ["PHP", "Laravel", "CodeIgniter", "Node.js", "Python", "GraphQL", "API REST"]),
  group(1, "Frontend", ["React", "Next.js", "Vue.js", "TypeScript", "Zustand", "Tailwind CSS"]),
  group(2, "Cloud e infraestructura", ["AWS Lambda", "AWS Amplify", "Docker", "Linux", "Redes"]),
  group(3, "Datos y flujo de trabajo", ["SQL", "NoSQL", "Prisma", "Git", "Scrum"]),
];
