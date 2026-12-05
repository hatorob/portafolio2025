import { Module } from '@nestjs/common';
import { SiteResolver } from './site.resolver.js';
import { SiteService } from './site.service.js';

@Module({ providers: [SiteResolver, SiteService] })
export class SiteModule {}
