import { useCallback } from "react";
import { streamChat, stopChatStream } from "../api/chatStream";
import type { ModelMode, StreamEvent } from "../types/chat";

export interface UseChatStreamOptions {
  conversationId: string;
  modelMode: ModelMode;
  signal?: AbortSignal;
  onEvent: (ev: StreamEvent) => void;
}

/** Phase 4：封装 SSE 流式消费 */
export function useChatStream() {
  const runStream = useCallback(async (opts: UseChatStreamOptions) => {
    await streamChat(opts);
  }, []);

  const stopRemote = useCallback(async (conversationId: string) => {
    await stopChatStream(conversationId);
  }, []);

  return { runStream, stopRemote };
}
