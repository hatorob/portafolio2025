import type { AuthRepository } from "../domain/repositories/AuthRepository";
import type { BlogRepository } from "../domain/repositories/BlogRepository";
import type { ExperienceRepository } from "../domain/repositories/ExperienceRepository";
import type { ProfileRepository } from "../domain/repositories/ProfileRepository";
import type { ProjectRepository } from "../domain/repositories/ProjectRepository";
import type { StorageService } from "../domain/services/StorageService";
import { AuthMockRepository } from "./repositories/AuthMockRepository";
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
  auth: AuthRepository;
  storage: StorageService;
}

const source = import.meta.env.VITE_DATA_SOURCE ?? "mock";

function build(): Container {
  if (source === "mock") {
    return {
      projects: new ProjectMockRepository(),
      blogs: new BlogMockRepository(),
      experiences: new ExperienceMockRepository(),
      profiles: new ProfileMockRepository(),
      auth: new AuthMockRepository(),
      storage: new MockStorageService(),
    };
  }
  // shortcut: el adaptador GraphQL llega en la Fase 2, cuando exista la API.
  throw new Error(`VITE_DATA_SOURCE="${source}" aún no está implementado (Fase 2). Usa "mock".`);
}

/** Único punto donde se eligen las implementaciones. Los hooks piden todo aquí. */
export const container = build();
