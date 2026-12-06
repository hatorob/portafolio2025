import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { updateSiteContentSchema } from '@portafolio/shared';
import { OptionalAuth, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { SiteContent, UpdateSiteContentInput } from './site.model.js';
import { SiteService } from './site.service.js';

// No hay createSiteContent ni deleteSiteContent: es un registro único que carga la migración.
@Resolver(() => SiteContent)
export class SiteResolver {
  constructor(private readonly site: SiteService) {}

  @OptionalAuth()
  @Query(() => SiteContent, { name: 'siteContent' })
  get() {
    return this.site.get();
  }

  @Roles('ADMIN')
  @Mutation(() => SiteContent)
  updateSiteContent(@Args('input', { type: () => UpdateSiteContentInput }, new ZodValidationPipe(updateSiteContentSchema)) input: UpdateSiteContentInput) {
    return this.site.update(input);
  }
}
