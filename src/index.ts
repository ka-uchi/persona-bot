import { Client, GatewayIntentBits, Partials } from "discord.js";
import { loadConfig } from "./config";
import { handleMessageCreate } from "./handlers/message";
import { LlmClient } from "./llm/client";
import { InMemoryShortTermMemory } from "./memory/shortTerm";
import { loadPersona } from "./persona/loader";
import { buildSystemPrompt } from "./persona/prompt";

async function main(): Promise<void> {
  const config = loadConfig();
  const persona = await loadPersona();
  const systemPrompt = buildSystemPrompt(persona);

  const memory = new InMemoryShortTermMemory({
    maxMessages: config.shortTermMemoryLimit,
    ttlMs: config.shortTermMemoryTtlMinutes * 60_000
  });

  const llmClient = new LlmClient({
    endpoint: config.llmEndpoint,
    model: config.llmModel,
    temperature: config.llmTemperature,
    maxTokens: config.llmMaxTokens
  });

  const client = new Client({
    intents: [
      GatewayIntentBits.DirectMessages,
      GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel]
  });

  client.once("clientReady", () => {
    console.log(`persona-bot logged in as ${client.user?.tag ?? "unknown-user"}`);
  });

  client.on("messageCreate", async (message) => {
    await handleMessageCreate(message, {
      config,
      systemPrompt,
      memory,
      llmClient
    });
  });

  client.on("error", (error) => {
    console.error("Discord client error:", error);
  });

  await client.login(config.discordToken);
}

main().catch((error: unknown) => {
  console.error("Failed to start persona-bot:", error);
  process.exitCode = 1;
});
