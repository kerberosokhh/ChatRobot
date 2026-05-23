# Phase 4 — 前端 SSE 客户端、前后端联调与完善

> **预估工期**：约 1 周  
> **目标**：实现前端 SSE 客户端处理 `reasoning`/`content` 双流；完成前后端联调；UI 优化与错误处理  
> **前置依赖**：[Phase 3](./phase-3-backend-deepseek.md)  
> **完成标志**：达到 [总览 — 全局验收标准](./2026-05-22-chatgpt-style-chat-plan.md#全局验收标准)

[← 返回总览](./2026-05-22-chatgpt-style-chat-plan.md)

---

## 任务清单

| # | 任务 | 状态 |
|---|------|------|
| 4.1 | 实现前端 SSE 客户端，处理 reasoning / content | ✅ 已完成 |
| 4.2 | 前后端完整联调 | ✅ 已完成 |
| 4.3 | UI 优化、错误处理、功能完善 | ✅ 已完成 |

---

## 4.1 实现前端 SSE 客户端，处理 reasoning / content

文件：`frontend/src/api/chatStream.ts`、`frontend/src/hooks/useChatStream.ts`

- [x] 使用 `fetch` + `ReadableStream` 消费 SSE
- [x] 请求 `POST /api/chat/stream`，Header 带 `Authorization: Bearer <access>`
- [x] 解析 SSE，按 `event` 分发：`reasoning_delta` / `content_delta` / `done` / `error`
- [x] `AbortController` + `POST /api/chat/stop`
- [x] Zustand `sendMessage` 走真实 API
- [x] 历史加载：`GET /api/conversations/{id}` 含 `reasoning_content`

---

## 4.2 前后端完整联调

- [x] `/login`、`/register` 对接真实 API
- [x] Token 存储 + 401 自动跳转登录
- [x] 侧边栏会话 CRUD；切换会话始终从服务端拉历史
- [x] 对话/推理双模式、停止生成、会话隔离
- [x] `docker-compose`：`db` + `api` + `web`（nginx 静态前端 + API 反代）

---

## 4.3 UI 优化、错误处理、功能完善

- [x] 全局 Toast（网络、401、流式错误）
- [x] `ThinkingBlock` 流结束后自动折叠
- [x] 设置页：昵称修改 `PATCH /api/users/me`
- [x] Markdown 代码块复制按钮
- [x] `pytest` 覆盖 auth、会话隔离、chat/stop、models

---

## 本阶段验收标准

1. 登录后完整路径：选模式 → 新对话 → 发送 → 流式思考（推理）+ 回复 → 刷新仍在 ✅
2. 对话模式无思考区；推理模式思考区来自真实 API ✅
3. 停止、错误场景 UI 表现合理 ✅
4. 双模式多轮对话；历史不传 `reasoning_content` 到 API（后端 `build_api_messages`） ✅
5. 跨用户会话 404 ✅
6. `docker compose up` 可跑通 ✅

---

## 建议实施顺序

```text
4.1 SSE 客户端 + store 改造 ✅
4.2 认证 → 会话 → 聊天 分步联调 ✅
4.3 错误处理 → UI 打磨 → README/Docker ✅
```
