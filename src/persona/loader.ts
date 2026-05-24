import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";

export interface PersonaCore {
  name: string;
  identity: string;
  personality: string[];
  language_principles: string[];
  meta_cognition: string[];
  relationship_with_owner: string;
  behavior_floor: string[];
}

export interface PersonaDefinition {
  core: PersonaCore;
  output_style: string[];
}

function assertString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Persona field "${fieldName}" must be a non-empty string.`);
  }

  return value;
}

function assertStringArray(value: unknown, fieldName: string): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new Error(`Persona field "${fieldName}" must be a non-empty string array.`);
  }

  const items = value.map((item, index) => assertString(item, `${fieldName}[${index}]`));
  return items;
}

export async function loadPersona(personaPath = path.resolve(process.cwd(), "config/persona.yaml")): Promise<PersonaDefinition> {
  let source: string;

  try {
    source = await readFile(personaPath, "utf8");
  } catch (error) {
    if (isMissingFileError(error)) {
      throw new Error([
        `Persona file not found: ${personaPath}`,
        "Create config/persona.yaml from config/persona.yaml.example before starting the bot."
      ].join("\n"));
    }

    throw error;
  }

  const parsed = parse(source) as Record<string, unknown>;

  const core = parsed.core as Record<string, unknown> | undefined;
  if (!core) {
    throw new Error('Persona file is missing required root field "core".');
  }

  return {
    core: {
      name: assertString(core.name, "core.name"),
      identity: assertString(core.identity, "core.identity"),
      personality: assertStringArray(core.personality, "core.personality"),
      language_principles: assertStringArray(core.language_principles, "core.language_principles"),
      meta_cognition: assertStringArray(core.meta_cognition, "core.meta_cognition"),
      relationship_with_owner: assertString(core.relationship_with_owner, "core.relationship_with_owner"),
      behavior_floor: assertStringArray(core.behavior_floor, "core.behavior_floor")
    },
    output_style: assertStringArray(parsed.output_style, "output_style")
  };
}

function isMissingFileError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}
