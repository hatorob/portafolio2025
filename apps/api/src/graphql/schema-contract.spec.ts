import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { NestFactory } from '@nestjs/core';
import { GraphQLSchemaBuilderModule, GraphQLSchemaFactory } from '@nestjs/graphql';
import { describe, expect, it } from 'vitest';
import { BlogsResolver } from '../blogs/blogs.resolver.js';
import { ExperiencesResolver } from '../experiences/experiences.resolver.js';
import { ProfileResolver } from '../profile/profile.resolver.js';
import { ProjectsResolver } from '../projects/projects.resolver.js';
import { SiteResolver } from '../site/site.resolver.js';
import { SkillGroupsResolver } from '../skill-groups/skill-groups.resolver.js';

// Vitest puede cargar `graphql` como ESM mientras @nestjs/graphql usa la copia CJS, y graphql-js se niega a mezclarlas.
// Con require se obtiene la misma copia que usa Nest.
const { lexicographicSortSchema, printSchema } = createRequire(import.meta.url)('graphql') as typeof import('graphql');

// apps/api/schema.graphql es el contrato público de la API. El frontend valida sus consultas contra este archivo
// (sin necesitar la API ni una base de datos), así que debe estar siempre al día.
const SCHEMA_FILE = new URL('../../schema.graphql', import.meta.url);

const HEADER = '# Generado por src/graphql/schema-contract.spec.ts. No editar a mano: UPDATE_SCHEMA=1 pnpm --filter @portafolio/api test\n\n';

describe('contrato GraphQL (schema.graphql)', () => {
  it('coincide con el esquema que construyen los resolvers', async () => {
    const app = await NestFactory.create(GraphQLSchemaBuilderModule, { logger: false });
    await app.init();
    const schema = await app.get(GraphQLSchemaFactory).create([ProjectsResolver, BlogsResolver, ExperiencesResolver, ProfileResolver, SiteResolver, SkillGroupsResolver]);
    const current = HEADER + printSchema(lexicographicSortSchema(schema)) + '\n';

    if (process.env.UPDATE_SCHEMA) writeFileSync(SCHEMA_FILE, current);
    // Git en Windows puede entregar el archivo con CRLF.
    const committed = readFileSync(SCHEMA_FILE, 'utf8').replace(/\r\n/g, '\n');
    expect(committed, 'El esquema GraphQL cambió: regenéralo con UPDATE_SCHEMA=1 pnpm --filter @portafolio/api test y confirma el archivo.').toBe(current);
  });
});
