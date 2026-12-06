import type { Blog, Experience, Profile, Project, SkillGroup } from "../../domain/entities";

type Row = Record<string, unknown>;

/**
 * Cómo se habla con la API de cada entidad. Los campos son los de apps/api/schema.graphql (el test contract.test.ts
 * comprueba que coinciden con él, y la API comprueba que el esquema coincide con sus esquemas Zod).
 */
export interface EntityConfig<T> {
  /** Nombre del tipo GraphQL: "Project" → query `projects`/`project`, mutaciones `createProject`… */
  entity: string;
  /** Nombre de la lista en plural: "projects". */
  plural: string;
  /** Tipo del argumento `options` de la lista; sin él, la lista no recibe argumentos (perfil). */
  listOptionsType?: string;
  /** Campos que acepta el input de crear y editar. Todo lo demás (id, fechas del servidor…) se descarta antes de enviar. */
  inputFields: readonly string[];
  /** Campos de texto donde "" significa "vacío": se envían como null (la API valida los textos, p. ej. una URL vacía no es válida). */
  nullable: readonly string[];
  /** Campos que son objetos, con los subcampos que tienen. */
  objectFields?: Record<string, readonly string[]>;
  /** Ajusta lo que devuelve la API al tipo del dominio. */
  fromApi?: (row: Row) => T;
}

export const projectConfig: EntityConfig<Project> = {
  entity: "Project",
  plural: "projects",
  listOptionsType: "ProjectListOptions",
  inputFields: ["title", "slug", "shortDescription", "imageKey", "demoUrl", "repoUrl", "skills", "featured", "published", "publishedAt", "type", "priority", "impact", "adminEmail",
    "client", "role", "periodStart", "periodEnd", "challenge", "contributions", "results", "gallery"],
  nullable: ["imageKey", "demoUrl", "repoUrl", "publishedAt", "type", "impact", "adminEmail", "client", "role", "periodStart", "periodEnd", "challenge"],
  objectFields: { gallery: ["imageKey", "alt", "caption"] },
};

export const blogConfig: EntityConfig<Blog> = {
  entity: "Blog",
  plural: "blogs",
  listOptionsType: "BlogListOptions",
  inputFields: ["title", "slug", "shortDescription", "content", "coverImageKey", "skills", "published", "publishedAt"],
  nullable: ["coverImageKey", "publishedAt"],
};

export const experienceConfig: EntityConfig<Experience> = {
  entity: "Experience",
  plural: "experiences",
  listOptionsType: "ExperienceListOptions",
  inputFields: ["company", "companyDescription", "role", "area", "responsibilities", "skills", "dateInit", "dateEnd", "current", "showInTerminal", "terminalLabel"],
  nullable: ["companyDescription", "area", "dateEnd", "terminalLabel"],
};

const MEDIA_SOCIAL = ["github", "linkedin", "portfolio", "facebook", "instagram"] as const;

export const profileConfig: EntityConfig<Profile> = {
  entity: "Profile",
  plural: "profiles",
  inputFields: ["fullName", "role", "bio", "photo", "avatarKey", "email", "mediaSocial", "location", "skills", "cv"],
  nullable: ["bio", "photo", "avatarKey", "email", "location", "cv"],
  objectFields: { mediaSocial: MEDIA_SOCIAL },
  // La API devuelve las redes sin valor como null; el dominio las modela como ausentes.
  fromApi: (row) => {
    const social = row.mediaSocial as Record<string, string | null> | null;
    return { ...row, mediaSocial: social && Object.fromEntries(Object.entries(social).filter(([, v]) => v != null)) } as unknown as Profile;
  },
};

/** Sin consulta por id ni argumentos en la lista: la API solo ofrece `skillGroups` y las tres mutaciones. */
export const skillGroupConfig: EntityConfig<SkillGroup> = {
  entity: "SkillGroup",
  plural: "skillGroups",
  inputFields: ["name", "order", "items"],
  nullable: [],
};
