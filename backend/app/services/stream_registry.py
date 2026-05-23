"""流式生成取消注册表。"""

import asyncio

_lock = asyncio.Lock()
_events: dict[str, asyncio.Event] = {}


def stream_key(user_id: str, conversation_id: str) -> str:
    return f"{user_id}:{conversation_id}"


async def register(key: str) -> asyncio.Event:
    async with _lock:
        ev = asyncio.Event()
        _events[key] = ev
        return ev


async def cancel(key: str) -> bool:
    async with _lock:
        ev = _events.get(key)
        if ev is None:
            return False
        ev.set()
        return True


async def unregister(key: str) -> None:
    async with _lock:
        _events.pop(key, None)
