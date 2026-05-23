export type HealthResponse = { status: string; service?: string; version?: string };
export type PingResponse = { pong: boolean; timestamp: string };
export type ReadyResponse = { status: string; db: string };

export type ProbeResult = {
  id: string;
  label: string;
  ok: boolean;
  latencyMs: number;
  detail: string;
};
