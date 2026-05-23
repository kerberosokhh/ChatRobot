export type ModelMode = "chat" | "reasoner";

export interface ModelInfo {
  id: string;
  label: string;
  mode: ModelMode;
}

export type MessageRole = "user" | "assistant" | "system";

export type MessageStatus = "pending" | "streaming" | "done" | "error";

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  reasoning_content?: string | null;
  model?: string;
  createdAt: string;
  status?: MessageStatus;
}

export interface Conversation {
  id: string;
  title: string;
  modelMode: ModelMode;
  model: string;
  updatedAt: string;
  messages: Message[];
}

export type StreamEvent =
  | { event: "reasoning_delta"; data: { content: string } }
  | { event: "content_delta"; data: { content: string } }
  | { event: "done"; data: { message_id: string; reasoning_content?: string } }
  | { event: "error"; data: { code: string; message: string } };

export interface ChatRequest {
  conversationId: string;
  message: string;
  modelMode: ModelMode;
}

export const MOCK_MODELS: ModelInfo[] = [
  { id: "deepseek-chat", label: "DeepSeek 对话", mode: "chat" },
  { id: "deepseek-reasoner", label: "DeepSeek 推理", mode: "reasoner" },
];
