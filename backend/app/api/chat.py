import json
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.deps import get_current_user
from app.db.session import async_session, get_db
from app.models.entities import Conversation, Message, User
from app.schemas.chat import ChatStreamRequest
from app.services.llm.deepseek import DeepSeekService, build_api_messages
from app.services.stream_registry import cancel, register, stream_key, unregister

router = APIRouter(prefix="/chat", tags=["chat"])

MAX_HISTORY = 40


class ChatStopRequest(BaseModel):
    conversation_id: str


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


async def _persist_assistant(
    assistant_id: str,
    conversation_id: str,
    content: str,
    reasoning: str,
) -> None:
    async with async_session() as session:
        msg = await session.get(Message, assistant_id)
        conv_row = await session.get(Conversation, conversation_id)
        if msg and conv_row:
            msg.content = content
            msg.reasoning_content = reasoning or None
            conv_row.updated_at = datetime.now(UTC)
            await session.commit()


@router.post("/stop")
async def chat_stop(
    body: ChatStopRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> dict:
    result = await db.execute(
        select(Conversation).where(
            Conversation.id == body.conversation_id,
            Conversation.user_id == user.id,
        )
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    key = stream_key(user.id, body.conversation_id)
    cancelled = await cancel(key)
    return {"ok": True, "cancelled": cancelled}


@router.post("/stream")
async def chat_stream(
    body: ChatStreamRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    settings = get_settings()
    if not settings.deepseek_api_key:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="DeepSeek API key not configured",
        )

    result = await db.execute(
        select(Conversation)
        .where(Conversation.id == body.conversation_id, Conversation.user_id == user.id)
        .options(selectinload(Conversation.messages))
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    model_mode = body.model_mode or conv.model_mode
    conv.model_mode = model_mode
    conv.model = settings.deepseek_model
    conv.updated_at = datetime.now(UTC)

    user_msg = Message(conversation_id=conv.id, role="user", content=body.message)
    db.add(user_msg)

    if len(conv.messages) == 0 and conv.title == "新对话":
        conv.title = body.message[:30] + ("…" if len(body.message) > 30 else "")

    await db.flush()

    history = list(conv.messages) + [user_msg]
    history = history[-MAX_HISTORY:]
    api_messages = build_api_messages(history)

    assistant_msg = Message(
        conversation_id=conv.id,
        role="assistant",
        content="",
        reasoning_content="" if model_mode == "reasoner" else None,
        model=settings.deepseek_model,
    )
    db.add(assistant_msg)
    await db.commit()

    assistant_id = assistant_msg.id
    conversation_id = conv.id
    cancel_key = stream_key(user.id, conversation_id)

    async def event_generator():
        reasoning_acc = ""
        content_acc = ""
        cancelled = False
        cancel_ev = await register(cancel_key)
        try:
            service = DeepSeekService()
            async for chunk in service.stream_chat(api_messages, model_mode=model_mode):
                if cancel_ev.is_set():
                    cancelled = True
                    break
                if chunk.reasoning_delta:
                    reasoning_acc += chunk.reasoning_delta
                    yield _sse("reasoning_delta", {"content": chunk.reasoning_delta})
                if chunk.content_delta:
                    content_acc += chunk.content_delta
                    yield _sse("content_delta", {"content": chunk.content_delta})

            await _persist_assistant(assistant_id, conversation_id, content_acc, reasoning_acc)

            if cancelled:
                yield _sse("error", {"code": "cancelled", "message": "已停止生成"})
            else:
                yield _sse(
                    "done",
                    {
                        "message_id": assistant_id,
                        "reasoning_content": reasoning_acc or None,
                    },
                )
        except Exception as e:
            if content_acc or reasoning_acc:
                await _persist_assistant(
                    assistant_id, conversation_id, content_acc, reasoning_acc
                )
            yield _sse("error", {"code": "stream_error", "message": str(e)})
        finally:
            await unregister(cancel_key)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
