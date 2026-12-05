import { BadRequestException, Injectable } from '@nestjs/common';
import type { CreateExperienceInput, ExperienceFilterInput, ExperienceListOptionsInput, UpdateExperienceInput } from '@portafolio/shared';
import { pageArgs } from '../common/list-query.js';
import type { Experience, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Experience con las fechas de trabajo como texto AAAA-MM-DD (es lo que viaja por GraphQL). */
export type ExperienceView = Omit<Experience, 'dateInit' | 'dateEnd'> & { dateInit: string; dateEnd: string | null };

const day = (d: Date): string => d.toISOString().slice(0, 10);

export const experienceView = ({ dateInit, dateEnd, ...rest }: Experience): ExperienceView => ({ ...rest, dateInit: day(dateInit), dateEnd: dateEnd && day(dateEnd) });

export const experienceWhere = (filter: ExperienceFilterInput | null | undefined): Prisma.ExperienceWhereInput => ({
  ...(filter?.current !== undefined && { current: filter.current }),
});

/** Fechas AAAA-MM-DD a Date (medianoche UTC); null y undefined pasan tal cual (null borra, undefined no toca). */
const toData = <T extends CreateExperienceInput | UpdateExperienceInput>({ dateInit, dateEnd, ...rest }: T) => ({
  ...rest,
  ...(dateInit !== undefined && { dateInit: new Date(dateInit) }),
  ...(dateEnd !== undefined && { dateEnd: dateEnd === null ? null : new Date(dateEnd) }),
});

/** Un update parcial puede traer solo una de las dos fechas: la regla se comprueba contra lo guardado. */
export function assertDatesInOrder(stored: { dateInit: string; dateEnd: string | null }, patch: UpdateExperienceInput): void {
  const init = patch.dateInit ?? stored.dateInit;
  const end = patch.dateEnd === undefined ? stored.dateEnd : patch.dateEnd;
  if (end && end < init) throw new BadRequestException('dateEnd no puede ser anterior a dateInit');
}

// Las experiencias son públicas (no tienen "published"), así que lectura y filtro no dependen de quién pregunta.
@Injectable()
export class ExperiencesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(options: ExperienceListOptionsInput | null | undefined): Promise<ExperienceView[]> {
    const rows = await this.prisma.experience.findMany({
      where: experienceWhere(options?.filter),
      // Un trabajo actual no tiene dateEnd: con `nulls: last` queda al final al ordenar por dateEnd.
      ...pageArgs<Prisma.ExperienceOrderByWithRelationInput>(options, ['dateEnd']),
    });
    return rows.map(experienceView);
  }

  async get(id: string): Promise<ExperienceView | null> {
    const row = await this.prisma.experience.findUnique({ where: { id } });
    return row && experienceView(row);
  }

  async create(input: CreateExperienceInput): Promise<ExperienceView> {
    return experienceView(await this.prisma.experience.create({ data: { ...toData(input), dateInit: new Date(input.dateInit) } }));
  }

  async update(id: string, input: UpdateExperienceInput): Promise<ExperienceView> {
    const stored = await this.prisma.experience.findUniqueOrThrow({ where: { id } });
    assertDatesInOrder(experienceView(stored), input);
    return experienceView(await this.prisma.experience.update({ where: { id }, data: toData(input) }));
  }

  async delete(id: string): Promise<ExperienceView> {
    return experienceView(await this.prisma.experience.delete({ where: { id } }));
  }
}
