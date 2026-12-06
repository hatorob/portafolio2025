// Entidades del dominio. Las fechas viajan como texto ISO (UTC), igual que en la API.

export type ProjectType = "PROFESSIONAL" | "ACADEMIC";

export interface MediaSocial {
  github?: string;
  linkedin?: string;
  portfolio?: string;
  facebook?: string;
  instagram?: string;
}

interface Timestamps {
  id: string;
  createdAt: string;
  updatedAt: string;
}

/** Imagen de la galería de un proyecto. */
export interface ProjectGalleryItem {
  imageKey: string;
  alt: string;
  caption?: string | null;
}

export interface Project extends Timestamps {
  title: string;
  slug: string;
  shortDescription: string;
  imageKey?: string | null;
  demoUrl?: string | null;
  repoUrl?: string | null;
  skills: string[];
  featured: boolean;
  published: boolean;
  publishedAt?: string | null;
  type?: ProjectType | null;
  priority: number;
  impact?: string | null;
  adminEmail?: string | null;
  // Caso de estudio (todo opcional: un proyecto sencillo no lo rellena).
  client?: string | null;
  role?: string | null;
  /** AAAA-MM-DD */
  periodStart?: string | null;
  /** AAAA-MM-DD; vacío con `periodStart` = en curso. */
  periodEnd?: string | null;
  challenge?: string | null;
  contributions?: string[];
  results?: string[];
  gallery?: ProjectGalleryItem[];
}

export interface Blog extends Timestamps {
  title: string;
  slug: string;
  shortDescription: string;
  content: string;
  coverImageKey?: string | null;
  skills: string[];
  published: boolean;
  publishedAt?: string | null;
}

export interface Experience extends Timestamps {
  company: string;
  companyDescription?: string | null;
  role: string;
  area?: string | null;
  responsibilities: string[];
  skills: string[];
  dateInit: string; // YYYY-MM-DD
  dateEnd?: string | null; // YYYY-MM-DD
  current: boolean;
  /** Sale como línea en la tarjeta de terminal de la portada. */
  showInTerminal: boolean;
  /** Texto de esa línea; vacío = el área o, si falta, el cargo. */
  terminalLabel?: string | null;
}

export interface Profile extends Timestamps {
  fullName: string;
  photo?: string | null;
  role: string;
  bio?: string | null;
  avatarKey?: string | null;
  email?: string | null;
  mediaSocial?: MediaSocial | null;
  location?: string | null;
  skills: string[];
  cv?: string | null;
}

export const ACCENTS = ["#2DD4F0", "#3DDC97", "#8B7CF6", "#F5B748"] as const;
export type Accent = (typeof ACCENTS)[number];

export const SITE_SECTION_KEYS = ["experience", "projects", "skills", "blog", "contact"] as const;
export type SiteSectionKey = (typeof SITE_SECTION_KEYS)[number];

export interface SiteStat {
  value: string;
  label: string;
}

export interface SiteSection {
  visible: boolean;
  navLabel: string;
  kicker: string;
  title: string;
  /** Parte del título que se resalta con el acento (vacío = ninguna). */
  titleHighlight: string;
  subtitle: string;
}

/** Textos y ajustes del sitio público. Registro único: se lee y se edita, no se crea ni se borra. */
export interface SiteContent {
  id: number;
  heroKicker: string;
  heroAvailable: boolean;
  heroAvailabilityLabel: string;
  heroHeadline: string;
  heroHeadlineHighlight: string;
  heroIntro: string;
  heroPrimaryCtaLabel: string;
  heroSecondaryCtaLabel: string;
  terminalCommand: string;
  stats: SiteStat[];
  sections: Record<SiteSectionKey, SiteSection>;
  footerText: string;
  /** Franja de contacto al pie del detalle de proyecto. */
  projectCtaTitle: string;
  projectCtaText: string;
  projectCtaLabel: string;
  seoTitle: string;
  seoDescription: string;
  ogImageKey?: string | null;
  accent: Accent;
  createdAt: string;
  updatedAt: string;
}

export type UpdateSiteContentInput = Partial<Omit<SiteContent, "id" | "createdAt" | "updatedAt">>;

export interface SkillGroup extends Timestamps {
  name: string;
  order: number;
  items: string[];
}

export interface AuthUser {
  id: string;
  email: string;
  role: "ADMIN";
}

// Lo que se envía al crear o editar: sin campos que pone el servidor.
export type CreateInput<T> = Omit<T, "id" | "createdAt" | "updatedAt">;
export type UpdateInput<T> = Partial<CreateInput<T>>;
