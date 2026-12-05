import { Injectable } from '@nestjs/common';
import { isAdmin } from '../auth/auth-user.js';
import { pageArgs } from '../common/list-query.js';
import type { AuthUser, CreateProjectInput, ProjectFilterInput, ProjectListOptionsInput, UpdateProjectInput } from '@portafolio/shared';
import type { Prisma, Project } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Quien no es ADMIN solo ve lo publicado, pida lo que pida en el filtro. */
export function projectWhere(filter: ProjectFilterInput | null | undefined, admin: boolean): Prisma.ProjectWhereInput {
  return {
    ...(filter?.type && { type: filter.type }),
    ...(filter?.skills?.length && { skills: { hasSome: filter.skills } }),
    ...(filter?.slug && { slug: filter.slug }),
    ...(filter?.featured !== undefined && { featured: filter.featured }),
    ...(filter?.search && { title: { contains: filter.search, mode: 'insensitive' } }),
    ...(admin ? filter?.published !== undefined && { published: filter.published } : { published: true }),
  };
}

/** El correo del administrador del proyecto es solo para el panel. */
export const projectView = (p: Project, admin: boolean): Project => (admin ? p : { ...p, adminEmail: null });

const toData = <T extends CreateProjectInput | UpdateProjectInput>({ publishedAt, ...rest }: T) => ({
  ...rest,
  ...(publishedAt !== undefined && { publishedAt: publishedAt === null ? null : new Date(publishedAt) }),
});

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(options: ProjectListOptionsInput | null | undefined, user?: AuthUser): Promise<Project[]> {
    const admin = isAdmin(user);
    const rows = await this.prisma.project.findMany({
      where: projectWhere(options?.filter, admin),
      ...pageArgs<Prisma.ProjectOrderByWithRelationInput>(options, ['publishedAt']),
    });
    return rows.map((p) => projectView(p, admin));
  }

  async get(id: string, user?: AuthUser): Promise<Project | null> {
    const admin = isAdmin(user);
    const row = await this.prisma.project.findFirst({ where: { id, ...(!admin && { published: true }) } });
    return row && projectView(row, admin);
  }

  create(input: CreateProjectInput): Promise<Project> {
    return this.prisma.project.create({ data: toData(input) });
  }

  update(id: string, input: UpdateProjectInput): Promise<Project> {
    return this.prisma.project.update({ where: { id }, data: toData(input) });
  }

  delete(id: string): Promise<Project> {
    return this.prisma.project.delete({ where: { id } });
  }
}
