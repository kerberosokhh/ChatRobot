import { useState, useCallback, type KeyboardEvent } from "react";

interface ChatInputProps {
  disabled?: boolean;
  isStreaming: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

export function ChatInput({
  disabled,
  isStreaming,
  onSend,
  onStop,
}: ChatInputProps) {
  const [text, setText] = useState("");

  const submit = useCallback(() => {
    const t = text.trim();
    if (!t || disabled || isStreaming) return;
    onSend(t);
    setText("");
  }, [text, disabled, isStreaming, onSend]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="chat-input">
      <textarea
        className="chat-input__field"
        rows={3}
        placeholder="输入消息，Enter 发送，Shift+Enter 换行"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKeyDown}
        disabled={disabled || isStreaming}
      />
      <div className="chat-input__actions">
        {isStreaming ? (
          <button type="button" className="btn btn--danger" onClick={onStop}>
            停止生成
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--primary"
            onClick={submit}
            disabled={disabled || !text.trim()}
          >
            发送
          </button>
        )}
      </div>
    </div>
  );
}
