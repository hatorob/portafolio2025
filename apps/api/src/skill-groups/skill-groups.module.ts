import { Module } from '@nestjs/common';
import { SkillGroupsResolver } from './skill-groups.resolver.js';
import { SkillGroupsService } from './skill-groups.service.js';

@Module({ providers: [SkillGroupsResolver, SkillGroupsService] })
export class SkillGroupsModule {}
