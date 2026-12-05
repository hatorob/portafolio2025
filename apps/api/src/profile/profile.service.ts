import { Injectable } from '@nestjs/common';
import type { CreateProfileInput, UpdateProfileInput } from '@portafolio/shared';
import { pageArgs } from '../common/list-query.js';
import { Prisma, type Profile } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** mediaSocial es una columna JSON: para borrarla Prisma exige DbNull (un null suelto no se acepta). */
export const toData = <T extends CreateProfileInput | UpdateProfileInput>({ mediaSocial, ...rest }: T) => ({
  ...rest,
  ...(mediaSocial !== undefined && { mediaSocial: mediaSocial === null ? Prisma.DbNull : mediaSocial }),
});

// El perfil es público (no tiene "published"): la lectura no depende de quién pregunta.
@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  list(): Promise<Profile[]> {
    return this.prisma.profile.findMany(pageArgs<Prisma.ProfileOrderByWithRelationInput>(undefined, []));
  }

  get(id: string): Promise<Profile | null> {
    return this.prisma.profile.findUnique({ where: { id } });
  }

  create(input: CreateProfileInput): Promise<Profile> {
    return this.prisma.profile.create({ data: toData(input) });
  }

  update(id: string, input: UpdateProfileInput): Promise<Profile> {
    return this.prisma.profile.update({ where: { id }, data: toData(input) });
  }

  delete(id: string): Promise<Profile> {
    return this.prisma.profile.delete({ where: { id } });
  }
}
