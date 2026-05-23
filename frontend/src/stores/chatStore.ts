import { create } from "zustand";
import { ApiError } from "../api/client";
import { stopChatStream, streamChat } from "../api/chatStream";
import {
  createConversationApi,
  deleteConversationApi,
  fetchConversation,
  fetchConversations,
  fetchModels,
} from "../api/conversations";
import { toastError } from "./toastStore";
import type { Conversation, Message, ModelMode, ModelInfo } from "../types/chat";

function newId() {
  return crypto.randomUUID();
}

interface ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  modelMode: ModelMode;
  models: ModelInfo[];
  isStreaming: boolean;
  streamError: string | null;
  abortController: AbortController | null;
  initialized: boolean;

  bootstrap: () => Promise<void>;
  createConversation: () => Promise<string>;
  selectConversation: (id: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  setModelMode: (mode: ModelMode) => void;
  sendMessage: (content: string) => Promise<void>;
  stopStreaming: () => Promise<void>;
  clearStreamError: () => void;
  reset: () => void;
}

function patchAssistant(
  conv: Conversation,
  assistantId: string,
  patch: Partial<Message>
): Conversation {
  return {
    ...conv,
    messages: conv.messages.map((m) =>
      m.id === assistantId ? { ...m, ...patch } : m
    ),
    updatedAt: new Date().toISOString(),
  };
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  modelMode: "chat",
  models: [],
  isStreaming: false,
  streamError: null,
  abortController: null,
  initialized: false,

  reset: () =>
    set({
      conversations: [],
      activeConversationId: null,
      initialized: false,
    }),

  bootstrap: async () => {
    try {
      const [conversations, models] = await Promise.all([
        fetchConversations(),
        fetchModels(),
      ]);
      set({
        conversations,
        models,
        activeConversationId: conversations[0]?.id ?? null,
        modelMode: conversations[0]?.modelMode ?? "chat",
        initialized: true,
      });
      const activeId = conversations[0]?.id;
      if (activeId) {
        const full = await fetchConversation(activeId);
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === activeId ? full : c
          ),
        }));
      }
    } catch (e) {
      toastError(e instanceof ApiError ? e.message : "加载会话失败");
      set({ initialized: true });
    }
  },

  createConversation: async () => {
    const mode = get().modelMode;
    const conv = await createConversationApi(mode);
    set((s) => ({
      conversations: [conv, ...s.conversations],
      activeConversationId: conv.id,
    }));
    return conv.id;
  },

  selectConversation: async (id) => {
    try {
      const full = await fetchConversation(id);
      set((s) => ({
        activeConversationId: id,
        modelMode: full.modelMode,
        conversations: s.conversations.map((c) => (c.id === id ? full : c)),
      }));
    } catch (e) {
      toastError(e instanceof ApiError ? e.message : "加载历史消息失败");
    }
  },

  deleteConversation: async (id) => {
    try {
      await deleteConversationApi(id);
      set((s) => {
        const list = s.conversations.filter((c) => c.id !== id);
        return {
          conversations: list,
          activeConversationId:
            s.activeConversationId === id ? list[0]?.id ?? null : s.activeConversationId,
        };
      });
    } catch (e) {
      toastError(e instanceof ApiError ? e.message : "删除会话失败");
    }
  },

  setModelMode: (mode) => set({ modelMode: mode }),

  clearStreamError: () => set({ streamError: null }),

  stopStreaming: async () => {
    const { abortController, activeConversationId } = get();
    abortController?.abort();
    if (activeConversationId) {
      try {
        await stopChatStream(activeConversationId);
      } catch {
        /* 本地已 abort，后端可能已结束 */
      }
    }
    set({ abortController: null, isStreaming: false });
    if (activeConversationId) {
      try {
        const full = await fetchConversation(activeConversationId);
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === activeConversationId ? full : c
          ),
        }));
      } catch {
        /* keep partial */
      }
    }
  },

  sendMessage: async (content) => {
    const trimmed = content.trim();
    if (!trimmed || get().isStreaming) return;

    let convId = get().activeConversationId;
    if (!convId) {
      try {
        convId = await get().createConversation();
      } catch (e) {
        toastError(e instanceof ApiError ? e.message : "创建会话失败");
        return;
      }
    }

    const conv = get().conversations.find((c) => c.id === convId);
    if (!conv) return;

    const modelMode = get().modelMode;
    const assistantId = newId();

    const userMsg: Message = {
      id: newId(),
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
      status: "done",
    };
    const assistantMsg: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      reasoning_content: modelMode === "reasoner" ? "" : null,
      createdAt: new Date().toISOString(),
      status: "streaming",
    };

    set((s) => ({
      streamError: null,
      conversations: s.conversations.map((c) =>
        c.id === convId
          ? {
              ...c,
              messages: [...c.messages, userMsg, assistantMsg],
              updatedAt: new Date().toISOString(),
            }
          : c
      ),
    }));

    const ac = new AbortController();
    set({ isStreaming: true, abortController: ac });

    const applyConv = (updater: (c: Conversation) => Conversation) => {
      set((s) => ({
        conversations: s.conversations.map((c) =>
          c.id === convId ? updater(c) : c
        ),
      }));
    };

    try {
      await streamChat({
        conversationId: convId,
        message: trimmed,
        modelMode,
        signal: ac.signal,
        onEvent: (ev) => {
          if (ev.event === "reasoning_delta") {
            applyConv((c) =>
              patchAssistant(c, assistantId, {
                reasoning_content:
                  (c.messages.find((m) => m.id === assistantId)?.reasoning_content ?? "") +
                  ev.data.content,
              })
            );
          } else if (ev.event === "content_delta") {
            applyConv((c) => {
              const m = c.messages.find((x) => x.id === assistantId);
              return patchAssistant(c, assistantId, {
                content: (m?.content ?? "") + ev.data.content,
              });
            });
          } else if (ev.event === "done") {
            applyConv((c) =>
              patchAssistant(c, assistantId, {
                id: ev.data.message_id,
                status: "done",
                reasoning_content:
                  ev.data.reasoning_content ??
                  c.messages.find((m) => m.id === assistantId)?.reasoning_content,
              })
            );
          } else if (ev.event === "error") {
            const msg = ev.data.message ?? "生成失败";
            set({ streamError: msg });
            if (ev.data.code !== "cancelled") {
              toastError(msg);
            }
          }
        },
      });
    } catch (e) {
      if ((e as DOMException).name !== "AbortError") {
        const msg = e instanceof ApiError ? e.message : e instanceof Error ? e.message : "生成失败";
        set({ streamError: msg });
        toastError(msg);
        applyConv((c) => patchAssistant(c, assistantId, { status: "error" }));
      }
    } finally {
      set({ isStreaming: false, abortController: null });
      try {
        const full = await fetchConversation(convId);
        set((s) => ({
          conversations: s.conversations.map((c) => (c.id === convId ? full : c)),
        }));
      } catch {
        /* keep optimistic state */
      }
    }
  },
}));

export function useActiveConversation(): Conversation | undefined {
  return useChatStore((s) =>
    s.conversations.find((c) => c.id === s.activeConversationId)
  );
}
