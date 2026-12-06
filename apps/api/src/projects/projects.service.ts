import { Injectable } from '@nestjs/common';
import { isAdmin } from '../auth/auth-user.js';
import { pageArgs } from '../common/list-query.js';
import { BadRequestException } from '@nestjs/common';
import type { AuthUser, CreateProjectInput, ProjectFilterInput, ProjectGalleryItem, ProjectListOptionsInput, UpdateProjectInput } from '@portafolio/shared';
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

/** Project con el periodo como texto AAAA-MM-DD y la galería tipada (es lo que viaja por GraphQL). */
export type ProjectView = Omit<Project, 'periodStart' | 'periodEnd' | 'gallery'> & { periodStart: string | null; periodEnd: string | null; gallery: ProjectGalleryItem[] };

const day = (d: Date | null | undefined): string | null => (d ? d.toISOString().slice(0, 10) : null);

/** El correo del administrador del proyecto es solo para el panel. */
export const projectView = ({ periodStart, periodEnd, gallery, ...rest }: Project, admin: boolean): ProjectView => ({
  ...rest,
  ...(!admin && { adminEmail: null }),
  periodStart: day(periodStart),
  periodEnd: day(periodEnd),
  gallery: (gallery ?? []) as unknown as ProjectGalleryItem[],
});

/** Fechas AAAA-MM-DD a Date y galería a JSON; null borra, undefined no toca. */
const toData = <T extends CreateProjectInput | UpdateProjectInput>({ publishedAt, periodStart, periodEnd, gallery, ...rest }: T) => ({
  ...rest,
  ...(publishedAt !== undefined && { publishedAt: publishedAt === null ? null : new Date(publishedAt) }),
  ...(periodStart !== undefined && { periodStart: periodStart === null ? null : new Date(periodStart) }),
  ...(periodEnd !== undefined && { periodEnd: periodEnd === null ? null : new Date(periodEnd) }),
  ...(gallery !== undefined && { gallery: gallery as Prisma.InputJsonValue }),
});

/** Un update parcial puede traer solo una de las dos fechas: la regla se comprueba contra lo guardado. */
export function assertPeriodInOrder(stored: { periodStart: string | null; periodEnd: string | null }, patch: UpdateProjectInput): void {
  const start = patch.periodStart === undefined ? stored.periodStart : patch.periodStart;
  const end = patch.periodEnd === undefined ? stored.periodEnd : patch.periodEnd;
  if (start && end && end < start) throw new BadRequestException('periodEnd no puede ser anterior a periodStart');
}

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(options: ProjectListOptionsInput | null | undefined, user?: AuthUser): Promise<ProjectView[]> {
    const admin = isAdmin(user);
    const rows = await this.prisma.project.findMany({
      where: projectWhere(options?.filter, admin),
      ...pageArgs<Prisma.ProjectOrderByWithRelationInput>(options, ['publishedAt']),
    });
    return rows.map((p) => projectView(p, admin));
  }

  async get(id: string, user?: AuthUser): Promise<ProjectView | null> {
    const admin = isAdmin(user);
    const row = await this.prisma.project.findFirst({ where: { id, ...(!admin && { published: true }) } });
    return row && projectView(row, admin);
  }

  async create(input: CreateProjectInput): Promise<ProjectView> {
    return projectView(await this.prisma.project.create({ data: toData(input) }), true);
  }

  async update(id: string, input: UpdateProjectInput): Promise<ProjectView> {
    if (input.periodStart !== undefined || input.periodEnd !== undefined) {
      const stored = await this.prisma.project.findUnique({ where: { id } });
      // Si no existe, update lanza el 404 de siempre.
      if (stored) assertPeriodInOrder(projectView(stored, true), input);
    }
    return projectView(await this.prisma.project.update({ where: { id }, data: toData(input) }), true);
  }

  async delete(id: string): Promise<ProjectView> {
    return projectView(await this.prisma.project.delete({ where: { id } }), true);
  }
}
