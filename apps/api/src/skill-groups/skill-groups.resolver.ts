import type { z } from 'zod';
import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { createSkillGroupSchema, updateSkillGroupSchema } from '@portafolio/shared';
import { OptionalAuth, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { CreateSkillGroupInput, SkillGroup, UpdateSkillGroupInput } from './skill-group.model.js';
import { SkillGroupsService } from './skill-groups.service.js';

@Resolver(() => SkillGroup)
export class SkillGroupsResolver {
  constructor(private readonly groups: SkillGroupsService) {}

  @OptionalAuth()
  @Query(() => [SkillGroup], { name: 'skillGroups' })
  list() {
    return this.groups.list();
  }

  @Roles('ADMIN')
  @Mutation(() => SkillGroup)
  createSkillGroup(@Args('input', { type: () => CreateSkillGroupInput }, new ZodValidationPipe(createSkillGroupSchema)) input: z.infer<typeof createSkillGroupSchema>) {
    return this.groups.create(input);
  }

  @Roles('ADMIN')
  @Mutation(() => SkillGroup)
  updateSkillGroup(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string, @Args('input', new ZodValidationPipe(updateSkillGroupSchema)) input: UpdateSkillGroupInput) {
    return this.groups.update(id, input);
  }

  @Roles('ADMIN')
  @Mutation(() => SkillGroup)
  deleteSkillGroup(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string) {
    return this.groups.delete(id);
  }
}
