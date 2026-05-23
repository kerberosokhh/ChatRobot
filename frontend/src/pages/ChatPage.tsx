import { useEffect } from "react";
import { ModelSelector } from "../components/chat/ModelSelector";
import { MessageList } from "../components/chat/MessageList";
import { ChatInput } from "../components/chat/ChatInput";
import { useActiveConversation, useChatStore } from "../stores/chatStore";
import { toastError } from "../stores/toastStore";
import { ApiError } from "../api/client";

export function ChatPage() {
  const conversation = useActiveConversation();
  const isStreaming = useChatStore((s) => s.isStreaming);
  const streamError = useChatStore((s) => s.streamError);
  const sendMessage = useChatStore((s) => s.sendMessage);
  const stopStreaming = useChatStore((s) => s.stopStreaming);
  const clearStreamError = useChatStore((s) => s.clearStreamError);
  const createConversation = useChatStore((s) => s.createConversation);
  const bootstrap = useChatStore((s) => s.bootstrap);
  const initialized = useChatStore((s) => s.initialized);

  useEffect(() => {
    if (!initialized) {
      bootstrap().catch((e) => {
        toastError(e instanceof ApiError ? e.message : "初始化失败");
      });
    }
  }, [initialized, bootstrap]);

  if (!initialized) {
    return <div className="chat-empty">加载中…</div>;
  }

  return (
    <div className="chat-page">
      <header className="chat-page__header">
        <ModelSelector />
        <button type="button" className="btn btn--ghost" onClick={() => void createConversation()}>
          新对话
        </button>
      </header>
      {streamError && (
        <div className="banner banner--error">
          {streamError}
          <button type="button" onClick={clearStreamError}>
            关闭
          </button>
        </div>
      )}
      <MessageList conversation={conversation} isStreaming={isStreaming} />
      <ChatInput
        isStreaming={isStreaming}
        onSend={sendMessage}
        onStop={() => void stopStreaming()}
      />
    </div>
  );
}
