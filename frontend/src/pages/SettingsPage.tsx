import { useState } from "react";
import { Link } from "react-router-dom";
import { updateProfile } from "../api/users";
import { ApiError } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import { toastError, toastSuccess } from "../stores/toastStore";

export function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const [nickname, setNickname] = useState(user?.nickname ?? "");
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed) {
      toastError("昵称不能为空");
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ nickname: trimmed });
      await bootstrap();
      toastSuccess("昵称已更新");
    } catch (err) {
      toastError(err instanceof ApiError ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="settings-page">
      <header className="settings-page__header">
        <Link to="/">← 返回聊天</Link>
        <h1>设置</h1>
      </header>
      <form className="settings-form" onSubmit={save}>
        <label>
          邮箱
          <input type="email" value={user?.email ?? ""} disabled />
        </label>
        <label>
          昵称
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={64}
            required
          />
        </label>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? "保存中…" : "保存"}
        </button>
      </form>
    </div>
  );
}
