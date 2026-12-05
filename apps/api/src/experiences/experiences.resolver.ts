import type { z } from 'zod';
import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { createExperienceSchema, experienceListOptionsSchema, updateExperienceSchema } from '@portafolio/shared';
import { OptionalAuth, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { CreateExperienceInput, Experience, ExperienceListOptions, UpdateExperienceInput } from './experience.model.js';
import { ExperiencesService } from './experiences.service.js';

@Resolver(() => Experience)
export class ExperiencesResolver {
  constructor(private readonly experiences: ExperiencesService) {}

  @OptionalAuth()
  @Query(() => [Experience], { name: 'experiences' })
  list(@Args('options', { type: () => ExperienceListOptions, nullable: true }, new ZodValidationPipe(experienceListOptionsSchema.nullish())) options: ExperienceListOptions | null | undefined) {
    return this.experiences.list(options);
  }

  @OptionalAuth()
  @Query(() => Experience, { nullable: true })
  experience(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string) {
    return this.experiences.get(id);
  }

  @Roles('ADMIN')
  @Mutation(() => Experience)
  createExperience(@Args('input', { type: () => CreateExperienceInput }, new ZodValidationPipe(createExperienceSchema)) input: z.infer<typeof createExperienceSchema>) {
    return this.experiences.create(input);
  }

  @Roles('ADMIN')
  @Mutation(() => Experience)
  updateExperience(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string, @Args('input', new ZodValidationPipe(updateExperienceSchema)) input: UpdateExperienceInput) {
    return this.experiences.update(id, input);
  }

  @Roles('ADMIN')
  @Mutation(() => Experience)
  deleteExperience(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string) {
    return this.experiences.delete(id);
  }
}
