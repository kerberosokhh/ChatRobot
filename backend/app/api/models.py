from fastapi import APIRouter

from app.core.config import get_settings
from app.schemas.chat import ModelInfoOut, ModelsResponse

router = APIRouter(prefix="/models", tags=["models"])


@router.get("", response_model=ModelsResponse)
async def list_models() -> ModelsResponse:
    settings = get_settings()
    model_id = settings.deepseek_model
    return ModelsResponse(
        models=[
            ModelInfoOut(id=model_id, label="DeepSeek 对话", mode="chat"),
            ModelInfoOut(id=model_id, label="DeepSeek 推理", mode="reasoner"),
        ]
    )
