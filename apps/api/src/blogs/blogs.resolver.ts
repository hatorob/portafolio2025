import type { z } from 'zod';
import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { type AuthUser, blogListOptionsSchema, createBlogSchema, updateBlogSchema } from '@portafolio/shared';
import { CurrentUser } from '../auth/auth-user.js';
import { OptionalAuth, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { Blog, BlogListOptions, CreateBlogInput, UpdateBlogInput } from './blog.model.js';
import { BlogsService } from './blogs.service.js';

@Resolver(() => Blog)
export class BlogsResolver {
  constructor(private readonly blogs: BlogsService) {}

  @OptionalAuth()
  @Query(() => [Blog], { name: 'blogs' })
  list(@Args('options', { type: () => BlogListOptions, nullable: true }, new ZodValidationPipe(blogListOptionsSchema.nullish())) options: BlogListOptions | null | undefined, @CurrentUser() user?: AuthUser) {
    return this.blogs.list(options, user);
  }

  @OptionalAuth()
  @Query(() => Blog, { nullable: true })
  blog(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string, @CurrentUser() user?: AuthUser) {
    return this.blogs.get(id, user);
  }

  @Roles('ADMIN')
  @Mutation(() => Blog)
  createBlog(@Args('input', { type: () => CreateBlogInput }, new ZodValidationPipe(createBlogSchema)) input: z.infer<typeof createBlogSchema>) {
    return this.blogs.create(input);
  }

  @Roles('ADMIN')
  @Mutation(() => Blog)
  updateBlog(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string, @Args('input', new ZodValidationPipe(updateBlogSchema)) input: UpdateBlogInput) {
    return this.blogs.update(id, input);
  }

  @Roles('ADMIN')
  @Mutation(() => Blog)
  deleteBlog(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string) {
    return this.blogs.delete(id);
  }
}
