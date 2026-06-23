import {
  MemoryProfile,
  type MemoryType,
} from "../models/memory-profile.model.js";

const TYPE_TO_FIELD = {
  preference: "preferences",
  skill: "skills",
  goal: "goals",
  general: "general",
} as const;

function normalizeMemory(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

export async function getOrCreateMemoryProfile() {
  const existing = await MemoryProfile.findOne();
  if (existing) return existing;

  return MemoryProfile.create({});
}

export type MemoryContextScope = "personalization" | "full";

function memoryItems(
  items: Array<{ text: string }>,
): Array<{ text: string }> {
  return items.map((item) => ({ text: item.text }));
}

export function formatMemoryProfile(
  profile: Awaited<ReturnType<typeof getOrCreateMemoryProfile>>,
  scope: MemoryContextScope = "full",
): string {
  const sections: Array<[string, Array<{ text: string }>]> = [
    ["Preferences", memoryItems(profile.preferences)],
    ["Skills", memoryItems(profile.skills)],
  ];

  if (scope === "full") {
    sections.push(["Goals", memoryItems(profile.goals)]);
  }

  sections.push(["General", memoryItems(profile.general)]);

  const lines: string[] = [];

  for (const [title, items] of sections) {
    lines.push(`${title}:`);
    if (items.length === 0) {
      lines.push("- None stored yet.");
    } else {
      for (const item of items) {
        lines.push(`- ${item.text}`);
      }
    }
    lines.push("");
  }

  return lines.join("\n").trim();
}

export async function getMemoriesContext(
  scope: MemoryContextScope = "full",
): Promise<string> {
  const profile = await getOrCreateMemoryProfile();
  const formatted = formatMemoryProfile(profile, scope);

  const isEmpty =
    profile.preferences.length === 0 &&
    profile.skills.length === 0 &&
    profile.general.length === 0 &&
    (scope === "full" ? profile.goals.length === 0 : true);

  if (isEmpty) {
    return "No memories stored yet.";
  }

  return formatted;
}

/** Full profile including goals — for dedup during extraction, not agent context. */
export async function getAllMemoriesContext(): Promise<string> {
  return getMemoriesContext("full");
}

/** Preferences, skills, and general facts — excludes past plan topics stored as goals. */
export async function getPersonalizationMemoryContext(): Promise<string> {
  return getMemoriesContext("personalization");
}

export function getAllMemoryTexts(
  profile: Awaited<ReturnType<typeof getOrCreateMemoryProfile>>,
): string[] {
  return [
    ...profile.preferences,
    ...profile.skills,
    ...profile.goals,
    ...profile.general,
  ].map((item) => item.text);
}

export async function addMemories(
  items: Array<{ text: string; type?: MemoryType }>,
): Promise<number> {
  if (items.length === 0) return 0;

  const profile = await getOrCreateMemoryProfile();
  const existingTexts = getAllMemoryTexts(profile).map(normalizeMemory);
  let savedCount = 0;

  for (const item of items) {
    const text = item.text.trim();
    if (!text) continue;

    const normalized = normalizeMemory(text);
    if (existingTexts.includes(normalized)) continue;

    const field = TYPE_TO_FIELD[item.type || "general"];
    profile[field].push({ text, createdAt: new Date() });
    existingTexts.push(normalized);
    savedCount += 1;
  }

  if (savedCount > 0) {
    await profile.save();
  }

  return savedCount;
}
