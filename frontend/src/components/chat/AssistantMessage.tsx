import type { Message } from "../../types/chat";
import type { ModelMode } from "../../types/chat";
import { ThinkingBlock } from "./ThinkingBlock";
import { MarkdownContent } from "./MarkdownContent";

interface AssistantMessageProps {
  message: Message;
  modelMode: ModelMode;
}

export function AssistantMessage({ message, modelMode }: AssistantMessageProps) {
  const isStreaming = message.status === "streaming";
  const showThinking =
    modelMode === "reasoner" &&
    (isStreaming || (message.reasoning_content && message.reasoning_content.length > 0));

  return (
    <div className="msg-row msg-row--assistant">
      <div className="msg-bubble msg-bubble--assistant">
        {showThinking && (
          <ThinkingBlock
            reasoningContent={message.reasoning_content ?? ""}
            isStreaming={
              isStreaming && modelMode === "reasoner" && !message.content
            }
            defaultCollapsed
          />
        )}
        {isStreaming && !message.content && !showThinking && (
          <div className="msg-skeleton">正在生成…</div>
        )}
        <MarkdownContent content={message.content} />
        {message.status === "error" && (
          <p className="msg-error">消息生成失败</p>
        )}
      </div>
    </div>
  );
}
