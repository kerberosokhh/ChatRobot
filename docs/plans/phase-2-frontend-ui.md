# Phase 2 — 前端 UI 与状态管理（Mock 数据）

> **预估工期**：约 1 周  
> **目标**：完成全部聊天相关 UI 与 **Zustand** 状态层；类型定义含 `reasoning_content`；**不接真实 SSE**（联调在 Phase 4）  
> **前置依赖**：[Phase 1](./phase-1-scaffold.md)  
> **下一阶段**：[Phase 3 — 后端与 DeepSeek](./phase-3-backend-deepseek.md)

[← 返回总览](./2026-05-22-chatgpt-style-chat-plan.md)

---

## 任务清单

| # | 任务 | 状态 |
|---|------|------|
| 2.1 | 定义 TypeScript 类型（含 `reasoning_content`） | 已完成 |
| 2.2 | 实现主布局和侧边栏组件 | 已完成 |
| 2.3 | 实现模型选择器组件 | 已完成 |
| 2.4 | 实现思考过程展示组件 `ThinkingBlock` | 已完成 |
| 2.5 | 实现消息列表和输入组件 | 已完成 |
| 2.6 | 实现 Zustand 状态管理 | 已完成 |

---

## 2.1 定义 TypeScript 类型（含 `reasoning_content`）

文件建议：`frontend/src/types/chat.ts`

- [ ] `ModelMode`：`'chat' | 'reasoner'`
- [ ] `ModelInfo`：`{ id: string; label: string; mode: ModelMode }`
- [ ] `Message`：

```ts
interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoning_content?: string | null;  // 思考过程全文
  model?: string;
  createdAt: string;
  status?: 'pending' | 'streaming' | 'done' | 'error';
}
```

- [ ] `Conversation`：`id`, `title`, `modelMode`, `model`, `updatedAt`, `messages?`
- [ ] `StreamEvent` 联合类型（与后端 SSE 对齐，供 Phase 4 使用）：

```ts
type StreamEvent =
  | { event: 'reasoning_delta'; data: { content: string } }
  | { event: 'content_delta'; data: { content: string } }
  | { event: 'done'; data: { message_id: string; reasoning_content?: string } }
  | { event: 'error'; data: { code: string; message: string } };
```

- [ ] `ChatRequest`：`conversationId`, `message`, `modelMode`

---

## 2.2 实现主布局和侧边栏组件

- [ ] `AppLayout`：左侧固定/可折叠 `Sidebar` + 右侧 `ChatMain`
- [ ] `Sidebar`：
  - 「新对话」按钮
  - 会话列表（标题、时间、模式徽章占位）
  - 底部用户区 / 设置入口
- [ ] 响应式：窄屏侧边栏改为抽屉
- [ ] 路由：`/`（聊天）、`/login`（表单壳）、`/dev/health`（探测 Phase 1 API）

---

## 2.3 实现模型选择器组件

- [ ] `ModelSelector`（或 `ModelModeSelector`）
  - 选项：`DeepSeek 对话`（chat）、`DeepSeek 推理`（reasoner）
  - 受控于 Zustand `modelMode`
- [ ] 切换时更新 store；提示「切换模式建议新建对话」（文案即可）
- [ ] 禁用态：流式生成中不可切换

---

## 2.4 实现思考过程展示组件 `ThinkingBlock`

- [ ] Props：`reasoningContent`, `isStreaming`, `defaultCollapsed`, `durationSec?`
- [ ] **流式中**：展开、显示 spinner、「深度思考中…」、逐字追加
- [ ] **完成后**：默认折叠，标题「思考过程」+ 展开查看全文
- [ ] 样式与正式回复区分（浅底、左边框、小字号）
- [ ] `modelMode === 'chat'` 且无内容时不渲染
- [ ] 在 `AssistantMessage` 内：`ThinkingBlock` 置于 `Markdown` 正文之上

---

## 2.5 实现消息列表和输入组件

- [ ] `MessageList`：滚动容器、自动滚底（用户上滚时暂停）
- [ ] `UserMessage`：右对齐气泡
- [ ] `AssistantMessage`：`ThinkingBlock` + `MarkdownContent`（`react-markdown` + `rehype-sanitize` + 代码高亮）
- [ ] `ChatInput`：
  - 多行输入，Enter 发送 / Shift+Enter 换行
  - 发送、停止按钮（停止先调 store 的 `abortMockStream`）
- [ ] 空状态、Loading 骨架、错误条

**Mock 行为（本阶段）**：发送消息后由 store 模拟 `reasoning_delta` → `content_delta` 时序，不请求 `/api/chat/stream`。

---

## 2.6 实现 Zustand 状态管理

文件建议：`frontend/src/stores/chatStore.ts`

- [ ] **State**：
  - `conversations`, `activeConversationId`
  - `modelMode`, `models`（静态 Mock 列表）
  - `isStreaming`, `abortController`（占位，Phase 4 使用）
- [ ] **Actions**：
  - `createConversation`, `selectConversation`, `renameConversation`, `deleteConversation`
  - `sendMessage(content)`：追加 user 消息 + 启动 Mock 流式 assistant
  - `appendReasoningDelta`, `appendContentDelta`, `finishMessage`, `stopStreaming`
- [ ] **Selectors**（可选）：`activeConversation`, `activeMessages`
- [ ] 安装：`zustand`；可按需 `persist` 会话列表到 `localStorage`（MVP 可选）

---

## 组件与文件结构（建议）

```text
frontend/src/
  types/chat.ts
  stores/chatStore.ts
  components/
    layout/AppLayout.tsx
    layout/Sidebar.tsx
    chat/ModelSelector.tsx
    chat/ThinkingBlock.tsx
    chat/MessageList.tsx
    chat/UserMessage.tsx
    chat/AssistantMessage.tsx
    chat/ChatInput.tsx
    chat/MarkdownContent.tsx
  pages/ChatPage.tsx
  mocks/streamSimulator.ts    # 模拟 reasoning/content 时序
```

---

## 本阶段验收标准

1. TypeScript 类型完整，含 `reasoning_content` 与 `StreamEvent`
2. 布局 + 侧边栏 + 模型选择器可交互
3. **推理 Mock**：先看到 `ThinkingBlock` 流式，再看到正式回复流式
4. **对话 Mock**：仅正式回复，无 `ThinkingBlock`
5. Zustand 统一管理会话与消息，刷新后（若 persist）会话仍在
6. `/dev/health` 可探测 Phase 1 后端（与聊天无关）

---

## 本阶段不做

- 真实 `POST /api/chat/stream` 调用（Phase 4）
- 数据库、JWT 业务 API（Phase 3）
- DeepSeek HTTP（Phase 3）

---

## 建议实施顺序

```text
2.1 类型定义
2.6 Zustand store（Mock 流式逻辑）
2.2 布局 + 侧边栏
2.3 模型选择器
2.4 ThinkingBlock
2.5 消息列表 + 输入框
→ 串联 Mock 发送流程
```
