import { Link } from "react-router-dom";
import { useChatStore } from "../../stores/chatStore";

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleString("zh-CN", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function Sidebar() {
  const conversations = useChatStore((s) => s.conversations);
  const activeId = useChatStore((s) => s.activeConversationId);
  const createConversation = useChatStore((s) => s.createConversation);
  const selectConversation = useChatStore((s) => s.selectConversation);
  const deleteConversation = useChatStore((s) => s.deleteConversation);

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__logo" aria-hidden>
          ◈
        </span>
        <div>
          <span className="sidebar__brand-name">DeepSeek</span>
          <span className="sidebar__brand-tag">Neural Chat</span>
        </div>
      </div>
      <button type="button" className="btn btn--primary sidebar__new" onClick={() => void createConversation()}>
        + 新对话
      </button>
      <nav className="sidebar__list">
        {conversations.length === 0 && (
          <p className="sidebar__empty">暂无会话</p>
        )}
        {conversations.map((c) => (
          <div
            key={c.id}
            className={`sidebar__item ${c.id === activeId ? "sidebar__item--active" : ""}`}
          >
            <button
              type="button"
              className="sidebar__item-btn"
              onClick={() => void selectConversation(c.id)}
            >
              <span className="sidebar__title">{c.title}</span>
              <span className="sidebar__meta">
                <span className={`badge badge--${c.modelMode}`}>
                  {c.modelMode === "reasoner" ? "推理" : "对话"}
                </span>
                {formatTime(c.updatedAt)}
              </span>
            </button>
            <button
              type="button"
              className="sidebar__delete"
              title="删除"
              onClick={() => void deleteConversation(c.id)}
            >
              ×
            </button>
          </div>
        ))}
      </nav>
      <div className="sidebar__footer">
        <Link to="/settings">设置</Link>
        <Link to="/logout">退出登录</Link>
        <Link to="/dev/health">健康检查</Link>
      </div>
    </aside>
  );
}
