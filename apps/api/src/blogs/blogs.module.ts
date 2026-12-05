import { Module } from '@nestjs/common';
import { BlogsResolver } from './blogs.resolver.js';
import { BlogsService } from './blogs.service.js';

@Module({ providers: [BlogsResolver, BlogsService] })
export class BlogsModule {}
