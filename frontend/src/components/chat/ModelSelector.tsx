import { useChatStore } from "../../stores/chatStore";
import type { ModelMode } from "../../types/chat";

export function ModelSelector() {
  const modelMode = useChatStore((s) => s.modelMode);
  const models = useChatStore((s) => s.models);
  const isStreaming = useChatStore((s) => s.isStreaming);
  const setModelMode = useChatStore((s) => s.setModelMode);

  const onChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const mode = e.target.value as ModelMode;
    if (mode !== modelMode) {
      setModelMode(mode);
    }
  };

  return (
    <div className="model-selector">
      <label htmlFor="model-mode">模型</label>
      <select
        id="model-mode"
        value={modelMode}
        onChange={onChange}
        disabled={isStreaming}
      >
        {models.map((m) => (
          <option key={m.id} value={m.mode}>
            {m.label}
          </option>
        ))}
      </select>
      <span className="model-selector__hint">切换模式建议新建对话</span>
    </div>
  );
}
