import axios, { AxiosError } from 'axios';
import type { AttachmentItem, ConversationItem, MessageItem } from '../types';

// Holds JWT solely in JS memory (never localStorage/sessionStorage).
// Persistent reload is backed securely by the server's HttpOnly cookie.
let inMemoryToken: string | null = null;

export function setInMemoryToken(token: string | null): void {
  inMemoryToken = token;
}

export function getInMemoryToken(): string | null {
  return inMemoryToken;
}

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

export function extractApiError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as { error?: string; message?: string } | undefined;
    if (data?.error) return data.error;
    if (data?.message) return data.message;
    if (!err.response) return 'Network error — please check your connection and try again.';
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export interface StreamHandlers {
  onUserMessage?: (payload: { message: MessageItem; conversation: ConversationItem }) => void;
  onStatus?: (statusText: string) => void;
  onDelta?: (delta: string) => void;
  onDone?: (message: MessageItem) => void;
  onError?: (errorText: string, savedMessage?: MessageItem) => void;
}

async function consumeSseResponse(response: Response, handlers: StreamHandlers): Promise<void> {
  if (!response.ok || !response.body) {
    let message = 'Unable to connect to the assistant.';
    try {
      const json = (await response.json()) as { error?: string };
      if (json.error) message = json.error;
    } catch {
      // keep fallback
    }
    throw new Error(message);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const chunks = buffer.split('\n\n');
    buffer = chunks.pop() || '';

    for (const chunk of chunks) {
      const lines = chunk.split('\n');
      let eventName = 'message';
      let dataStr = '';

      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataStr += line.slice(5).trim();
        }
      }

      if (!dataStr) continue;
      try {
        const parsed = JSON.parse(dataStr);
        if (eventName === 'userMessage') {
          handlers.onUserMessage?.(parsed);
        } else if (eventName === 'status') {
          handlers.onStatus?.(parsed.message || '');
        } else if (eventName === 'delta') {
          handlers.onDelta?.(parsed.text || '');
        } else if (eventName === 'done') {
          handlers.onDone?.(parsed.message);
        } else if (eventName === 'error') {
          handlers.onError?.(parsed.error || 'Assistant error', parsed.message);
        }
      } catch {
        // Ignore malformed SSE frame
      }
    }
  }
}

export async function streamChatMessage(
  conversationId: string,
  payload: { content: string; attachments?: AttachmentItem[] },
  handlers: StreamHandlers
): Promise<void> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (inMemoryToken) headers.Authorization = `Bearer ${inMemoryToken}`;

  const response = await fetch(`/api/chat/conversations/${conversationId}/messages/stream`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify(payload),
  });
  await consumeSseResponse(response, handlers);
}

export async function regenerateChatReply(
  conversationId: string,
  handlers: StreamHandlers
): Promise<void> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (inMemoryToken) headers.Authorization = `Bearer ${inMemoryToken}`;

  const response = await fetch(`/api/chat/conversations/${conversationId}/regenerate`, {
    method: 'POST',
    credentials: 'include',
    headers,
  });
  await consumeSseResponse(response, handlers);
}
