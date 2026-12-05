import type { z } from 'zod';
import { ParseUUIDPipe } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { createProfileSchema, updateProfileSchema } from '@portafolio/shared';
import { OptionalAuth, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { CreateProfileInput, Profile, UpdateProfileInput } from './profile.model.js';
import { ProfileService } from './profile.service.js';

@Resolver(() => Profile)
export class ProfileResolver {
  constructor(private readonly profiles: ProfileService) {}

  @OptionalAuth()
  @Query(() => [Profile], { name: 'profiles' })
  list() {
    return this.profiles.list();
  }

  @OptionalAuth()
  @Query(() => Profile, { nullable: true })
  profile(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string) {
    return this.profiles.get(id);
  }

  @Roles('ADMIN')
  @Mutation(() => Profile)
  createProfile(@Args('input', { type: () => CreateProfileInput }, new ZodValidationPipe(createProfileSchema)) input: z.infer<typeof createProfileSchema>) {
    return this.profiles.create(input);
  }

  @Roles('ADMIN')
  @Mutation(() => Profile)
  updateProfile(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string, @Args('input', new ZodValidationPipe(updateProfileSchema)) input: UpdateProfileInput) {
    return this.profiles.update(id, input);
  }

  @Roles('ADMIN')
  @Mutation(() => Profile)
  deleteProfile(@Args('id', { type: () => ID }, ParseUUIDPipe) id: string) {
    return this.profiles.delete(id);
  }
}
