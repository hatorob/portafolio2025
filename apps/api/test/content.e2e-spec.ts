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
    const create = `mutation ($input: CreateExperienceInput!) { createExperience(input: $input) { id dateInit dateEnd showInTerminal terminalLabel } }`;
    const companies = (r: Awaited<ReturnType<typeof anon>>) => rows<{ company: string }>(r, 'experiences').map((e) => e.company);

    it('crear devuelve las fechas como AAAA-MM-DD', async () => {
      const actual = await admin(create, { input: { company: 'Actual', role: 'Dev', dateInit: '2024-01-01', current: true } });
      const vieja = await admin(create, { input: { company: 'Vieja', role: 'Dev', dateInit: '2020-01-01', dateEnd: '2022-12-31', showInTerminal: true, terminalLabel: 'Desarrollo backend' } });
      ids.actual = actual.data?.createExperience.id;
      ids.vieja = vieja.data?.createExperience.id;
      expect(actual.data?.createExperience).toMatchObject({ dateInit: '2024-01-01', dateEnd: null, showInTerminal: false, terminalLabel: null });
      expect(vieja.data?.createExperience).toMatchObject({ dateInit: '2020-01-01', dateEnd: '2022-12-31', showInTerminal: true, terminalLabel: 'Desarrollo backend' });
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

  describe('sitio (SiteContent)', () => {
    const read = `{ siteContent { id heroKicker accent stats { value } sections { contact { navLabel titleHighlight } } } }`;

    it('lectura pública con los textos iniciales que carga la migración', async () => {
      const site = (await anon(read)).data?.siteContent;
      expect(site).toMatchObject({ id: 1, accent: '#2DD4F0', sections: { contact: { navLabel: 'Hablemos', titleHighlight: 'Hablemos.' } } });
      expect(site.stats).toHaveLength(4);
    });

    it('los textos de la franja de contacto del detalle existen y se editan', async () => {
      const read2 = `{ siteContent { projectCtaTitle projectCtaText projectCtaLabel } }`;
      expect((await anon(read2)).data?.siteContent).toMatchObject({ projectCtaTitle: '¿Tienes un proyecto parecido? Hablemos.', projectCtaLabel: 'Hablemos' });
      const edited = await admin(`mutation { updateSiteContent(input: { projectCtaLabel: "Escríbeme" }) { projectCtaLabel projectCtaTitle } }`);
      expect(edited.data?.updateSiteContent).toMatchObject({ projectCtaLabel: 'Escríbeme', projectCtaTitle: '¿Tienes un proyecto parecido? Hablemos.' });
      await admin(`mutation { updateSiteContent(input: { projectCtaLabel: "Hablemos" }) { id } }`);
    });

    it('sin sesión no se puede editar; no existe crear ni borrar', async () => {
      expect(firstError(await anon(`mutation { updateSiteContent(input: { heroKicker: "x" }) { id } }`))?.extensions.code).toBe('UNAUTHORIZED');
      expect(firstError(await admin(`mutation { createSiteContent(input: {}) { id } }`))?.extensions.code).toBe('GRAPHQL_VALIDATION_FAILED');
      expect(firstError(await admin(`mutation { deleteSiteContent { id } }`))?.extensions.code).toBe('GRAPHQL_VALIDATION_FAILED');
    });

    it('el ADMIN edita parcialmente: lo que no envía no cambia; las cifras se reemplazan completas', async () => {
      const edit = await admin(`mutation ($input: UpdateSiteContentInput!) { updateSiteContent(input: $input) { heroKicker accent stats { value } } }`, {
        input: { heroKicker: 'Nuevo kicker', accent: '#8B7CF6', stats: [{ value: '1', label: 'uno' }] },
      });
      expect(edit.data?.updateSiteContent).toEqual({ heroKicker: 'Nuevo kicker', accent: '#8B7CF6', stats: [{ value: '1' }] });
      expect((await anon(`{ siteContent { heroAvailable } }`)).data?.siteContent.heroAvailable).toBe(true);
      // Se devuelve a su valor inicial para no afectar a otros archivos de prueba.
      await admin(`mutation { updateSiteContent(input: { heroKicker: "// Ingeniero de software · Full Stack", accent: "#2DD4F0", stats: [{ value: "6+", label: "a" }, { value: "3", label: "b" }, { value: "9", label: "c" }, { value: "PHP", label: "d" }] }) { id } }`);
    });

    it('rechaza más de 4 cifras, un acento fuera de la lista y una imagen de otra carpeta', async () => {
      const bad = (input: object) => admin(`mutation ($input: UpdateSiteContentInput!) { updateSiteContent(input: $input) { id } }`, { input });
      const cinco = Array.from({ length: 5 }, () => ({ value: '1', label: 'x' }));
      expect(firstError(await bad({ stats: cinco }))?.extensions.code).toBe('VALIDATION_ERROR');
      expect(firstError(await bad({ accent: '#FF00FF' }))?.extensions.code).toBe('VALIDATION_ERROR');
      expect(firstError(await bad({ ogImageKey: 'projects/123e4567-e89b-42d3-a456-426614174000.png' }))?.extensions.code).toBe('VALIDATION_ERROR');
    });

    it('la base impide una segunda fila (CHECK id = 1)', async () => {
      await expect(
        t.prisma.$executeRawUnsafe(`INSERT INTO "site_content" (id, hero_kicker, hero_available, hero_availability_label, hero_headline, hero_headline_highlight, hero_intro, hero_primary_cta_label, hero_secondary_cta_label, terminal_command, stats, sections, footer_text, seo_title, seo_description, accent, updated_at) SELECT 2, hero_kicker, hero_available, hero_availability_label, hero_headline, hero_headline_highlight, hero_intro, hero_primary_cta_label, hero_secondary_cta_label, terminal_command, stats, sections, footer_text, seo_title, seo_description, accent, updated_at FROM "site_content"`),
      ).rejects.toThrow();
    });
  });

  describe('grupos de habilidades', () => {
    it('lectura pública, ordenada: los cuatro grupos iniciales de la migración', async () => {
      const groups = rows<{ name: string }>(await anon(`{ skillGroups { name order } }`), 'skillGroups');
      expect(groups.map((g) => g.name)).toEqual(['Backend', 'Frontend', 'Cloud e infraestructura', 'Datos y flujo de trabajo']);
    });

    it('sin sesión no se puede crear, editar ni borrar', async () => {
      for (const query of [
        `mutation { createSkillGroup(input: { name: "x" }) { id } }`,
        `mutation { updateSkillGroup(id: "${UNKNOWN_ID}", input: { name: "x" }) { id } }`,
        `mutation { deleteSkillGroup(id: "${UNKNOWN_ID}") { id } }`,
      ]) {
        expect(firstError(await anon(query))?.extensions.code).toBe('UNAUTHORIZED');
      }
    });

    it('el ADMIN crea, reordena y borra; valida el nombre', async () => {
      const created = await admin(`mutation ($input: CreateSkillGroupInput!) { createSkillGroup(input: $input) { id name order items } }`, { input: { name: 'Prueba', order: 99, items: ['Uno'] } });
      const id = created.data?.createSkillGroup.id as string;
      expect(created.data?.createSkillGroup).toMatchObject({ name: 'Prueba', order: 99, items: ['Uno'] });

      const moved = await admin(`mutation ($id: ID!) { updateSkillGroup(id: $id, input: { order: 0 }) { name order items } }`, { id });
      expect(moved.data?.updateSkillGroup).toEqual({ name: 'Prueba', order: 0, items: ['Uno'] });

      expect(firstError(await admin(`mutation { createSkillGroup(input: { name: "" }) { id } }`))?.extensions.code).toBe('VALIDATION_ERROR');
      expect((await admin(`mutation ($id: ID!) { deleteSkillGroup(id: $id) { id } }`, { id })).errors).toBeUndefined();
      expect(rows(await anon(`{ skillGroups { id } }`), 'skillGroups')).toHaveLength(4);
    });
  });

  describe('impacto del proyecto', () => {
    it('impact se guarda, se lee y se borra con null; rechaza más de 200 caracteres', async () => {
      const created = await admin(`mutation ($input: CreateProjectInput!) { createProject(input: $input) { id impact } }`, {
        input: { title: 'Con impacto', slug: 'con-impacto', shortDescription: 'x', impact: '-40 % en tiempo de respuesta', published: true },
      });
      const id = created.data?.createProject.id as string;
      expect(created.data?.createProject.impact).toBe('-40 % en tiempo de respuesta');
      expect((await anon(`{ project(id: "${id}") { impact } }`)).data?.project.impact).toBe('-40 % en tiempo de respuesta');
      expect((await admin(`mutation ($id: ID!) { updateProject(id: $id, input: { impact: null }) { impact } }`, { id })).data?.updateProject.impact).toBeNull();
      expect(firstError(await admin(`mutation ($id: ID!) { updateProject(id: $id, input: { impact: "${'x'.repeat(201)}" }) { id } }`, { id }))?.extensions.code).toBe('VALIDATION_ERROR');
      await admin(`mutation ($id: ID!) { deleteProject(id: $id) { id } }`, { id });
    });
  });

  describe('caso de estudio del proyecto', () => {
    const KEY = 'projects/123e4567-e89b-42d3-a456-426614174000.png';
    const KEY2 = 'projects/223e4567-e89b-42d3-a456-426614174000.png';
    const create = `mutation ($input: CreateProjectInput!) { createProject(input: $input) { id client role periodStart periodEnd challenge contributions results gallery { imageKey alt caption } } }`;
    const fields = `{ client periodStart periodEnd contributions results gallery { alt } }`;
    const ids: string[] = [];
    const base = (slug: string) => ({ title: slug, slug, shortDescription: 'x' });

    it('un proyecto sin datos nuevos devuelve valores vacíos (compatibilidad con los datos actuales)', async () => {
      const r = await admin(create, { input: { ...base('caso-vacio'), published: true } });
      ids.push(r.data?.createProject.id);
      expect(r.data?.createProject).toMatchObject({ client: null, role: null, periodStart: null, periodEnd: null, challenge: null, contributions: [], results: [], gallery: [] });
    });

    it('guarda ficha, reto, listas y galería ordenada; la galería se reemplaza completa y null borra el periodo', async () => {
      const input = {
        ...base('caso-completo'), published: true, client: 'ACME', role: 'Líder técnico', periodStart: '2026-01-05', periodEnd: '2026-09-30',
        challenge: 'Un reto\ncon dos líneas', contributions: ['A', 'B'], results: ['40 % menos tiempo'],
        gallery: [{ imageKey: KEY, alt: 'Portada', caption: 'Inicio' }, { imageKey: KEY2, alt: 'Detalle' }],
      };
      const r = await admin(create, { input });
      ids.push(r.data?.createProject.id);
      expect(r.data?.createProject).toMatchObject({
        client: 'ACME', periodStart: '2026-01-05', periodEnd: '2026-09-30', contributions: ['A', 'B'],
        gallery: [{ imageKey: KEY, alt: 'Portada', caption: 'Inicio' }, { imageKey: KEY2, alt: 'Detalle', caption: null }],
      });
      const id = r.data?.createProject.id as string;
      const edit = `mutation ($id: ID!, $input: UpdateProjectInput!) { updateProject(id: $id, input: $input) ${fields} }`;
      const swapped = await admin(edit, { id, input: { gallery: [{ imageKey: KEY2, alt: 'Solo esta' }], periodEnd: null } });
      expect(swapped.data?.updateProject).toMatchObject({ client: 'ACME', periodStart: '2026-01-05', periodEnd: null, gallery: [{ alt: 'Solo esta' }] });
    });

    it('lectura pública solo de proyectos publicados', async () => {
      const draft = await admin(create, { input: { ...base('caso-borrador'), client: 'Secreto' } });
      ids.push(draft.data?.createProject.id);
      const seen = (await anon(`{ projects { slug client } }`)).data?.projects as { slug: string }[];
      expect(seen.map((p) => p.slug)).not.toContain('caso-borrador');
      expect((await anon(`{ project(id: "${draft.data?.createProject.id}") { client } }`)).data?.project).toBeNull();
    });

    it('sin sesión no se pueden escribir los campos nuevos', async () => {
      expect(firstError(await anon(`mutation { updateProject(id: "${ids[0]}", input: { client: "x" }) { id } }`))?.extensions.code).toBe('UNAUTHORIZED');
    });

    it('rechaza: clave de otra carpeta, alt vacío, más de 12 imágenes, reto largo y periodo invertido (al crear y al editar)', async () => {
      const bad = async (extra: object, path: string) => {
        const err = firstError(await admin(create, { input: { ...base(`malo-${path}`), ...extra } }));
        expect(err?.extensions, path).toMatchObject({ code: 'VALIDATION_ERROR' });
        expect(JSON.stringify(err?.extensions), path).toContain(path);
      };
      await bad({ gallery: [{ imageKey: 'blogs/123e4567-e89b-42d3-a456-426614174000.png', alt: 'x' }] }, 'imageKey');
      await bad({ gallery: [{ imageKey: KEY, alt: '' }] }, 'alt');
      await bad({ gallery: Array.from({ length: 13 }, () => ({ imageKey: KEY, alt: 'x' })) }, 'gallery');
      await bad({ challenge: 'x'.repeat(3001) }, 'challenge');
      await bad({ periodStart: '2026-06-01', periodEnd: '2026-01-01' }, 'periodEnd');
      // al editar se compara contra lo guardado (aquí solo llega periodEnd)
      const stored = await admin(create, { input: { ...base('con-inicio'), periodStart: '2026-06-01' } });
      ids.push(stored.data?.createProject.id);
      const err = firstError(await admin(`mutation ($id: ID!) { updateProject(id: $id, input: { periodEnd: "2026-01-01" }) { id } }`, { id: stored.data?.createProject.id }));
      expect(err?.extensions).toMatchObject({ code: 'VALIDATION_ERROR', http: { status: 400 } });
    });

    it('limpieza', async () => {
      for (const id of ids) await admin(`mutation ($id: ID!) { deleteProject(id: $id) { id } }`, { id });
    });
  });

  it('una consulta con más de 10 campos en la raíz se rechaza', async () => {
    const fields = Array.from({ length: 11 }, (_, i) => `f${i}: profiles { id }`).join(' ');
    expect(firstError(await anon(`{ ${fields} }`))?.extensions.code).toBe('GRAPHQL_VALIDATION_FAILED');
  });
});
