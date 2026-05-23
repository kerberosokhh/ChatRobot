import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";

export function LoginPage() {
  const navigate = useNavigate();
  const signIn = useAuthStore((s) => s.signIn);
  const signUp = useAuthStore((s) => s.signUp);
  const user = useAuthStore((s) => s.user);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") await signIn(email, password);
      else await signUp(email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "请求失败");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-card__glow" aria-hidden />
        <h1>{mode === "login" ? "登录" : "注册"}</h1>
        <p className="auth-card__subtitle">ChatRobot 智能对话平台</p>
      <form className="auth-form" onSubmit={submit}>
        <label>
          邮箱
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </label>
        <label>
          密码
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="msg-error">{error}</p>}
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          {submitting ? "提交中…" : mode === "login" ? "登录" : "注册"}
        </button>
      </form>
      <p>
        {mode === "login" ? (
          <>
            没有账号？{" "}
            <button type="button" className="btn btn--ghost" onClick={() => setMode("register")}>
              注册
            </button>
          </>
        ) : (
          <>
            已有账号？{" "}
            <button type="button" className="btn btn--ghost" onClick={() => setMode("login")}>
              登录
            </button>
          </>
        )}
      </p>
      <p>
        <Link to="/dev/health">健康检查</Link>
      </p>
      </div>
    </div>
  );
}
