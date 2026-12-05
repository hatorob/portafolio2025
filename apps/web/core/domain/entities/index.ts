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

export interface AuthUser {
  id: string;
  email: string;
  role: "ADMIN";
}

// Lo que se envía al crear o editar: sin campos que pone el servidor.
export type CreateInput<T> = Omit<T, "id" | "createdAt" | "updatedAt">;
export type UpdateInput<T> = Partial<CreateInput<T>>;
