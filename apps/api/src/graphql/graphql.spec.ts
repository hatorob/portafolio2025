import { GraphQLError, buildSchema, parse, validate, type GraphQLInputObjectType, type GraphQLObjectType } from 'graphql';
import { ForbiddenException, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { GraphQLSchemaBuilderModule, GraphQLSchemaFactory } from '@nestjs/graphql';
import {
  createBlogSchema,
  createExperienceSchema,
  createProfileSchema,
  createProjectSchema,
  updateBlogSchema,
  updateExperienceSchema,
  updateProfileSchema,
  updateProjectSchema,
  createSkillGroupSchema,
  updateSiteContentSchema,
  updateSkillGroupSchema,
} from '@portafolio/shared';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { GraphQLSchema } from 'graphql';
import { OPTIONAL_AUTH, ROLES } from '../auth/decorators.js';
import { BlogsResolver } from '../blogs/blogs.resolver.js';
import { ExperiencesResolver } from '../experiences/experiences.resolver.js';
import { ProfileResolver } from '../profile/profile.resolver.js';
import { ProjectsResolver } from '../projects/projects.resolver.js';
import { SiteResolver } from '../site/site.resolver.js';
import { SkillGroupsResolver } from '../skill-groups/skill-groups.resolver.js';
import { formatGraphqlError } from './format-error.js';
import { maxRootFields } from './max-root-fields.js';

const resolvers = [ProjectsResolver, BlogsResolver, ExperiencesResolver, ProfileResolver, SiteResolver, SkillGroupsResolver];

describe('esquema GraphQL', () => {
  let schema: GraphQLSchema;

  beforeAll(async () => {
    const app = await NestFactory.create(GraphQLSchemaBuilderModule, { logger: false });
    await app.init();
    schema = await app.get(GraphQLSchemaFactory).create(resolvers);
  });

  // Si alguien agrega un campo al esquema Zod y se olvida de la clase GraphQL (o al revés), la API lo ignoraría o lo rechazaría sin avisar.
  it.each([
    ['CreateProjectInput', createProjectSchema],
    ['UpdateProjectInput', updateProjectSchema],
    ['CreateBlogInput', createBlogSchema],
    ['UpdateBlogInput', updateBlogSchema],
    ['CreateExperienceInput', createExperienceSchema],
    ['UpdateExperienceInput', updateExperienceSchema],
    ['CreateProfileInput', createProfileSchema],
    ['UpdateProfileInput', updateProfileSchema],
    ['UpdateSiteContentInput', updateSiteContentSchema],
    ['CreateSkillGroupInput', createSkillGroupSchema],
    ['UpdateSkillGroupInput', updateSkillGroupSchema],
  ])('%s tiene los mismos campos que su esquema Zod', (name, zod) => {
    const fields = Object.keys((schema.getType(name) as GraphQLInputObjectType).getFields()).sort();
    expect(fields).toEqual(Object.keys(zod.shape).sort());
  });

  it('expone las 6 lecturas y las 16 mutaciones esperadas', () => {
    expect(Object.keys((schema.getQueryType() as GraphQLObjectType).getFields()).sort()).toEqual(
      ['blog', 'blogs', 'experience', 'experiences', 'profile', 'profiles', 'project', 'projects', 'siteContent', 'skillGroups'],
    );
    expect(Object.keys((schema.getMutationType() as GraphQLObjectType).getFields())).toHaveLength(16);
  });
});

describe('autorización de los resolvers', () => {
  // Todo lo que escribe exige ADMIN; todo lo que lee es de lectura pública (con sesión opcional). Un método nuevo sin decorador falla aquí.
  it.each(resolvers.map((r) => [r.name, r] as const))('%s: mutaciones solo ADMIN, lecturas con sesión opcional', (_, resolver) => {
    const methods = Object.getOwnPropertyNames(resolver.prototype).filter((m) => m !== 'constructor');
    expect(methods.length).toBeGreaterThan(0);
    for (const name of methods) {
      const handler = (resolver.prototype as unknown as Record<string, object>)[name] as object;
      if (/^(create|update|delete)/.test(name)) {
        expect(Reflect.getMetadata(ROLES, handler), name).toEqual(['ADMIN']);
        expect(Reflect.getMetadata(OPTIONAL_AUTH, handler), name).toBeUndefined();
      } else {
        expect(Reflect.getMetadata(OPTIONAL_AUTH, handler), name).toBe(true);
        expect(Reflect.getMetadata(ROLES, handler), name).toBeUndefined();
      }
    }
  });
});

describe('formatGraphqlError', () => {
  afterEach(() => vi.restoreAllMocks());

  it('traduce un error de negocio con el mismo formato que REST y su estado HTTP', () => {
    const error = new GraphQLError('x', { path: ['projects'], originalError: new ForbiddenException('No tienes permiso') });
    const out = formatGraphqlError(error.toJSON(), error);
    expect(out.message).toBe('No tienes permiso');
    expect(out.extensions).toMatchObject({ http: { status: 403 } });
  });

  it('un error inesperado llega como 500 genérico, sin su mensaje', () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const error = new GraphQLError('boom', { path: ['projects'], originalError: new Error('contraseña de la base: hunter2') });
    const out = formatGraphqlError(error.toJSON(), error);
    expect(JSON.stringify(out)).not.toContain('hunter2');
    expect(out.extensions).toMatchObject({ http: { status: 500 } });
  });

  it('un error del propio GraphQL (consulta inválida) conserva su mensaje y no trae stack', () => {
    const error = new GraphQLError('Cannot query field "x"', { extensions: { code: 'GRAPHQL_VALIDATION_FAILED' } });
    const out = formatGraphqlError(error.toJSON(), error);
    expect(out.message).toBe('Cannot query field "x"');
    expect(out.extensions).toEqual({ code: 'GRAPHQL_VALIDATION_FAILED' });
  });
});

describe('maxRootFields', () => {
  const schema = buildSchema('type Query { a: Int b: Int c: Int }');
  const errors = (query: string, max: number) => validate(schema, parse(query), [maxRootFields(max)]).map((e) => e.message);

  it('acepta hasta el máximo y rechaza más (los alias cuentan)', () => {
    expect(errors('{ a b }', 2)).toEqual([]);
    expect(errors('{ a b c }', 2)).toEqual(['Demasiados campos en la consulta (máximo 2)']);
    expect(errors('{ x: a y: a z: a }', 2)).toHaveLength(1);
  });
});
