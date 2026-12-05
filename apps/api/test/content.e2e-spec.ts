import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp, graphql, loginAdmin, resetDb, rows, type TestApp } from './helpers.js';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

describe('contenido por GraphQL (e2e)', () => {
  let t: TestApp;
  let admin: ReturnType<typeof graphql>;
  let anon: ReturnType<typeof graphql>;

  beforeAll(async () => {
    t = await createApp();
    await resetDb(t.prisma);
    admin = graphql(t.app, (await loginAdmin(t.app)).token);
    anon = graphql(t.app);
  });
  afterAll(() => t.app.close());

  const firstError = (r: Awaited<ReturnType<typeof anon>>) => r.errors?.[0];

  describe('proyectos', () => {
    const ids: Record<string, string> = {};
    const create = `mutation ($input: CreateProjectInput!) { createProject(input: $input) { id slug published adminEmail } }`;
    const slugs = (r: Awaited<ReturnType<typeof anon>>) => rows<{ slug: string }>(r, 'projects').map((p) => p.slug);

    it('sin sesión no se puede crear, editar ni borrar', async () => {
      for (const query of [
        `mutation { createProject(input: { title: "x", slug: "x", shortDescription: "x" }) { id } }`,
        `mutation { updateProject(id: "${UNKNOWN_ID}", input: { title: "x" }) { id } }`,
        `mutation { deleteProject(id: "${UNKNOWN_ID}") { id } }`,
      ]) {
        const err = firstError(await anon(query));
        expect(err?.extensions.code).toBe('UNAUTHORIZED');
      }
    });

    it('el ADMIN crea; los valores por defecto son published=false, featured=false, priority=0', async () => {
      const a = await admin(create, { input: { title: 'Proyecto A', slug: 'a', shortDescription: 'a', skills: ['react'], published: true, priority: 2, publishedAt: '2026-01-01T00:00:00.000Z' } });
      const b = await admin(create, { input: { title: 'Proyecto B', slug: 'b', shortDescription: 'b', skills: ['node'], priority: 1, publishedAt: '2026-02-01T00:00:00.000Z' } });
      const c = await admin(create, { input: { title: 'Mi API Node', slug: 'c', shortDescription: 'c', skills: ['react', 'node'], published: true, priority: 3, type: 'ACADEMIC', adminEmail: 'dueno@e2e.test' } });
      expect(a.errors).toBeUndefined();
      expect(b.data?.createProject.published).toBe(false);
      ids.a = a.data?.createProject.id;
      ids.b = b.data?.createProject.id;
      ids.c = c.data?.createProject.id;
    });

    it('el anónimo solo ve lo publicado y nunca el correo del administrador', async () => {
      const res = await anon(`{ projects(options: { orderBy: { field: priority, direction: asc } }) { slug adminEmail } }`);
      expect(slugs(res)).toEqual(['a', 'c']);
      expect(rows<{ adminEmail: string | null }>(res, 'projects').every((p) => p.adminEmail === null)).toBe(true);
    });

    it('pedir published:false como anónimo no destapa los borradores', async () => {
      expect(slugs(await anon(`{ projects(options: { filter: { published: false } }) { slug } }`))).toEqual(expect.not.arrayContaining(['b']));
    });

    it('el anónimo no puede leer un borrador por id (null); el ADMIN sí', async () => {
      expect((await anon(`{ project(id: "${ids.b}") { slug } }`)).data?.project).toBeNull();
      expect((await admin(`{ project(id: "${ids.b}") { slug } }`)).data?.project).toEqual({ slug: 'b' });
    });

    it('el ADMIN ve todo y ve adminEmail', async () => {
      const res = await admin(`{ projects(options: { orderBy: { field: priority, direction: desc } }) { slug adminEmail } }`);
      expect(res.data?.projects).toEqual([
        { slug: 'c', adminEmail: 'dueno@e2e.test' },
        { slug: 'a', adminEmail: null },
        { slug: 'b', adminEmail: null },
      ]);
    });

    it('filtros: skills (al menos una), búsqueda sin distinguir mayúsculas, tipo y slug', async () => {
      const q = (filter: string) => admin(`{ projects(options: { orderBy: { field: priority, direction: asc }, filter: ${filter} }) { slug } }`).then(slugs);
      expect(await q(`{ skills: ["node"] }`)).toEqual(['b', 'c']);
      expect(await q(`{ search: "api NODE" }`)).toEqual(['c']);
      expect(await q(`{ search: "mi api" }`)).toEqual(['c']);
      expect(await q(`{ type: ACADEMIC }`)).toEqual(['c']);
      expect(await q(`{ slug: "a" }`)).toEqual(['a']);
      expect(await q(`{ published: false }`)).toEqual(['b']);
      expect(await q(`{ skills: ["react"], published: true, search: "proyecto" }`)).toEqual(['a']);
    });

    it('límite y salto se aplican en la base', async () => {
      const page = (offset: number) => admin(`{ projects(options: { limit: 1, offset: ${offset}, orderBy: { field: priority, direction: asc } }) { slug } }`).then(slugs);
      expect([await page(0), await page(1), await page(2), await page(3)]).toEqual([['b'], ['a'], ['c'], []]);
    });

    it('al ordenar por publishedAt, los que no tienen fecha van al final en ambos sentidos', async () => {
      const order = (direction: string) => admin(`{ projects(options: { orderBy: { field: publishedAt, direction: ${direction} } }) { slug } }`).then(slugs);
      expect(await order('desc')).toEqual(['b', 'a', 'c']);
      expect(await order('asc')).toEqual(['a', 'b', 'c']);
    });

    it('limit fuera de rango, slug inválido y clave de imagen de otra carpeta: 400 con el campo que falló', async () => {
      const tooMany = firstError(await anon(`{ projects(options: { limit: 101 }) { slug } }`));
      expect(tooMany?.extensions.code).toBe('VALIDATION_ERROR');
      expect(tooMany?.extensions.http?.status).toBe(400);

      const badSlug = firstError(await admin(create, { input: { title: 'x', slug: 'Slug Malo', shortDescription: 'x' } }));
      expect(badSlug?.extensions).toMatchObject({ code: 'VALIDATION_ERROR', details: [{ path: 'slug' }] });

      const wrongFolder = firstError(await admin(create, { input: { title: 'x', slug: 'x', shortDescription: 'x', imageKey: 'blogs/123e4567-e89b-42d3-a456-426614174000.png' } }));
      expect(wrongFolder?.extensions).toMatchObject({ code: 'VALIDATION_ERROR', details: [{ path: 'imageKey' }] });
    });

    it('un slug repetido es 409 CONFLICT', async () => {
      const err = firstError(await admin(create, { input: { title: 'Otro', slug: 'a', shortDescription: 'x' } }));
      expect(err?.extensions).toMatchObject({ code: 'CONFLICT', http: { status: 409 } });
    });

    it('editar es parcial: lo que no se envía no cambia (published sigue en true) y null borra', async () => {
      const res = await admin(
        `mutation ($id: ID!, $input: UpdateProjectInput!) { updateProject(id: $id, input: $input) { title published priority publishedAt imageKey } }`,
        { id: ids.a, input: { title: 'Proyecto A v2', publishedAt: null } },
      );
      expect(res.data?.updateProject).toEqual({ title: 'Proyecto A v2', published: true, priority: 2, publishedAt: null, imageKey: null });
    });

    it('editar o borrar algo que no existe es 404; un id mal formado es 400', async () => {
      expect(firstError(await admin(`mutation { updateProject(id: "${UNKNOWN_ID}", input: { title: "x" }) { id } }`))?.extensions).toMatchObject({ code: 'NOT_FOUND', http: { status: 404 } });
      expect(firstError(await admin(`mutation { deleteProject(id: "${UNKNOWN_ID}") { id } }`))?.extensions.code).toBe('NOT_FOUND');
      expect(firstError(await anon(`{ project(id: "no-es-uuid") { id } }`))?.extensions.code).toBe('VALIDATION_ERROR');
    });

    it('borrar quita el proyecto', async () => {
      await admin(`mutation { deleteProject(id: "${ids.c}") { id } }`);
      expect((await anon(`{ project(id: "${ids.c}") { id } }`)).data?.project).toBeNull();
    });
  });

  describe('blogs', () => {
    it('el anónimo solo ve lo publicado; el borrador existe para el ADMIN', async () => {
      const create = `mutation ($input: CreateBlogInput!) { createBlog(input: $input) { id } }`;
      const pub = await admin(create, { input: { title: 'Público', slug: 'publico', shortDescription: 's', content: 'texto', published: true } });
      const draft = await admin(create, { input: { title: 'Borrador', slug: 'borrador', shortDescription: 's', content: 'texto' } });
      const titles = (r: Awaited<ReturnType<typeof anon>>) => rows<{ slug: string }>(r, 'blogs').map((b) => b.slug);

      expect(titles(await anon(`{ blogs { slug } }`))).toEqual(['publico']);
      expect(titles(await anon(`{ blogs(options: { filter: { published: false } }) { slug } }`))).toEqual(['publico']);
      expect(titles(await admin(`{ blogs(options: { orderBy: { field: title, direction: asc } }) { slug } }`))).toEqual(['borrador', 'publico']);
      expect((await anon(`{ blog(id: "${draft.data?.createBlog.id}") { id } }`)).data?.blog).toBeNull();
      expect((await anon(`{ blog(id: "${pub.data?.createBlog.id}") { content } }`)).data?.blog).toEqual({ content: 'texto' });
    });

    it('borrar dos veces: la segunda es 404', async () => {
      const id = (await admin(`mutation { createBlog(input: { title: "t", slug: "temporal", shortDescription: "s", content: "c" }) { id } }`)).data?.createBlog.id;
      expect((await admin(`mutation { deleteBlog(id: "${id}") { id } }`)).errors).toBeUndefined();
      expect(firstError(await admin(`mutation { deleteBlog(id: "${id}") { id } }`))?.extensions.code).toBe('NOT_FOUND');
    });
  });

  describe('experiencias', () => {
    const ids: Record<string, string> = {};
    const create = `mutation ($input: CreateExperienceInput!) { createExperience(input: $input) { id dateInit dateEnd } }`;
    const companies = (r: Awaited<ReturnType<typeof anon>>) => rows<{ company: string }>(r, 'experiences').map((e) => e.company);

    it('crear devuelve las fechas como AAAA-MM-DD', async () => {
      const actual = await admin(create, { input: { company: 'Actual', role: 'Dev', dateInit: '2024-01-01', current: true } });
      const vieja = await admin(create, { input: { company: 'Vieja', role: 'Dev', dateInit: '2020-01-01', dateEnd: '2022-12-31' } });
      ids.actual = actual.data?.createExperience.id;
      ids.vieja = vieja.data?.createExperience.id;
      expect(actual.data?.createExperience).toMatchObject({ dateInit: '2024-01-01', dateEnd: null });
      expect(vieja.data?.createExperience).toMatchObject({ dateInit: '2020-01-01', dateEnd: '2022-12-31' });
    });

    it('la lectura es pública y el trabajo actual (sin fecha de fin) va al final al ordenar por dateEnd', async () => {
      const order = (field: string, direction: string) => anon(`{ experiences(options: { orderBy: { field: ${field}, direction: ${direction} } }) { company } }`).then(companies);
      expect(await order('dateInit', 'desc')).toEqual(['Actual', 'Vieja']);
      expect(await order('dateEnd', 'desc')).toEqual(['Vieja', 'Actual']);
      expect(await order('dateEnd', 'asc')).toEqual(['Vieja', 'Actual']);
    });

    it('filtra por current', async () => {
      expect(companies(await anon(`{ experiences(options: { filter: { current: true } }) { company } }`))).toEqual(['Actual']);
    });

    it('un fin anterior al inicio se rechaza al crear y al editar (contra las fechas guardadas)', async () => {
      const onCreate = firstError(await admin(create, { input: { company: 'X', role: 'Dev', dateInit: '2024-05-01', dateEnd: '2024-01-01' } }));
      expect(onCreate?.extensions).toMatchObject({ code: 'VALIDATION_ERROR', http: { status: 400 } });

      const update = (input: object) => admin(`mutation ($id: ID!, $input: UpdateExperienceInput!) { updateExperience(id: $id, input: $input) { dateEnd } }`, { id: ids.vieja, input });
      expect(firstError(await update({ dateEnd: '2019-01-01' }))?.extensions.code).toBe('VALIDATION_ERROR');
      expect((await update({ dateEnd: null })).data?.updateExperience).toEqual({ dateEnd: null });
    });
  });

  describe('perfil', () => {
    it('lectura pública; mediaSocial se guarda, se edita y se borra con null', async () => {
      const created = await admin(
        `mutation ($input: CreateProfileInput!) { createProfile(input: $input) { id mediaSocial { github } skills } }`,
        { input: { fullName: 'Ada', role: 'Dev', mediaSocial: { github: 'https://github.com/ada' } } },
      );
      const id = created.data?.createProfile.id as string;
      expect(created.data?.createProfile).toMatchObject({ mediaSocial: { github: 'https://github.com/ada' }, skills: [] });

      expect((await anon(`{ profiles { fullName } }`)).data?.profiles).toEqual([{ fullName: 'Ada' }]);

      const cleared = await admin(`mutation ($id: ID!) { updateProfile(id: $id, input: { mediaSocial: null }) { mediaSocial { github } fullName } }`, { id });
      expect(cleared.data?.updateProfile).toEqual({ mediaSocial: null, fullName: 'Ada' });
    });

    it('rechaza una red social que no es URL http(s) y una foto que apunta a otra carpeta', async () => {
      const bad = (input: object) => admin(`mutation ($input: CreateProfileInput!) { createProfile(input: $input) { id } }`, { input: { fullName: 'X', role: 'Y', ...input } });
      expect(firstError(await bad({ mediaSocial: { github: 'javascript:alert(1)' } }))?.extensions.code).toBe('VALIDATION_ERROR');
      expect(firstError(await bad({ photo: 'projects/123e4567-e89b-42d3-a456-426614174000.png' }))?.extensions.code).toBe('VALIDATION_ERROR');
    });
  });

  it('una consulta con más de 10 campos en la raíz se rechaza', async () => {
    const fields = Array.from({ length: 11 }, (_, i) => `f${i}: profiles { id }`).join(' ');
    expect(firstError(await anon(`{ ${fields} }`))?.extensions.code).toBe('GRAPHQL_VALIDATION_FAILED');
  });
});
