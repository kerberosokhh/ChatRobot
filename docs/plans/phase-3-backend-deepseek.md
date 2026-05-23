# Phase 3 — 后端：数据库、DeepSeek 双模式、SSE 与对话 API

> **预估工期**：约 1–1.5 周  
> **目标**：完成持久化、**DeepSeek 对话+推理双服务**、聊天 SSE 端点、对话管理 API；**前后端深度联调在 Phase 4**  
> **前置依赖**：[Phase 2](./phase-2-frontend-ui.md)（类型与 SSE 契约已定义）  
> **下一阶段**：[Phase 4 — 联调与完善](./phase-4-integration.md)

[← 返回总览](./2026-05-22-chatgpt-style-chat-plan.md)

---

## 任务清单

| # | 任务 | 状态 |
|---|------|------|
| 3.1 | 实现数据库模型（含 `reasoning_content` 字段） | 待开始 |
| 3.2 | 实现 DeepSeek 服务（对话 + 推理模式） | 待开始 |
| 3.3 | 实现聊天 SSE 流式端点 | 待开始 |
| 3.4 | 实现对话管理 API | 待开始 |
| 3.5 | （支撑）JWT 认证 API | 待开始 |

---

## 3.1 实现数据库模型（含 `reasoning_content`）

- [ ] PostgreSQL + SQLAlchemy 2 + Alembic
- [ ] `docker-compose.yml` 增加 `db` 服务
- [ ] 表结构：

```text
users(id, email, password_hash, nickname, role, is_active, created_at)
refresh_tokens(id, user_id, token_hash, expires_at)

conversations(
  id, user_id, title,
  model_mode,    -- 'chat' | 'reasoner'
  model,         -- deepseek-chat | deepseek-reasoner
  created_at, updated_at
)

messages(
  id, conversation_id, role,
  content,                  -- 正式回复
  reasoning_content,        -- 思考过程，可 NULL
  model, created_at
)
```

- [ ] 首版迁移脚本
- [ ] `GET /api/ready` 检测 DB 连接（Phase 1 可升级为真实检测）

---

## 3.2 实现 DeepSeek 服务（对话 + 推理模式）

目录：`backend/app/services/llm/`

| 组件 | 模型 | 职责 |
|------|------|------|
| `DeepSeekChatService` | `deepseek-chat` | 仅解析 `delta.content` |
| `DeepSeekReasonerService` | `deepseek-reasoner` | 解析 `delta.reasoning_content` 与 `delta.content` |
| `LLMRouter` | — | 按 `model_mode` 分发 |

- [ ] 共用 httpx 异步客户端，`BASE_URL=https://api.deepseek.com`，`POST /v1/chat/completions`，`stream=true`
- [ ] 环境变量：`DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEFAULT_MODEL_MODE`
- [ ] **多轮推理约束**：组装历史 messages 时，assistant 历史**只带 `content`，不带 `reasoning_content`**
- [ ] `GET /api/models`：

```json
{
  "models": [
    { "id": "deepseek-chat", "label": "DeepSeek 对话", "mode": "chat" },
    { "id": "deepseek-reasoner", "label": "DeepSeek 推理", "mode": "reasoner" }
  ]
}
```

---

## 3.3 实现聊天 SSE 流式端点

- [ ] `POST /api/chat/stream`（需 JWT）

**请求体**：

```json
{
  "conversation_id": "uuid",
  "message": "用户输入",
  "model_mode": "chat"
}
```

**响应**：`text/event-stream`

| event | 来源 |
|-------|------|
| `reasoning_delta` | reasoner 的 `reasoning_content` 片段 |
| `content_delta` | 两种模式的 `content` 片段 |
| `done` | `{ "message_id", "reasoning_content?" }` |
| `error` | 统一错误码 |

- [ ] 流程：校验归属 → 存 user message → 加载历史 → 调 `LLMRouter` → 流式推送 → 存 assistant（含 `reasoning_content`）→ 更新 `conversations.updated_at`
- [ ] `POST /api/chat/stop`：取消进行中的生成任务
- [ ] 上下文截断：最近 N 条或 token 估算上限

---

## 3.4 实现对话管理 API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/conversations` | 列表，分页，`updated_at` 降序 |
| POST | `/api/conversations` | body: `title?`, `model_mode`, `model?` |
| GET | `/api/conversations/{id}` | 详情 + `messages[]`（含 `reasoning_content`） |
| PATCH | `/api/conversations/{id}` | 重命名 `title` |
| DELETE | `/api/conversations/{id}` | 删除会话及消息 |

- [ ] 所有接口 `user_id` 隔离，否则 404

---

## 3.5 （支撑）JWT 认证 API

| 方法 | 路径 |
|------|------|
| POST | `/api/auth/register` |
| POST | `/api/auth/login` |
| POST | `/api/auth/refresh` |
| POST | `/api/auth/logout` |
| GET/PATCH | `/api/users/me` |

- [ ] `get_current_user` 依赖；`is_active` 校验

---

## 本阶段验收标准（后端独立）

1. Alembic 迁移成功，`messages.reasoning_content` 字段存在
2. Postman/curl：`POST /api/chat/stream` + JWT，**chat 模式**仅收到 `content_delta`
3. 同一接口 **reasoner 模式**先收到 `reasoning_delta`，再 `content_delta`
4. 流结束后 DB 中 `content` 与 `reasoning_content` 正确持久化
5. 对话 CRUD 接口符合 REST 约定，跨用户访问 404
6. 多轮 reasoner 对话：第二次请求的历史 messages 不含 `reasoning_content` 字段

**说明**：前端真实 SSE 客户端在 Phase 4 接入；本阶段可用 curl 或简单脚本验证 SSE。

---

## 本阶段不做

- 前端 `useChatStream` 替换 Mock（Phase 4）
- UI 打磨、全局错误边界完善（Phase 4）
- Admin 后台、Redis 限流（后续迭代）

---

## 建议实施顺序

```text
3.1 数据库模型 + 迁移
3.5 JWT 认证
3.4 对话管理 API
3.2 DeepSeek Chat → Reasoner → LLMRouter
3.3 SSE 端点 + stop + 持久化
→ curl/SSE 脚本验证
```
