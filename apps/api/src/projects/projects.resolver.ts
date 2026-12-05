import type { z } from 'zod';
import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { type AuthUser, createProjectSchema, projectListOptionsSchema, updateProjectSchema } from '@portafolio/shared';
import { CurrentUser } from '../auth/auth-user.js';
import { OptionalAuth, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { CreateProjectInput, Project, ProjectListOptions, UpdateProjectInput } from './project.model.js';
import { ProjectsService } from './projects.service.js';

@Resolver(() => Project)
export class ProjectsResolver {
  constructor(private readonly projects: ProjectsService) {}

  @OptionalAuth()
  @Query(() => [Project], { name: 'projects' })
  list(@Args('options', { type: () => ProjectListOptions, nullable: true }, new ZodValidationPipe(projectListOptionsSchema.nullish())) options: ProjectListOptions | null | undefined, @CurrentUser() user?: AuthUser) {
    return this.projects.list(options, user);
  }

  @OptionalAuth()
  @Query(() => Project, { nullable: true })
  project(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string, @CurrentUser() user?: AuthUser) {
    return this.projects.get(id, user);
  }

  @Roles('ADMIN')
  @Mutation(() => Project)
  createProject(@Args('input', { type: () => CreateProjectInput }, new ZodValidationPipe(createProjectSchema)) input: z.infer<typeof createProjectSchema>) {
    return this.projects.create(input);
  }

  @Roles('ADMIN')
  @Mutation(() => Project)
  updateProject(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string, @Args('input', new ZodValidationPipe(updateProjectSchema)) input: UpdateProjectInput) {
    return this.projects.update(id, input);
  }

  @Roles('ADMIN')
  @Mutation(() => Project)
  deleteProject(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string) {
    return this.projects.delete(id);
  }
}
