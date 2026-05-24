import type { ChatMessage } from "../memory/shortTerm";

export interface LlmClientOptions {
  endpoint: string;
  model: string;
  temperature: number;
  maxTokens: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

interface ChatCompletionsRequestBody {
  model: string;
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  temperature: number;
  max_tokens: number;
}

interface ChatCompletionsResponseBody {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }> | null;
    };
  }>;
  error?: {
    message?: string;
  };
}

export class LlmClient {
  private readonly endpoint: string;
  private readonly model: string;
  private readonly temperature: number;
  private readonly maxTokens: number;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  public constructor(options: LlmClientOptions) {
    this.endpoint = options.endpoint.replace(/\/+$/, "");
    this.model = options.model;
    this.temperature = options.temperature;
    this.maxTokens = options.maxTokens;
    this.timeoutMs = options.timeoutMs ?? 120_000;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  public async createChatCompletion(systemPrompt: string, history: ChatMessage[], userMessage: string): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    const requestBody: ChatCompletionsRequestBody = {
      model: this.model,
      messages: [
        { role: "system", content: systemPrompt },
        ...history,
        { role: "user", content: userMessage }
      ],
      temperature: this.temperature,
      max_tokens: this.maxTokens
    };

    try {
      const response = await this.fetchImpl(`${this.endpoint}/chat/completions`, {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      });

      const rawBody = await response.text();
      const data = parseResponseBody(rawBody);

      if (!response.ok) {
        const detail = data?.error?.message ?? (rawBody.trim() || `${response.status} ${response.statusText}`);
        throw new Error(detail);
      }

      const content = extractAssistantContent(data);
      if (!content) {
        throw new Error("LLM response was empty.");
      }

      return content;
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        throw new Error("LLM request timed out after 120 seconds.");
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
}

function parseResponseBody(rawBody: string): ChatCompletionsResponseBody | undefined {
  if (!rawBody.trim()) {
    return undefined;
  }

  try {
    return JSON.parse(rawBody) as ChatCompletionsResponseBody;
  } catch {
    return undefined;
  }
}

function extractAssistantContent(data: ChatCompletionsResponseBody | undefined): string | undefined {
  const content = data?.choices?.[0]?.message?.content;

  if (typeof content === "string") {
    const trimmed = content.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }

  if (Array.isArray(content)) {
    const text = content
      .filter((item) => item.type === "text" && typeof item.text === "string")
      .map((item) => item.text?.trim() ?? "")
      .filter((item) => item.length > 0)
      .join("\n");

    return text.length > 0 ? text : undefined;
  }

  return undefined;
}
