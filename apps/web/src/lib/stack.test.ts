import { describe, expect, it } from "vitest";
import { canonicalSkill, canonicalSkills, skillSuggestions } from "./stack";

describe("canonicalSkill", () => {
  it("unifica las variantes de escritura", () => {
    expect(canonicalSkill("react.js")).toBe("React");
    expect(canonicalSkill("typescript")).toBe("TypeScript");
    expect(canonicalSkill("tailwind")).toBe("Tailwind CSS");
    expect(canonicalSkill("nodejs")).toBe("Node.js");
    expect(canonicalSkill("  AWS lambda ")).toBe("AWS Lambda");
  });
  it("un nombre desconocido se respeta", () => {
    expect(canonicalSkill(" Zig ")).toBe("Zig");
  });
});

describe("canonicalSkills", () => {
  it("normaliza, quita repetidos y conserva el orden", () => {
    expect(canonicalSkills(["react.js", "React", "typescript", "Zig", "zig"])).toEqual(["React", "TypeScript", "Zig"]);
  });
});

describe("skillSuggestions", () => {
  it("mezcla canónicos y usados sin repetir", () => {
    const s = skillSuggestions(["react", "Zig"]);
    expect(s.filter((x) => x === "React")).toHaveLength(1);
    expect(s).toContain("Zig");
  });
});
