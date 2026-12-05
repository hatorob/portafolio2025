import { randomUUID } from 'node:crypto';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { GraphQLModule } from '@nestjs/graphql';
import { LoggerModule } from 'nestjs-pino';
import { AuthModule } from './auth/auth.module.js';
import { BlogsModule } from './blogs/blogs.module.js';
import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { type Env, validateEnv } from './config/env.schema.js';
import { ExperiencesModule } from './experiences/experiences.module.js';
import { FilesModule } from './files/files.module.js';
import { graphqlConfig } from './graphql/graphql-config.js';
import { HealthModule } from './health/health.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProfileModule } from './profile/profile.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { SiteModule } from './site/site.module.js';
import { SkillGroupsModule } from './skill-groups/skill-groups.module.js';

// Solo se acepta un X-Request-Id corto y sin caracteres raros: el valor termina en los logs.
const REQUEST_ID = /^[\w-]{1,64}$/;

@Module({
  imports: [
    // Las variables vienen del entorno (docker compose, CI); no se lee ningún archivo .env.
    ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, validate: validateEnv }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        pinoHttp: {
          level: config.get('LOG_LEVEL', { infer: true }),
          genReqId: (req, res) => {
            const header = req.headers['x-request-id'];
            const id = typeof header === 'string' && REQUEST_ID.test(header) ? header : randomUUID();
            res.setHeader('X-Request-Id', id);
            return id;
          },
          // Nunca contraseñas, tokens ni cookies en los logs.
          redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]', '*.password', '*.token'],
          transport: config.get('NODE_ENV', { infer: true }) === 'development' ? { target: 'pino-pretty', options: { singleLine: true } } : undefined,
        },
      }),
    }),
    GraphQLModule.forRootAsync<ApolloDriverConfig>({ driver: ApolloDriver, inject: [ConfigService], useFactory: graphqlConfig }),
    PrismaModule,
    AuthModule,
    HealthModule,
    FilesModule,
    ProjectsModule,
    BlogsModule,
    ExperiencesModule,
    ProfileModule,
    SiteModule,
    SkillGroupsModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
})
export class AppModule {}
