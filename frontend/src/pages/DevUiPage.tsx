import { useChatStore } from "../stores/chatStore";
import { runMockStream } from "../mocks/streamSimulator";
import { useState } from "react";

/** 切换 Mock 场景调试 ThinkingBlock / 流式 */
export function DevUiPage() {
  const [log, setLog] = useState<string[]>([]);
  const modelMode = useChatStore((s) => s.modelMode);
  const setModelMode = useChatStore((s) => s.setModelMode);

  const run = async (mode: "chat" | "reasoner") => {
    setLog([]);
    setModelMode(mode);
    try {
      await runMockStream(mode, (ev) => {
        setLog((l) => [...l, `${ev.event}: ${JSON.stringify(ev.data)}`]);
      });
    } catch (e) {
      setLog((l) => [...l, `error: ${e}`]);
    }
  };

  return (
    <div style={{ padding: "2rem", maxWidth: 720, margin: "0 auto" }}>
      <h1>UI / Mock 调试</h1>
      <p>当前 store modelMode: <strong>{modelMode}</strong></p>
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <button type="button" className="btn btn--primary" onClick={() => run("reasoner")}>
          Mock 推理（有思考）
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => run("chat")}>
          Mock 对话（无思考）
        </button>
      </div>
      <pre
        style={{
          background: "#f5f5f5",
          padding: 12,
          borderRadius: 8,
          fontSize: 12,
          maxHeight: 400,
          overflow: "auto",
        }}
      >
        {log.join("\n") || "点击按钮查看 SSE 事件序列"}
      </pre>
    </div>
  );
}
