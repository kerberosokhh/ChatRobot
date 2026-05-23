import { useEffect, useState } from "react";

interface ThinkingBlockProps {
  reasoningContent: string;
  isStreaming: boolean;
  defaultCollapsed?: boolean;
  durationSec?: number;
}

export function ThinkingBlock({
  reasoningContent,
  isStreaming,
  defaultCollapsed = true,
  durationSec,
}: ThinkingBlockProps) {
  const [open, setOpen] = useState(!defaultCollapsed || isStreaming);

  useEffect(() => {
    if (isStreaming) {
      setOpen(true);
    } else if (defaultCollapsed) {
      setOpen(false);
    }
  }, [isStreaming, defaultCollapsed]);

  if (!reasoningContent && !isStreaming) return null;

  const title = isStreaming
    ? "\u6df1\u5ea6\u601d\u8003\u4e2d\u2026"
    : durationSec != null
      ? `\u601d\u8003\u8fc7\u7a0b (${durationSec}s)`
      : "\u601d\u8003\u8fc7\u7a0b";

  return (
    <div className="thinking-block">
      <button
        type="button"
        className="thinking-block__toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="thinking-block__chevron">{open ? "\u25bc" : "\u25b6"}</span>
        <span>{title}</span>
        {isStreaming && <span className="thinking-block__spinner" aria-hidden />}
      </button>
      {open && (
        <div className="thinking-block__body">
          {reasoningContent || (isStreaming ? "\u6b63\u5728\u7ec4\u7ec7\u63a8\u7406\u6b65\u9aa4\u2026" : "")}
        </div>
      )}
    </div>
  );
}
