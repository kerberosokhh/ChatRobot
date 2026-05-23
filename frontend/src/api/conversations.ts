import { apiFetch } from "./client";
import type { Conversation, Message, ModelInfo, ModelMode } from "../types/chat";

interface ApiMessage {
  id: string;
  role: string;
  content: string;
  reasoning_content?: string | null;
  model?: string | null;
  created_at: string;
}

interface ApiConversation {
  id: string;
  title: string;
  model_mode: ModelMode;
  model: string;
  created_at: string;
  updated_at: string;
  messages?: ApiMessage[];
}

function mapMessage(m: ApiMessage): Message {
  return {
    id: m.id,
    role: m.role as Message["role"],
    content: m.content,
    reasoning_content: m.reasoning_content,
    model: m.model ?? undefined,
    createdAt: m.created_at,
    status: "done",
  };
}

function mapConversation(c: ApiConversation, withMessages = false): Conversation {
  return {
    id: c.id,
    title: c.title,
    modelMode: c.model_mode,
    model: c.model,
    updatedAt: c.updated_at,
    messages: withMessages && c.messages ? c.messages.map(mapMessage) : [],
  };
}

export async function fetchConversations(): Promise<Conversation[]> {
  const list = await apiFetch<ApiConversation[]>("/conversations");
  return list.map((c) => mapConversation(c));
}

export async function fetchConversation(id: string): Promise<Conversation> {
  const c = await apiFetch<ApiConversation>(`/conversations/${id}`);
  return mapConversation(c, true);
}

export async function createConversationApi(
  modelMode: ModelMode
): Promise<Conversation> {
  const c = await apiFetch<ApiConversation>("/conversations", {
    method: "POST",
    body: JSON.stringify({ model_mode: modelMode }),
  });
  return mapConversation(c, true);
}

export async function deleteConversationApi(id: string): Promise<void> {
  await apiFetch<void>(`/conversations/${id}`, { method: "DELETE" });
}

export async function fetchModels(): Promise<ModelInfo[]> {
  const data = await apiFetch<{ models: ModelInfo[] }>("/models");
  return data.models;
}
