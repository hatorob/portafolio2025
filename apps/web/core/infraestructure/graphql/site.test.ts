import { readFileSync } from "node:fs";
import { buildSchema, getNamedType, parse, validate, type GraphQLInputObjectType, type GraphQLObjectType } from "graphql";
import { describe, expect, it } from "vitest";
import { SITE_SECTION_KEYS } from "../../domain/entities";
import { SiteGraphqlRepository } from "../repositories/SiteGraphqlRepository";
import { SiteMockRepository } from "../repositories/SiteMockRepository";
import { SkillGroupGraphqlRepository } from "../repositories/SkillGroupGraphqlRepository";
import { SkillGroupMockRepository } from "../repositories/SkillGroupMockRepository";
import type { GraphqlRequest } from "./client";
import { documentsFor, SERVER_FIELDS } from "./documents";
import { skillGroupConfig } from "./entities";
import { SITE_INPUT_FIELDS, SITE_SECTION_FIELDS, SITE_STAT_FIELDS, siteDocuments } from "./site";

// Igual que contract.test.ts: lo que pide y envía el frontend se comprueba contra apps/api/schema.graphql.
const schema = buildSchema(readFileSync(new URL("../../../../api/schema.graphql", import.meta.url), "utf8"));
const keys = (type: { getFields(): Record<string, unknown> }) => Object.keys(type.getFields()).sort();
const input = (name: string) => schema.getType(name) as GraphQLInputObjectType;
const output = (name: string) => schema.getType(name) as GraphQLObjectType;

const fake = (data: unknown) => {
  const sent: { query: string; variables?: Record<string, unknown> }[] = [];
  const request = (async (query: string, variables?: Record<string, unknown>) => (sent.push({ query, variables }), data)) as GraphqlRequest;
  return { request, sent };
};

describe("contrato de SiteContent", () => {
  it("las consultas son válidas contra el esquema", () => {
    for (const [name, doc] of Object.entries(siteDocuments)) expect(validate(schema, parse(doc)).map((e) => e.message), name).toEqual([]);
  });

  it("se envían y se piden exactamente los campos de la API", () => {
    expect(keys(input("UpdateSiteContentInput"))).toEqual([...SITE_INPUT_FIELDS].sort());
    expect(keys(output("SiteContent"))).toEqual([...SERVER_FIELDS, ...SITE_INPUT_FIELDS].sort());
  });

  it("las secciones y las cifras tienen los mismos subcampos en lectura y en escritura", () => {
    const section = (t: GraphQLObjectType | GraphQLInputObjectType, key: string) => getNamedType(t.getFields()[key]!.type) as GraphQLObjectType;
    expect(keys(output("SiteSections"))).toEqual([...SITE_SECTION_KEYS].sort());
    expect(keys(input("SiteSectionsInput"))).toEqual([...SITE_SECTION_KEYS].sort());
    expect(keys(output("SiteSection"))).toEqual([...SITE_SECTION_FIELDS].sort());
    expect(keys(input("SiteSectionInput"))).toEqual([...SITE_SECTION_FIELDS].sort());
    expect(keys(output("SiteStat"))).toEqual([...SITE_STAT_FIELDS].sort());
    expect(keys(input("SiteStatInput"))).toEqual([...SITE_STAT_FIELDS].sort());
    expect(section(output("SiteContent"), "sections").name).toBe("SiteSections");
  });
});

describe("contrato de SkillGroup", () => {
  it("las consultas y mutaciones (salvo la de un solo grupo, que no existe) son válidas", () => {
    const docs: Record<string, string> = { ...documentsFor(skillGroupConfig) };
    delete docs.one;
    for (const [name, doc] of Object.entries(docs)) expect(validate(schema, parse(doc)).map((e) => e.message), name).toEqual([]);
    expect(schema.getQueryType()!.getFields().skillGroup).toBeUndefined();
  });

  it("se envían y se piden exactamente los campos de la API", () => {
    expect(keys(input("CreateSkillGroupInput"))).toEqual([...skillGroupConfig.inputFields].sort());
    expect(keys(input("UpdateSkillGroupInput"))).toEqual([...skillGroupConfig.inputFields].sort());
    expect(keys(output("SkillGroup"))).toEqual([...SERVER_FIELDS, ...skillGroupConfig.inputFields].sort());
  });
});

describe("repositorios del sitio", () => {
  it("SiteGraphqlRepository.update envía solo los campos que la API admite y sin undefined", async () => {
    const { request, sent } = fake({ updateSiteContent: { id: 1 } });
    await new SiteGraphqlRepository(request).update({ heroKicker: "Hola", accent: undefined, id: 1, createdAt: "x" } as never);
    expect(sent[0]!.variables).toEqual({ input: { heroKicker: "Hola" } });
  });

  it("SkillGroupGraphqlRepository lee la lista y envía solo los campos del input", async () => {
    const list = fake({ skillGroups: [{ id: "g" }] });
    expect(await new SkillGroupGraphqlRepository(list.request).getAll()).toEqual([{ id: "g" }]);
    const create = fake({ createSkillGroup: { id: "g" } });
    await new SkillGroupGraphqlRepository(create.request).create({ name: "A", order: 1, items: [], id: "x" } as never);
    expect(create.sent[0]!.variables).toEqual({ input: { name: "A", order: 1, items: [] } });
  });
});

describe("repositorios de ejemplo (sin API)", () => {
  it("el sitio se edita en memoria sin tocar lo que no se envía", async () => {
    const repo = new SiteMockRepository();
    const before = await repo.get();
    const after = await repo.update({ heroKicker: "Otro" });
    expect(after.heroKicker).toBe("Otro");
    expect(after.heroIntro).toBe(before.heroIntro);
    expect((await repo.get()).heroKicker).toBe("Otro");
  });

  it("los grupos salen ordenados por order", async () => {
    const repo = new SkillGroupMockRepository();
    const created = await repo.create({ name: "Primero", order: -1, items: [] });
    expect((await repo.getAll())[0]!.id).toBe(created.id);
  });
});
