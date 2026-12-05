import { readFileSync } from "node:fs";
import { buildSchema, getNamedType, parse, validate, type GraphQLInputObjectType, type GraphQLObjectType } from "graphql";
import { describe, expect, it } from "vitest";
import { documentsFor, lowerFirst, selectionOf, SERVER_FIELDS } from "./documents";
import { blogConfig, experienceConfig, profileConfig, projectConfig, type EntityConfig } from "./entities";

// El contrato de la API es apps/api/schema.graphql (la API tiene un test que falla si deja de coincidir con sus resolvers,
// y otro que comprueba que sus inputs tienen los mismos campos que los esquemas Zod). Aquí se comprueba que el frontend
// pide y envía exactamente lo que ese contrato admite, sin necesitar la API ni una base de datos.
const schema = buildSchema(readFileSync(new URL("../../../../api/schema.graphql", import.meta.url), "utf8"));

const input = (name: string) => schema.getType(name) as GraphQLInputObjectType;
const output = (name: string) => schema.getType(name) as GraphQLObjectType;
const keys = (type: { getFields(): Record<string, unknown> }) => Object.keys(type.getFields()).sort();

const configs: [string, EntityConfig<unknown>][] = [
  ["Project", projectConfig],
  ["Blog", blogConfig],
  ["Experience", experienceConfig],
  ["Profile", profileConfig],
];

describe.each(configs)("contrato de %s", (entity, config) => {
  it("todas las consultas y mutaciones son válidas contra el esquema", () => {
    for (const [name, doc] of Object.entries(documentsFor(config))) {
      const errors = validate(schema, parse(doc)).map((e) => e.message);
      expect(errors, `documento "${name}"`).toEqual([]);
    }
  });

  it("los campos que se envían son exactamente los del input de crear y de editar", () => {
    expect(keys(input(`Create${entity}Input`))).toEqual([...config.inputFields].sort());
    expect(keys(input(`Update${entity}Input`))).toEqual([...config.inputFields].sort());
  });

  it("se piden todos los campos del tipo (si la API añade uno, el frontend lo sabrá)", () => {
    expect(keys(output(entity))).toEqual([...SERVER_FIELDS, ...config.inputFields].sort());
    expect(selectionOf(config)).toContain("id");
  });

  it("los campos nullable existen en el input", () => {
    for (const field of config.nullable) expect(config.inputFields).toContain(field);
  });

  it("los subcampos de los objetos coinciden en lectura y en escritura", () => {
    for (const [field, subfields] of Object.entries(config.objectFields ?? {})) {
      const read = getNamedType(output(entity).getFields()[field]!.type) as GraphQLObjectType;
      const write = getNamedType(input(`Create${entity}Input`).getFields()[field]!.type) as GraphQLInputObjectType;
      expect(keys(read)).toEqual([...subfields].sort());
      expect(keys(write)).toEqual([...subfields].sort());
    }
  });

  it("la lista recibe el argumento options del tipo configurado, o ninguno", () => {
    const args = (schema.getQueryType()!.getFields()[config.plural]!.args).map((a) => `${a.name}:${String(a.type)}`);
    expect(args).toEqual(config.listOptionsType ? [`options:${config.listOptionsType}`] : []);
    expect(schema.getQueryType()!.getFields()[lowerFirst(entity)]).toBeDefined();
  });
});

describe("opciones de lectura", () => {
  it("los campos de orden y de filtro del dominio existen en el esquema", () => {
    const sortFields = (type: string) => (schema.getType(type) as unknown as { getValues(): { name: string }[] }).getValues().map((v) => v.name).sort();
    expect(sortFields("ProjectSortField")).toEqual(["createdAt", "priority", "publishedAt", "title"]);
    expect(sortFields("BlogSortField")).toEqual(["createdAt", "publishedAt", "title"]);
    expect(sortFields("ExperienceSortField")).toEqual(["createdAt", "dateEnd", "dateInit"]);
    expect(keys(input("ProjectFilter"))).toEqual(["featured", "published", "search", "skills", "slug", "type"]);
    expect(keys(input("BlogFilter"))).toEqual(["published", "search", "skills", "slug"]);
    expect(keys(input("ExperienceFilter"))).toEqual(["current"]);
  });
});
