import { useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import rehypeHighlight from "rehype-highlight";
import type { ReactNode } from "react";
import "highlight.js/styles/atom-one-dark.css";

interface MarkdownContentProps {
  content: string;
}

function PreBlock({ children }: { children?: ReactNode }) {
  const child = Array.isArray(children) ? children[0] : children;
  const codeEl = child as { props?: { className?: string; children?: ReactNode } } | undefined;
  const text = String(codeEl?.props?.children ?? "").replace(/\n$/, "");
  const className = codeEl?.props?.className;

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* ignore */
    }
  }, [text]);

  return (
    <div className="code-block">
      <button type="button" className="code-block__copy" onClick={copy}>
        复制
      </button>
      <pre>
        <code className={className}>{text}</code>
      </pre>
    </div>
  );
}

export function MarkdownContent({ content }: MarkdownContentProps) {
  if (!content) return null;
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize, rehypeHighlight]}
        components={{ pre: PreBlock }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
