import type { ModelMode, StreamEvent } from "../types/chat";

const REASONING_CHUNKS = [
  "先分析问题结构……",
  "列出可能方案并比较优劣……",
  "验证边界条件与常见反例……",
];

const CONTENT_CHUNKS = [
  "根据以上分析，",
  "结论如下：",
  "\n\n1. 问题核心是需求与约束的平衡。\n",
  "2. 推荐采用分阶段实现，先 MVP 再迭代。\n",
  "3. 注意接口契约与错误处理的一致性。",
];

export type StreamCallback = (ev: StreamEvent) => void;

export function runMockStream(
  modelMode: ModelMode,
  onEvent: StreamCallback,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    let cancelled = false;
    const onAbort = () => {
      cancelled = true;
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort);

    const delay = (ms: number) =>
      new Promise<void>((r, rej) => {
        const t = setTimeout(() => (cancelled ? rej(new DOMException("Aborted", "AbortError")) : r()), ms);
        signal?.addEventListener("abort", () => {
          clearTimeout(t);
          rej(new DOMException("Aborted", "AbortError"));
        });
      });

    const emitChunks = async (chunks: string[], event: StreamEvent["event"]) => {
      for (const c of chunks) {
        await delay(event === "reasoning_delta" ? 280 : 120);
        onEvent({ event, data: { content: c } } as StreamEvent);
      }
    };

    (async () => {
      try {
        if (modelMode === "reasoner") {
          await emitChunks(REASONING_CHUNKS, "reasoning_delta");
        }
        await emitChunks(CONTENT_CHUNKS, "content_delta");
        await delay(80);
        onEvent({
          event: "done",
          data: {
            message_id: crypto.randomUUID(),
            reasoning_content:
              modelMode === "reasoner" ? REASONING_CHUNKS.join("") : undefined,
          },
        });
        resolve();
      } catch (e) {
        if ((e as DOMException).name === "AbortError") reject(e);
        else reject(e);
      } finally {
        signal?.removeEventListener("abort", onAbort);
      }
    })();
  });
}
