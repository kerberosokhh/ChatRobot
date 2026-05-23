import { API_BASE_URL, ApiError, getToken, parseErrorMessage } from "./client";
import type { ModelMode, StreamEvent } from "../types/chat";

export interface StreamChatParams {
  conversationId: string;
  message: string;
  modelMode: ModelMode;
  signal?: AbortSignal;
  onEvent: (ev: StreamEvent) => void;
}

function parseSseBlock(block: string): StreamEvent | null {
  let event = "message";
  let data = "";
  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    if (line.startsWith("data:")) data += line.slice(5).trim();
  }
  if (!data) return null;
  try {
    const parsed = JSON.parse(data);
    if (event === "reasoning_delta") {
      return { event: "reasoning_delta", data: parsed };
    }
    if (event === "content_delta") {
      return { event: "content_delta", data: parsed };
    }
    if (event === "done") {
      return { event: "done", data: parsed };
    }
    if (event === "error") {
      return { event: "error", data: parsed };
    }
  } catch {
    return null;
  }
  return null;
}

export async function streamChat({
  conversationId,
  message,
  modelMode,
  signal,
  onEvent,
}: StreamChatParams): Promise<void> {
  const token = getToken();
  if (!token) throw new Error("未登录");

  const res = await fetch(`${API_BASE_URL}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      conversation_id: conversationId,
      message,
      model_mode: modelMode,
    }),
    signal,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(res.status, parseErrorMessage(text));
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error("No response body");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      const ev = parseSseBlock(part.trim());
      if (ev) onEvent(ev);
    }
  }
  if (buffer.trim()) {
    const ev = parseSseBlock(buffer.trim());
    if (ev) onEvent(ev);
  }
}

export async function stopChatStream(conversationId: string): Promise<void> {
  const token = getToken();
  if (!token) throw new Error("未登录");

  const res = await fetch(`${API_BASE_URL}/chat/stop`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ conversation_id: conversationId }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new ApiError(res.status, parseErrorMessage(text));
  }
}
