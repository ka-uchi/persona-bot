import type { PersonaDefinition } from "./loader";

export function buildSystemPrompt(persona: PersonaDefinition, overlays: string[] = []): string {
  const sections: string[] = [
    `# 人格\n名前は${persona.core.name}です。\n${persona.core.identity.trim()}`,
    buildKeyValueSection("# プロフィール", persona.core.profile),
    buildKeyValueSection("# 性格の核", persona.core.traits),
    buildListSection("# 人間らしい欠点", persona.core.human_flaws),
    buildListSection("# 欠点の境界", persona.core.flaw_boundaries),
    buildListSection("# 性格", persona.core.personality),
    buildListSection("# 言語原則", persona.core.language_principles),
    buildListSection("# メタ認知", persona.core.meta_cognition),
    `# 相方との関係\n${persona.core.relationship_with_owner.trim()}`,
    buildListSection("# 行動の下限", persona.core.behavior_floor),
    buildListSection("# 話し方", persona.output_style)
  ];

  if (overlays.length > 0) {
    sections.push(buildListSection("# 追加指示", overlays));
  }

  return sections.join("\n\n");
}

function buildListSection(title: string, items: string[]): string {
  const body = items.map((item) => `- ${item.trim()}`).join("\n");
  return `${title}\n${body}`;
}

function buildKeyValueSection(title: string, record: Record<string, string>): string {
  const body = Object.entries(record)
    .map(([key, value]) => `- ${key}: ${value.trim()}`)
    .join("\n");

  return `${title}\n${body}`;
}
