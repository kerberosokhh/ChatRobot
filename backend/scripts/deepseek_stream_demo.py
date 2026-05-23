"""
DeepSeek 流式对话 + 思考模式演示（测试阶段）

统一使用模型 deepseek-chat，通过 extra_body 开启思考模式。
官方文档：https://api.deepseek.com

警告：本文件含测试用 API Key，勿提交到公开仓库或用于生产。
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Generator, Literal

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

# ---------------------------------------------------------------------------
# 从 backend/.env 读取（勿硬编码 Key）
# ---------------------------------------------------------------------------
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "")
DEEPSEEK_BASE_URL = os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com")
DEEPSEEK_MODEL = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")

ReasoningEffort = Literal["low", "medium", "high", "max", "xhigh"]
ThinkingType = Literal["enabled", "disabled"]


def normalize_reasoning_effort(
    effort: ReasoningEffort | str = "high",
    *,
    agent_request: bool = False,
) -> str:
    """
    思考强度规范：
    - 普通请求默认 high
    - 复杂 Agent 类请求（Claude Code、OpenCode 等）自动 max
    - low / medium 映射为 high；xhigh 映射为 max
    """
    if agent_request:
        return "max"
    mapping = {
        "low": "high",
        "medium": "high",
        "high": "high",
        "max": "max",
        "xhigh": "max",
    }
    return mapping.get(effort, "high")


def build_thinking_extra_body(thinking: ThinkingType = "enabled") -> dict:
    """思考模式开关（OpenAI 兼容格式，须传入 extra_body）。"""
    return {"thinking": {"type": thinking}}


def create_client() -> OpenAI:
    if not DEEPSEEK_API_KEY:
        raise RuntimeError("DEEPSEEK_API_KEY not set in .env")
    return OpenAI(api_key=DEEPSEEK_API_KEY, base_url=DEEPSEEK_BASE_URL)


@dataclass
class StreamResult:
    reasoning_content: str = ""
    content: str = ""

    def append_chunk(self, delta) -> tuple[str, str]:
        """返回本 chunk 的 (reasoning_delta, content_delta)。"""
        reasoning_delta = ""
        content_delta = ""
        if getattr(delta, "reasoning_content", None):
            reasoning_delta = delta.reasoning_content or ""
            self.reasoning_content += reasoning_delta
        elif getattr(delta, "content", None):
            content_delta = delta.content or ""
            self.content += content_delta
        return reasoning_delta, content_delta


def stream_chat_completion(
    client: OpenAI,
    messages: list[dict],
    *,
    thinking: ThinkingType = "enabled",
    reasoning_effort: ReasoningEffort | str = "high",
    agent_request: bool = False,
) -> Generator[tuple[str, str], None, StreamResult]:
    """
    流式调用 deepseek-chat。

    参数说明（OpenAI SDK）：
    - thinking 开关：extra_body["thinking"]["type"] = enabled | disabled（默认 enabled）
    - 思考强度：extra_body["reasoning_effort"] = high | max（见 normalize_reasoning_effort）
    - 部分 SDK 版本亦支持顶层 reasoning_effort=；当前实现统一放入 extra_body 以兼容。
    """
    effort = normalize_reasoning_effort(reasoning_effort, agent_request=agent_request)
    extra_body: dict = {**build_thinking_extra_body(thinking)}
    if thinking == "enabled":
        extra_body["reasoning_effort"] = effort

    response = client.chat.completions.create(
        model=DEEPSEEK_MODEL,
        messages=messages,
        stream=True,
        extra_body=extra_body,
    )

    result = StreamResult()
    for chunk in response:
        if not chunk.choices:
            continue
        delta = chunk.choices[0].delta
        reasoning_delta, content_delta = result.append_chunk(delta)
        if reasoning_delta or content_delta:
            yield reasoning_delta, content_delta

    return result


def run_turn(
    client: OpenAI,
    messages: list[dict],
    *,
    agent_request: bool = False,
) -> StreamResult:
    """执行一轮流式对话并打印输出。"""
    result = StreamResult()
    gen = stream_chat_completion(
        client,
        messages,
        thinking="enabled",
        reasoning_effort="high",
        agent_request=agent_request,
    )
    try:
        while True:
            reasoning_delta, content_delta = next(gen)
            if reasoning_delta:
                print(reasoning_delta, end="", flush=True)
                result.reasoning_content += reasoning_delta
            if content_delta:
                if not result.content and result.reasoning_content:
                    print("\n\n--- 正式回复 ---\n", flush=True)
                print(content_delta, end="", flush=True)
                result.content += content_delta
    except StopIteration as e:
        if e.value:
            result = e.value
    print()
    return result


def demo_two_turns() -> None:
    """
    官方两轮对话示例（模型改为 deepseek-chat + thinking 参数）。

    Turn 2 时 reasoning_content 会被 API 忽略，但为与 SDK 示例一致仍写入 messages。
    生产环境组装历史时建议 assistant 消息仅保留 content。
    """
    client = create_client()

    print("=== Turn 1 ===\n")
    messages: list[dict] = [
        {"role": "user", "content": "9.11 and 9.8, which is greater?"}
    ]
    turn1 = run_turn(client, messages)

    messages.append(
        {
            "role": "assistant",
            "reasoning_content": turn1.reasoning_content,
            "content": turn1.content,
        }
    )
    messages.append(
        {"role": "user", "content": "How many Rs are there in the word 'strawberry'?"}
    )

    print("\n=== Turn 2 ===\n")
    run_turn(client, messages)


def demo_thinking_disabled() -> None:
    """思考模式关闭：thinking.type = disabled"""
    client = create_client()
    messages = [{"role": "user", "content": "用一句话介绍 FastAPI。"}]
    print("=== 思考关闭 (disabled) ===\n")
    gen = stream_chat_completion(client, messages, thinking="disabled")
    for reasoning_delta, content_delta in gen:
        if content_delta:
            print(content_delta, end="", flush=True)
    print()


def demo_agent_max_effort() -> None:
    """复杂 Agent 类请求：effort 自动 max"""
    client = create_client()
    messages = [
        {
            "role": "user",
            "content": "分析以下代码库结构并给出重构建议（模拟 Agent 任务）。",
        }
    ]
    print("=== Agent 模式 (effort=max) ===\n")
    run_turn(client, messages, agent_request=True)


if __name__ == "__main__":
    demo_two_turns()
    # demo_thinking_disabled()
    # demo_agent_max_effort()
