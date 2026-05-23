from datetime import datetime
from typing import Literal

from pydantic import BaseModel, EmailStr, Field


ModelMode = Literal["chat", "reasoner"]


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    nickname: str | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    email: str
    nickname: str
    role: str

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    nickname: str | None = None


class MessageOut(BaseModel):
    id: str
    role: str
    content: str
    reasoning_content: str | None = None
    model: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ConversationOut(BaseModel):
    id: str
    title: str
    model_mode: ModelMode
    model: str
    created_at: datetime
    updated_at: datetime
    messages: list[MessageOut] = []

    model_config = {"from_attributes": True}


class ConversationListItem(BaseModel):
    id: str
    title: str
    model_mode: ModelMode
    model: str
    updated_at: datetime

    model_config = {"from_attributes": True}


class ConversationCreate(BaseModel):
    title: str | None = "新对话"
    model_mode: ModelMode = "chat"
    model: str | None = None


class ConversationUpdate(BaseModel):
    title: str | None = None


class ChatStreamRequest(BaseModel):
    conversation_id: str
    message: str = Field(min_length=1, max_length=32000)
    model_mode: ModelMode | None = None


class ModelInfoOut(BaseModel):
    id: str
    label: str
    mode: ModelMode


class ModelsResponse(BaseModel):
    models: list[ModelInfoOut]
