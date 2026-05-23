import { useEffect, useRef, useState } from "react";
import type { Conversation } from "../../types/chat";
import { UserMessage } from "./UserMessage";
import { AssistantMessage } from "./AssistantMessage";

interface MessageListProps {
  conversation: Conversation | undefined;
  isStreaming: boolean;
}

export function MessageList({ conversation, isStreaming }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [stickToBottom, setStickToBottom] = useState(true);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => {
      const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      setStickToBottom(nearBottom);
    };
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (stickToBottom) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [conversation?.messages, isStreaming, stickToBottom]);

  if (!conversation) {
    return (
      <div className="chat-empty">
        <h2>开始新对话</h2>
        <p>点击左侧「新对话」，或直接在下方输入消息。</p>
      </div>
    );
  }

  if (conversation.messages.length === 0) {
    return (
      <div className="chat-empty">
        <div className="chat-empty__orb" aria-hidden />
        <h2>{conversation.title}</h2>
        <p>发送第一条消息，开启智能对话</p>
      </div>
    );
  }

  return (
    <div className="message-list" ref={containerRef}>
      {conversation.messages.map((m) =>
        m.role === "user" ? (
          <UserMessage key={m.id} message={m} />
        ) : (
          <AssistantMessage
            key={m.id}
            message={m}
            modelMode={conversation.modelMode}
          />
        )
      )}
      <div ref={bottomRef} />
    </div>
  );
}
