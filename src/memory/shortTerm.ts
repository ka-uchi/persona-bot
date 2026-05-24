export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ConversationContextProvider {
  getContext(userId: string): ChatMessage[];
  append(userId: string, message: ChatMessage): void;
  clear(userId: string): void;
}

interface MemoryEntry {
  messages: ChatMessage[];
  lastUpdatedAt: number;
}

export interface ShortTermMemoryOptions {
  maxMessages: number;
  ttlMs: number;
  now?: () => number;
}

export class InMemoryShortTermMemory implements ConversationContextProvider {
  private readonly entries = new Map<string, MemoryEntry>();
  private readonly maxMessages: number;
  private readonly ttlMs: number;
  private readonly now: () => number;

  public constructor(options: ShortTermMemoryOptions) {
    this.maxMessages = options.maxMessages;
    this.ttlMs = options.ttlMs;
    this.now = options.now ?? Date.now;
  }

  public getContext(userId: string): ChatMessage[] {
    this.pruneExpired(userId);
    const entry = this.entries.get(userId);
    return entry ? [...entry.messages] : [];
  }

  public append(userId: string, message: ChatMessage): void {
    this.pruneExpired(userId);

    const existing = this.entries.get(userId);
    const messages = existing ? [...existing.messages, message] : [message];
    const trimmedMessages = messages.slice(-this.maxMessages);

    this.entries.set(userId, {
      messages: trimmedMessages,
      lastUpdatedAt: this.now()
    });
  }

  public clear(userId: string): void {
    this.entries.delete(userId);
  }

  private pruneExpired(userId: string): void {
    const entry = this.entries.get(userId);
    if (!entry) {
      return;
    }

    if (this.now() - entry.lastUpdatedAt > this.ttlMs) {
      this.entries.delete(userId);
    }
  }
}
