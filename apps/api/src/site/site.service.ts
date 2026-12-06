import { Injectable } from '@nestjs/common';
import type { UpdateSiteContentInput } from '@portafolio/shared';
import type { Prisma, SiteContent } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** El único registro: lo crea la migración y la base (CHECK id = 1) impide otro. */
const SITE_ID = 1;

/** Las columnas JSON (stats, sections) llegan ya validadas por Zod; Prisma las pide como InputJsonValue. */
export const toData = ({ stats, sections, ...rest }: UpdateSiteContentInput): Prisma.SiteContentUpdateInput => ({
  ...rest,
  ...(stats !== undefined && { stats: stats as Prisma.InputJsonValue }),
  ...(sections !== undefined && { sections: sections as Prisma.InputJsonValue }),
});

// El contenido del sitio es público (no tiene "published"): la lectura no depende de quién pregunta.
@Injectable()
export class SiteService {
  constructor(private readonly prisma: PrismaService) {}

  get(): Promise<SiteContent> {
    return this.prisma.siteContent.findUniqueOrThrow({ where: { id: SITE_ID } });
  }

  update(input: UpdateSiteContentInput): Promise<SiteContent> {
    return this.prisma.siteContent.update({ where: { id: SITE_ID }, data: toData(input) });
  }
}
