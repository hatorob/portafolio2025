import { Injectable } from '@nestjs/common';
import type { AuthUser, BlogFilterInput, BlogListOptionsInput, CreateBlogInput, UpdateBlogInput } from '@portafolio/shared';
import { isAdmin } from '../auth/auth-user.js';
import { pageArgs } from '../common/list-query.js';
import type { Blog, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Quien no es ADMIN solo ve lo publicado, pida lo que pida en el filtro. */
export function blogWhere(filter: BlogFilterInput | null | undefined, admin: boolean): Prisma.BlogWhereInput {
  return {
    ...(filter?.skills?.length && { skills: { hasSome: filter.skills } }),
    ...(filter?.slug && { slug: filter.slug }),
    ...(filter?.search && { title: { contains: filter.search, mode: 'insensitive' } }),
    ...(admin ? filter?.published !== undefined && { published: filter.published } : { published: true }),
  };
}

const toData = <T extends CreateBlogInput | UpdateBlogInput>({ publishedAt, ...rest }: T) => ({
  ...rest,
  ...(publishedAt !== undefined && { publishedAt: publishedAt === null ? null : new Date(publishedAt) }),
});

@Injectable()
export class BlogsService {
  constructor(private readonly prisma: PrismaService) {}

  list(options: BlogListOptionsInput | null | undefined, user?: AuthUser): Promise<Blog[]> {
    return this.prisma.blog.findMany({
      where: blogWhere(options?.filter, isAdmin(user)),
      ...pageArgs<Prisma.BlogOrderByWithRelationInput>(options, ['publishedAt']),
    });
  }

  get(id: string, user?: AuthUser): Promise<Blog | null> {
    return this.prisma.blog.findFirst({ where: { id, ...(!isAdmin(user) && { published: true }) } });
  }

  create(input: CreateBlogInput): Promise<Blog> {
    return this.prisma.blog.create({ data: toData(input) });
  }

  update(id: string, input: UpdateBlogInput): Promise<Blog> {
    return this.prisma.blog.update({ where: { id }, data: toData(input) });
  }

  delete(id: string): Promise<Blog> {
    return this.prisma.blog.delete({ where: { id } });
  }
}
