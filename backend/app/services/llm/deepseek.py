"""DeepSeek 流式服务：统一 deepseek-chat + thinking 开关。"""

from __future__ import annotations

from collections.abc import AsyncGenerator
from dataclasses import dataclass
from typing import Literal

from openai import AsyncOpenAI

from app.core.config import get_settings

ThinkingType = Literal["enabled", "disabled"]


def normalize_reasoning_effort(effort: str = "high", *, agent_request: bool = False) -> str:
    if agent_request:
        return "max"
    mapping = {"low": "high", "medium": "high", "high": "high", "max": "max", "xhigh": "max"}
    return mapping.get(effort, "high")


def thinking_for_mode(model_mode: str) -> ThinkingType:
    return "enabled" if model_mode == "reasoner" else "disabled"


@dataclass
class StreamChunk:
    reasoning_delta: str = ""
    content_delta: str = ""


class DeepSeekService:
    def __init__(self) -> None:
        settings = get_settings()
        if not settings.deepseek_api_key:
            raise RuntimeError("DEEPSEEK_API_KEY is not configured in .env")
        self._model = settings.deepseek_model
        self._client = AsyncOpenAI(
            api_key=settings.deepseek_api_key,
            base_url=settings.deepseek_base_url,
        )

    async def stream_chat(
        self,
        messages: list[dict],
        *,
        model_mode: str = "chat",
        agent_request: bool = False,
    ) -> AsyncGenerator[StreamChunk, None]:
        thinking = thinking_for_mode(model_mode)
        extra_body: dict = {"thinking": {"type": thinking}}
        if thinking == "enabled":
            extra_body["reasoning_effort"] = normalize_reasoning_effort(
                "high", agent_request=agent_request
            )

        stream = await self._client.chat.completions.create(
            model=self._model,
            messages=messages,
            stream=True,
            extra_body=extra_body,
        )

        async for chunk in stream:
            if not chunk.choices:
                continue
            delta = chunk.choices[0].delta
            out = StreamChunk()
            if getattr(delta, "reasoning_content", None):
                out.reasoning_delta = delta.reasoning_content or ""
            elif getattr(delta, "content", None):
                out.content_delta = delta.content or ""
            if out.reasoning_delta or out.content_delta:
                yield out


def build_api_messages(db_messages: list) -> list[dict]:
    """组装 DeepSeek 请求：assistant 历史仅保留 content，不含 reasoning_content。"""
    result: list[dict] = []
    for m in db_messages:
        if m.role == "assistant":
            result.append({"role": "assistant", "content": m.content or ""})
        elif m.role == "user":
            result.append({"role": "user", "content": m.content})
        elif m.role == "system":
            result.append({"role": "system", "content": m.content})
    return result
