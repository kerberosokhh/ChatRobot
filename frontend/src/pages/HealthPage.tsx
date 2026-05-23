import { useCallback, useState } from "react";
import { apiFetch } from "../api/client";
import type { HealthResponse, PingResponse, ProbeResult, ReadyResponse } from "../api/health";

async function probe(
  id: string,
  label: string,
  run: () => Promise<unknown>
): Promise<ProbeResult> {
  const start = performance.now();
  try {
    const data = await run();
    const latencyMs = Math.round(performance.now() - start);
    return { id, label, ok: true, latencyMs, detail: JSON.stringify(data) };
  } catch (e) {
    const latencyMs = Math.round(performance.now() - start);
    const detail = e instanceof Error ? e.message : String(e);
    return { id, label, ok: false, latencyMs, detail };
  }
}

export function HealthPage() {
  const [results, setResults] = useState<ProbeResult[]>([]);
  const [running, setRunning] = useState(false);

  const runAll = useCallback(async () => {
    setRunning(true);
    const probes = await Promise.all([
      probe("api-health", "API 可达 (/api/health)", () =>
        apiFetch<HealthResponse>("/health").then((d) => {
          if (d.status !== "ok") throw new Error("status not ok");
          return d;
        })
      ),
      probe("ping", "Ping 契约 (/api/ping)", () =>
        apiFetch<PingResponse>("/ping").then((d) => {
          if (!d.pong) throw new Error("pong missing");
          return d;
        })
      ),
      probe("cors", "CORS 跨域 (浏览器 fetch)", () =>
        apiFetch<HealthResponse>("/health")
      ),
      probe("ready", "DB Ready (/api/ready)", () =>
        apiFetch<ReadyResponse>("/ready").then((d) => {
          if (d.db === "error") throw new Error("db error");
          return d;
        })
      ),
    ]);
    setResults(probes);
    setRunning(false);
  }, []);

  const passed = results.filter((r) => r.ok).length;

  return (
    <div style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui,sans-serif" }}>
      <h1>接口健康度检测</h1>
      <p style={{ color: "#666" }}>Phase 1 — 前后端联通性探测</p>
      <button onClick={runAll} disabled={running} style={{ padding: "0.5rem 1rem", cursor: "pointer" }}>
        {running ? "检测中…" : "一键重测"}
      </button>
      {results.length > 0 && (
        <p style={{ marginTop: "1rem" }}>
          通过 <strong>{passed}</strong> / {results.length}
        </p>
      )}
      <ul style={{ listStyle: "none", padding: 0, marginTop: "1.5rem" }}>
        {results.map((r) => (
          <li
            key={r.id}
            style={{
              border: "1px solid #ddd",
              borderRadius: 8,
              padding: "1rem",
              marginBottom: "0.75rem",
              borderLeft: `4px solid ${r.ok ? "#22c55e" : "#ef4444"}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong>{r.label}</strong>
              <span style={{ color: r.ok ? "#16a34a" : "#dc2626", fontWeight: 600 }}>
                {r.ok ? "通过" : "失败"}
              </span>
            </div>
            <div style={{ fontSize: 14, color: "#666", marginTop: 4 }}>延迟: {r.latencyMs} ms</div>
            <pre
              style={{
                marginTop: 8,
                padding: 8,
                background: "#f5f5f5",
                borderRadius: 4,
                fontSize: 12,
                overflow: "auto",
                whiteSpace: "pre-wrap",
              }}
            >
              {r.detail}
            </pre>
          </li>
        ))}
      </ul>
    </div>
  );
}
