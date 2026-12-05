import { Module } from '@nestjs/common';
import { ExperiencesResolver } from './experiences.resolver.js';
import { ExperiencesService } from './experiences.service.js';

@Module({ providers: [ExperiencesResolver, ExperiencesService] })
export class ExperiencesModule {}
