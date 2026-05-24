import { ChannelType, type Message } from "discord.js";
import type { AppConfig } from "../config";
import type { LlmClient } from "../llm/client";
import type { ConversationContextProvider } from "../memory/shortTerm";

export interface MessageHandlerDependencies {
  config: AppConfig;
  systemPrompt: string;
  memory: ConversationContextProvider;
  llmClient: LlmClient;
}

const DISCORD_MESSAGE_LIMIT = 2_000;
const TYPING_INTERVAL_MS = 8_000;
const userMessageQueues = new Map<string, Promise<void>>();

export async function handleMessageCreate(message: Message, dependencies: MessageHandlerDependencies): Promise<void> {
  if (message.author.bot) {
    return;
  }

  if (message.channel.type !== ChannelType.DM) {
    return;
  }

  if (message.author.id !== dependencies.config.ownerDiscordId) {
    return;
  }

  const userMessage = message.content.trim();
  if (!userMessage) {
    return;
  }

  await enqueueForUser(message.author.id, async () => {
    let stopTyping: (() => void) | undefined;
    const dmChannel = await message.author.createDM();

    try {
      stopTyping = startTypingIndicator(dmChannel);

      const history = dependencies.memory.getContext(message.author.id);
      const reply = await dependencies.llmClient.createChatCompletion(
        dependencies.systemPrompt,
        history,
        userMessage
      );

      dependencies.memory.append(message.author.id, { role: "user", content: userMessage });
      dependencies.memory.append(message.author.id, { role: "assistant", content: reply });

      for (const chunk of splitMessage(reply, DISCORD_MESSAGE_LIMIT)) {
        await dmChannel.send(chunk);
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Unknown error";
      await dmChannel.send(`⚠️ エラーが発生しました(${detail})`);
    } finally {
      stopTyping?.();
    }
  });
}

function splitMessage(content: string, maxLength: number): string[] {
  if (content.length <= maxLength) {
    return [content];
  }

  const chunks: string[] = [];
  let remaining = content;

  while (remaining.length > maxLength) {
    const slice = remaining.slice(0, maxLength);
    const splitIndex = Math.max(slice.lastIndexOf("\n"), slice.lastIndexOf(" "));
    const boundary = splitIndex > 0 ? splitIndex : maxLength;

    chunks.push(remaining.slice(0, boundary).trim());
    remaining = remaining.slice(boundary).trimStart();
  }

  if (remaining.length > 0) {
    chunks.push(remaining);
  }

  return chunks;
}

async function enqueueForUser(userId: string, task: () => Promise<void>): Promise<void> {
  const previous = userMessageQueues.get(userId) ?? Promise.resolve();
  const current = previous.catch(() => undefined).then(task);
  userMessageQueues.set(userId, current);

  try {
    await current;
  } finally {
    if (userMessageQueues.get(userId) === current) {
      userMessageQueues.delete(userId);
    }
  }
}

function startTypingIndicator(channel: Awaited<ReturnType<Message["author"]["createDM"]>>): () => void {
  let active = true;

  void keepTyping(channel);

  const interval = setInterval(() => {
    void keepTyping(channel);
  }, TYPING_INTERVAL_MS);

  return () => {
    active = false;
    clearInterval(interval);
  };

  async function keepTyping(targetChannel: Awaited<ReturnType<Message["author"]["createDM"]>>): Promise<void> {
    if (!active) {
      return;
    }

    try {
      await targetChannel.sendTyping();
    } catch {
      active = false;
      clearInterval(interval);
    }
  }
}
