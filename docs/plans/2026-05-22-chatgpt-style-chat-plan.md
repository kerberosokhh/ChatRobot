# ChatGPT 式对话问答系统 — 总览

> **文档版本**：2026-05-22（修订：按任务清单梳理四阶段）  
> **大模型**：DeepSeek（`deepseek-chat` + `deepseek-reasoner`）  
> **架构**：React + Zustand + FastAPI + PostgreSQL  
> **节奏**：Phase 1 后端健康 → Phase 2 前端 UI → Phase 3 后端全量 API → Phase 4 联调交付

---

## 分阶段文档索引

| 阶段 | 文档 | 核心任务 |
|------|------|----------|
| **Phase 1** | [phase-1-scaffold.md](./phase-1-scaffold.md) | 初始化 FastAPI；健康检查端点 |
| **Phase 2** | [phase-2-frontend-ui.md](./phase-2-frontend-ui.md) | TS 类型、`ThinkingBlock`、布局、模型选择器、消息/输入、**Zustand** |
| **Phase 3** | [phase-3-backend-deepseek.md](./phase-3-backend-deepseek.md) | DB（`reasoning_content`）、DeepSeek 双模式、SSE、对话 API |
| **Phase 4** | [phase-4-integration.md](./phase-4-integration.md) | 前端 SSE 客户端、完整联调、UI/错误完善 |

```mermaid
flowchart LR
  P1[Phase1 FastAPI健康检查]
  P2[Phase2 前端UI与Zustand]
  P3[Phase3 后端DeepSeek与SSE]
  P4[Phase4 联调与完善]
  P1 --> P2
  P2 --> P3
  P3 --> P4
```

---

## 全项目任务清单（按阶段）

### Phase 1

- [ ] 初始化 FastAPI 后端
- [ ] 创建健康检查端点（`/health`、`/api/health`、`/api/ping`）

### Phase 2

- [ ] 定义 TypeScript 类型（含 `reasoning_content`）
- [ ] 实现主布局和侧边栏组件
- [ ] 实现模型选择器组件
- [ ] 实现思考过程展示组件 **`ThinkingBlock`**
- [ ] 实现消息列表和输入组件
- [ ] 实现 **Zustand** 状态管理（Mock 流式）

### Phase 3

- [ ] 实现数据库模型（含 `reasoning_content` 字段）
- [ ] 实现 DeepSeek 服务（**对话 + 推理** 双模式）
- [ ] 实现聊天 **SSE** 流式端点
- [ ] 实现对话管理 API
- [ ] JWT 认证 API（支撑项）

### Phase 4

- [ ] 实现前端 SSE 客户端，处理 **reasoning / content**
- [ ] 前后端完整联调
- [ ] UI 优化、错误处理、功能完善

---

## 技术架构

```mermaid
flowchart TB
  subgraph fe [Frontend Phase2+4]
    Types[TS types reasoning_content]
    Zustand[Zustand store]
    TB[ThinkingBlock]
    SSEClient[SSE Client Phase4]
  end

  subgraph be [Backend Phase1+3]
    Health[Health endpoints]
    ConvAPI[Conversation API]
    StreamAPI["/api/chat/stream"]
    LLM[DeepSeek chat + reasoner]
  end

  subgraph db [PostgreSQL]
    MSG["messages.reasoning_content"]
  end

  SSEClient --> StreamAPI
  StreamAPI --> LLM
  StreamAPI --> MSG
  ConvAPI --> db
  Zustand --> TB
```

### 技术选型

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + Vite + TypeScript + Tailwind + shadcn/ui |
| 状态 | **Zustand**（Phase 2 建立，Phase 4 接 SSE） |
| 思考 UI | **`ThinkingBlock`** |
| 后端 | FastAPI + httpx + SQLAlchemy + Alembic |
| 数据库 | PostgreSQL |
| LLM | DeepSeek OpenAI-compatible API |

---

## DeepSeek 双模式

| `model_mode` | 模型 | SSE 事件 | `ThinkingBlock` |
|--------------|------|----------|-----------------|
| `chat` | `deepseek-chat` |  mainly `content_delta` | 隐藏 |
| `reasoner` | `deepseek-reasoner` | `reasoning_delta` + `content_delta` | 展示 |

实现位置：**Phase 3 后端**；前端展示：**Phase 2 组件 + Phase 4 真实数据**。

---

## SSE 事件契约

| event | data | 处理方 |
|-------|------|--------|
| `reasoning_delta` | `{ "content": "..." }` | Phase 4 → Zustand → `ThinkingBlock` |
| `content_delta` | `{ "content": "..." }` | Phase 4 → Zustand → 正文 Markdown |
| `done` | `{ "message_id", "reasoning_content?" }` | 结束流 |
| `error` | `{ "code", "message" }` | Toast |

类型定义见 Phase 2：`frontend/src/types/chat.ts`。

---

## 数据模型

```text
conversations(id, user_id, title, model_mode, model, created_at, updated_at)
messages(id, conversation_id, role, content, reasoning_content, model, created_at)
users, refresh_tokens ...
```

---

## API 按阶段归属

| API | Phase |
|-----|-------|
| `/health`, `/api/health`, `/api/ping` | 1 |
| 前端 UI + Zustand + Mock | 2 |
| `/api/auth/*`, `/api/conversations/*`, `/api/chat/stream`, `/api/models`, DeepSeek | 3 |
| 前端 SSE 客户端 + 联调 | 4 |

---

## 安全与合规

- `DEEPSEEK_API_KEY` 仅后端 `.env`
- 会话 `user_id` 隔离
- JWT + bcrypt
- Markdown `rehype-sanitize`
- reasoner 多轮：**禁止**回传历史 `reasoning_content` 给 DeepSeek

---

## 全局验收标准

1. Phase 1：健康端点 200，CORS 正常  
2. Phase 2：Mock 下推理/对话两种 UI 可演示，`ThinkingBlock` 行为正确  
3. Phase 3：curl/SSE 验证 chat 与 reasoner 双流，DB 持久化 `reasoning_content`  
4. Phase 4：真实登录 → 选模式 → 流式对话 → 刷新历史含思考内容  
5. 可停止生成；跨用户 404  
6. README + Docker 可复现  

---

## 进度跟踪

| ID | 阶段 | 文档 | 状态 |
|----|------|------|------|
| p1-fastapi-health | Phase 1 | [phase-1-scaffold.md](./phase-1-scaffold.md) | 已完成 |
| p2-ui-zustand | Phase 2 | [phase-2-frontend-ui.md](./phase-2-frontend-ui.md) | 已完成 |
| p3-backend-sse | Phase 3 | [phase-3-backend-deepseek.md](./phase-3-backend-deepseek.md) | 已完成 |
| p4-integration | Phase 4 | [phase-4-integration.md](./phase-4-integration.md) | ✅ 已完成 |

---

## 文档归档

- [phase-2-streaming.md](./phase-2-streaming.md)、[phase-3-admin-delivery.md](./phase-3-admin-delivery.md)、[phase-4-deepseek-dual-mode.md](./phase-4-deepseek-dual-mode.md) — 已废弃或合并，勿作实施依据。

---

## 下一步

从 **[Phase 1](./phase-1-scaffold.md)** 开始。确认后回复「执行 Phase 1」进入开发。
