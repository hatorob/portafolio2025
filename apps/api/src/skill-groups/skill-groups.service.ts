import { Injectable } from '@nestjs/common';
import type { CreateSkillGroupInput, UpdateSkillGroupInput } from '@portafolio/shared';
import type { SkillGroup } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

// Los grupos son públicos (no tienen "published"): la lectura no depende de quién pregunta.
@Injectable()
export class SkillGroupsService {
  constructor(private readonly prisma: PrismaService) {}

  list(): Promise<SkillGroup[]> {
    return this.prisma.skillGroup.findMany({ orderBy: [{ order: 'asc' }, { name: 'asc' }] });
  }

  create(input: CreateSkillGroupInput): Promise<SkillGroup> {
    return this.prisma.skillGroup.create({ data: input });
  }

  update(id: string, input: UpdateSkillGroupInput): Promise<SkillGroup> {
    return this.prisma.skillGroup.update({ where: { id }, data: input });
  }

  delete(id: string): Promise<SkillGroup> {
    return this.prisma.skillGroup.delete({ where: { id } });
  }
}
