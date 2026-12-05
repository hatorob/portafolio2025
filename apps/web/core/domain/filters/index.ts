// Filtros y opciones de lectura propios del dominio (nada de sintaxis de AppSync).
// Todos los campos del filtro se combinan con AND. Un campo ausente no filtra.

export type SortDirection = "asc" | "desc";

export interface ListOptions<F, S extends string> {
  filter?: F;
  /** Máximo de filas. Lo aplica la base de datos. */
  limit?: number;
  /** Filas a saltar, para paginar. */
  offset?: number;
  /** Los valores nulos van al final, sea cual sea la dirección. */
  orderBy?: { field: S; direction: SortDirection };
}

export interface ProjectFilter {
  type?: "PROFESSIONAL" | "ACADEMIC";
  /** Proyectos que tengan al menos una de estas tecnologías. */
  skills?: string[];
  slug?: string;
  featured?: boolean;
  published?: boolean;
  /** Texto contenido en el título, sin distinguir mayúsculas. */
  search?: string;
}

export interface BlogFilter {
  slug?: string;
  skills?: string[];
  published?: boolean;
  search?: string;
}

export interface ExperienceFilter {
  current?: boolean;
}

export type ProjectSortField = "createdAt" | "publishedAt" | "priority" | "title";
export type BlogSortField = "createdAt" | "publishedAt" | "title";
export type ExperienceSortField = "createdAt" | "dateInit" | "dateEnd";

export type ProjectListOptions = ListOptions<ProjectFilter, ProjectSortField>;
export type BlogListOptions = ListOptions<BlogFilter, BlogSortField>;
export type ExperienceListOptions = ListOptions<ExperienceFilter, ExperienceSortField>;
