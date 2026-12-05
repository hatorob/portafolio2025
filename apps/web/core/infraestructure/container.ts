import type { AuthRepository } from "../domain/repositories/AuthRepository";
import type { BlogRepository } from "../domain/repositories/BlogRepository";
import type { ExperienceRepository } from "../domain/repositories/ExperienceRepository";
import type { ProfileRepository } from "../domain/repositories/ProfileRepository";
import type { ProjectRepository } from "../domain/repositories/ProjectRepository";
import type { SiteRepository } from "../domain/repositories/SiteRepository";
import type { SkillGroupRepository } from "../domain/repositories/SkillGroupRepository";
import type { StorageService } from "../domain/services/StorageService";
import { createGraphqlClient } from "./graphql/client";
import { SessionManager } from "./graphql/session";
import { AuthHttpRepository } from "./repositories/AuthHttpRepository";
import { AuthMockRepository } from "./repositories/AuthMockRepository";
import { BlogGraphqlRepository } from "./repositories/BlogGraphqlRepository";
import { ExperienceGraphqlRepository } from "./repositories/ExperienceGraphqlRepository";
import { HttpStorageService } from "./repositories/HttpStorageService";
import { ProfileGraphqlRepository } from "./repositories/ProfileGraphqlRepository";
import { ProjectGraphqlRepository } from "./repositories/ProjectGraphqlRepository";
import { SiteGraphqlRepository } from "./repositories/SiteGraphqlRepository";
import { SkillGroupGraphqlRepository } from "./repositories/SkillGroupGraphqlRepository";
import { SiteMockRepository } from "./repositories/SiteMockRepository";
import { SkillGroupMockRepository } from "./repositories/SkillGroupMockRepository";
import { BlogMockRepository } from "./repositories/BlogMockRepository";
import { ExperienceMockRepository } from "./repositories/ExperienceMockRepository";
import { ProfileMockRepository } from "./repositories/ProfileMockRepository";
import { ProjectMockRepository } from "./repositories/ProjectMockRepository";
import { MockStorageService } from "./mock/MockStorageService";

export interface Container {
  projects: ProjectRepository;
  blogs: BlogRepository;
  experiences: ExperienceRepository;
  profiles: ProfileRepository;
  site: SiteRepository;
  skillGroups: SkillGroupRepository;
  auth: AuthRepository;
  storage: StorageService;
}

// Un build de producción usa la API real salvo que se diga otra cosa; en desarrollo, datos de ejemplo.
const source = import.meta.env.VITE_DATA_SOURCE ?? (import.meta.env.PROD ? "graphql" : "mock");

function build(): Container {
  if (source === "mock") {
    return {
      projects: new ProjectMockRepository(),
      blogs: new BlogMockRepository(),
      experiences: new ExperienceMockRepository(),
      profiles: new ProfileMockRepository(),
      site: new SiteMockRepository(),
      skillGroups: new SkillGroupMockRepository(),
      auth: new AuthMockRepository(),
      storage: new MockStorageService(),
    };
  }
  // La API y la web comparten origen (proxy de Vite en desarrollo, Caddy en el servidor): las rutas son relativas a /api.
  const session = new SessionManager();
  const request = createGraphqlClient({ session });
  return {
    projects: new ProjectGraphqlRepository(request),
    blogs: new BlogGraphqlRepository(request),
    experiences: new ExperienceGraphqlRepository(request),
    profiles: new ProfileGraphqlRepository(request),
    site: new SiteGraphqlRepository(request),
    skillGroups: new SkillGroupGraphqlRepository(request),
    auth: new AuthHttpRepository(session),
    storage: new HttpStorageService(session),
  };
}

/** Único punto donde se eligen las implementaciones. Los hooks piden todo aquí. */
export const container = build();
