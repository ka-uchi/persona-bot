import dotenv from "dotenv";

dotenv.config();

function readRequiredString(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function readNumber(name: string, fallback: number): number {
  const rawValue = process.env[name];
  if (!rawValue) {
    return fallback;
  }

  const value = Number(rawValue);
  if (Number.isNaN(value)) {
    throw new Error(`Environment variable ${name} must be a number.`);
  }

  return value;
}

export interface AppConfig {
  discordToken: string;
  ownerDiscordId: string;
  llmEndpoint: string;
  llmModel: string;
  llmTemperature: number;
  llmMaxTokens: number;
  shortTermMemoryLimit: number;
  shortTermMemoryTtlMinutes: number;
}

export function loadConfig(): AppConfig {
  const llmEndpoint = readRequiredString("LLM_ENDPOINT").replace(/\/+$/, "");
  const shortTermMemoryLimit = readNumber("SHORT_TERM_MEMORY_LIMIT", 60);
  const shortTermMemoryTtlMinutes = readNumber("SHORT_TERM_MEMORY_TTL_MINUTES", 120);

  if (shortTermMemoryLimit <= 0) {
    throw new Error("SHORT_TERM_MEMORY_LIMIT must be greater than 0.");
  }

  if (shortTermMemoryTtlMinutes <= 0) {
    throw new Error("SHORT_TERM_MEMORY_TTL_MINUTES must be greater than 0.");
  }

  return {
    discordToken: readRequiredString("DISCORD_TOKEN"),
    ownerDiscordId: readRequiredString("OWNER_DISCORD_ID"),
    llmEndpoint,
    llmModel: readRequiredString("LLM_MODEL"),
    llmTemperature: readNumber("LLM_TEMPERATURE", 0.8),
    llmMaxTokens: readNumber("LLM_MAX_TOKENS", 1024),
    shortTermMemoryLimit,
    shortTermMemoryTtlMinutes
  };
}
