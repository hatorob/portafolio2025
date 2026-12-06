import { describe, expect, it } from "vitest";
import { ApiError } from "../../domain/errors";
import { ExperienceGraphqlRepository } from "../repositories/ExperienceGraphqlRepository";
import { ProfileGraphqlRepository } from "../repositories/ProfileGraphqlRepository";
import { ProjectGraphqlRepository } from "../repositories/ProjectGraphqlRepository";
import type { GraphqlRequest } from "./client";
import { projectConfig } from "./entities";
import { toInput } from "./GraphqlRepository";

type Sent = { query: string; variables?: Record<string, unknown> };

/** Un `request` falso que registra lo enviado y responde con `data`. */
const fake = (data: unknown) => {
  const sent: Sent[] = [];
  const request = (async (query: string, variables?: Record<string, unknown>) => (sent.push({ query, variables }), data)) as GraphqlRequest;
  return { request, sent };
};

const projectRow = { id: "p1", title: "T", slug: "t", shortDescription: "s", skills: [], featured: false, published: true, priority: 0, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };

describe("toInput", () => {
  it("descarta lo que la API no admite (id, fechas del servidor, campos desconocidos) y los undefined", () => {
    const input = toInput({ id: "x", createdAt: "x", updatedAt: "x", extra: 1, title: "T", slug: "t", demoUrl: undefined, priority: 0, featured: false }, projectConfig);
    expect(input).toEqual({ title: "T", slug: "t", priority: 0, featured: false });
  });

  it('"" se envía como null solo en los campos que lo piden; en los demás se respeta', () => {
    const input = toInput({ title: "", demoUrl: "", repoUrl: "", imageKey: "", type: "", publishedAt: "" }, projectConfig);
    expect(input).toEqual({ title: "", demoUrl: null, repoUrl: null, imageKey: null, type: null, publishedAt: null });
  });

  it("null explícito se conserva (así se borra un valor) y false/0 no se confunden con vacío", () => {
    expect(toInput({ imageKey: null, featured: false, priority: 0 }, projectConfig)).toEqual({ imageKey: null, featured: false, priority: 0 });
  });
});

describe("repositorio de proyectos", () => {
  it("getAll envía las opciones tal cual y devuelve las filas", async () => {
    const { request, sent } = fake({ projects: [projectRow] });
    const options = { filter: { published: true, skills: ["react"] }, orderBy: { field: "priority" as const, direction: "desc" as const }, limit: 5, offset: 10 };
    expect(await new ProjectGraphqlRepository(request).getAll(options)).toEqual([projectRow]);
    expect(sent[0]!.variables).toEqual({ options });
    expect(sent[0]!.query).toContain("projects(options: $options)");
  });

  it("getAll sin opciones no envía variables", async () => {
    const { request, sent } = fake({ projects: [] });
    await new ProjectGraphqlRepository(request).getAll();
    expect(sent[0]!.variables).toEqual({ options: undefined });
  });

  it("getById devuelve null si no existe (o es un borrador y no eres admin)", async () => {
    expect(await new ProjectGraphqlRepository(fake({ project: null }).request).getById("x")).toBeNull();
    expect(await new ProjectGraphqlRepository(fake({ project: projectRow }).request).getById("p1")).toEqual(projectRow);
  });

  it("create y update envían solo los campos permitidos", async () => {
    const { request, sent } = fake({ createProject: projectRow, updateProject: projectRow });
    const repo = new ProjectGraphqlRepository(request);
    await repo.create({ title: "T", slug: "t", shortDescription: "s", skills: [], featured: false, published: false, priority: 0, demoUrl: "" } as never);
    expect(sent[0]!.variables).toEqual({ input: { title: "T", slug: "t", shortDescription: "s", skills: [], featured: false, published: false, priority: 0, demoUrl: null } });
    // Un formulario de edición suele mandar la entidad completa.
    await repo.update("p1", { ...projectRow, title: "Nuevo" } as never);
    expect(sent[1]!.variables).toMatchObject({ id: "p1", input: { title: "Nuevo" } });
    expect(sent[1]!.variables!.input).not.toHaveProperty("id");
    expect(sent[1]!.variables!.input).not.toHaveProperty("createdAt");
  });

  it("delete pide la mutación con el id", async () => {
    const { request, sent } = fake({ deleteProject: { id: "p1" } });
    await new ProjectGraphqlRepository(request).delete("p1");
    expect(sent[0]).toMatchObject({ query: expect.stringContaining("deleteProject"), variables: { id: "p1" } });
  });

  it("los errores de la API llegan tal cual (código, estado y detalles)", async () => {
    const request = (async () => {
      throw new ApiError("CONFLICT", "El registro ya existe", 409);
    }) as unknown as GraphqlRequest;
    await expect(new ProjectGraphqlRepository(request).create({} as never)).rejects.toMatchObject({ code: "CONFLICT", status: 409 });
  });
});

describe("caso de estudio del proyecto", () => {
  it("la galería se envía como lista de objetos con solo los subcampos de la API y el periodo vacío como null", () => {
    const input = toInput(
      {
        title: "x", periodStart: "2026-01-05", periodEnd: "", client: "",
        gallery: [{ imageKey: "projects/a.png", alt: "Portada", caption: null, extra: "no" }, { imageKey: "projects/b.png", alt: "Detalle" }],
      },
      projectConfig,
    );
    expect(input).toEqual({
      title: "x", periodStart: "2026-01-05", periodEnd: null, client: null,
      gallery: [{ imageKey: "projects/a.png", alt: "Portada", caption: null }, { imageKey: "projects/b.png", alt: "Detalle" }],
    });
  });
  it("sin enviar la galería no se toca (editar un proyecto desde el formulario actual no la borra)", () => {
    expect(toInput({ title: "x" }, projectConfig)).toEqual({ title: "x" });
  });
});

describe("repositorio de experiencias", () => {
  it("las fechas son texto AAAA-MM-DD y dateEnd vacío se envía como null (trabajo actual)", async () => {
    const { request, sent } = fake({ createExperience: { id: "e1", dateInit: "2024-01-01", dateEnd: null } });
    await new ExperienceGraphqlRepository(request).create({ company: "A", role: "B", dateInit: "2024-01-01", dateEnd: "", current: true, skills: [], responsibilities: [] } as never);
    expect(sent[0]!.variables).toMatchObject({ input: { dateInit: "2024-01-01", dateEnd: null, current: true } });
  });
});

describe("repositorio de perfil", () => {
  const profileRow = { id: "f1", fullName: "Ada", role: "Dev", skills: [], createdAt: "x", updatedAt: "x" };

  it("la lista no recibe argumentos", async () => {
    const { request, sent } = fake({ profiles: [{ ...profileRow, mediaSocial: null }] });
    await new ProfileGraphqlRepository(request).getAll();
    expect(sent[0]!.variables).toBeUndefined();
    expect(sent[0]!.query).not.toContain("$options");
  });

  it("las redes sin valor (null en la API) quedan ausentes en el dominio; sin redes, null", async () => {
    const withSocial = fake({ profiles: [{ ...profileRow, mediaSocial: { github: "https://github.com/ada", linkedin: null, portfolio: null, facebook: null, instagram: null } }] });
    expect((await new ProfileGraphqlRepository(withSocial.request).getAll())[0]!.mediaSocial).toEqual({ github: "https://github.com/ada" });
    const without = fake({ profiles: [{ ...profileRow, mediaSocial: null }] });
    expect((await new ProfileGraphqlRepository(without.request).getAll())[0]!.mediaSocial).toBeNull();
  });

  it("mediaSocial se envía solo con sus 5 campos; las redes vacías se respetan como cadena vacía (la API las admite)", async () => {
    const { request, sent } = fake({ updateProfile: { ...profileRow, mediaSocial: null } });
    await new ProfileGraphqlRepository(request).update("f1", { mediaSocial: { github: "https://github.com/ada", linkedin: "", intruso: "x" }, bio: "" } as never);
    expect(sent[0]!.variables).toEqual({ id: "f1", input: { mediaSocial: { github: "https://github.com/ada", linkedin: "" }, bio: null } });
  });

  it("mediaSocial: null borra las redes", async () => {
    const { request, sent } = fake({ updateProfile: { ...profileRow, mediaSocial: null } });
    await new ProfileGraphqlRepository(request).update("f1", { mediaSocial: null });
    expect(sent[0]!.variables).toEqual({ id: "f1", input: { mediaSocial: null } });
  });
});
