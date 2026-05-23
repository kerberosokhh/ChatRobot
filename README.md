# ChatGPT 式对话系统

[English README](./README.en.md)

基于 React + FastAPI + DeepSeek 的多轮对话应用，支持**对话模式**与**推理模式**（思考过程流式展示）。

## 快速启动（本地开发）

### 1. 后端

复制 `backend/.env.example` 为 `backend/.env`，填入 `DEEPSEEK_API_KEY`（**Key 只放 `.env`，勿写入代码**）。

**Windows PowerShell（推荐）**：

```powershell
cd backend
python -m pip install -r requirements.txt
.\run.ps1
```

若 `WinError 10013`（8000 端口占用）：

```powershell
.\stop.ps1
.\run.ps1
```

健康检查：http://localhost:8000/health

### 2. 前端

```powershell
cd frontend
npm install
npm run dev
```

| 地址 | 说明 |
|------|------|
| http://localhost:5173/login | 注册 / 登录 |
| http://localhost:5173/ | 聊天主界面 |
| http://localhost:5173/settings | 昵称设置 |
| http://localhost:5173/dev/health | 接口健康检测 |

### 3. 使用流程

1. 注册并登录
2. 选择 **对话**（thinking 关闭）或 **推理**（thinking 开启 + 思考区）
3. 发送消息 → DeepSeek 流式回复
4. 生成中可点「停止」→ 调用 `POST /api/chat/stop` 并保留已生成内容

## Docker 全栈

确保 `backend/.env` 已配置 `DEEPSEEK_API_KEY`：

```bash
docker compose up -d --build
```

| 服务 | 地址 |
|------|------|
| 前端 (nginx) | http://localhost:8080 |
| API | http://localhost:8000 |
| PostgreSQL | localhost:5432 |

Docker 环境下前端通过 nginx 反向代理 `/api` → `api:8000`，无需单独配置 CORS 域名。

## 环境变量

- `backend/.env.example` — `DEEPSEEK_API_KEY`、`DATABASE_URL`、`JWT_SECRET` 等
- `frontend/.env.example` — `VITE_API_BASE_URL`（本地默认 `http://localhost:8000/api`）

## 主要 API

| 路径 | 说明 |
|------|------|
| POST `/api/auth/register` | 注册 |
| POST `/api/auth/login` | 登录 |
| GET/PATCH `/api/users/me` | 用户信息 / 昵称 |
| GET/POST/DELETE `/api/conversations` | 会话 CRUD |
| POST `/api/chat/stream` | SSE 流式（`reasoning_delta` / `content_delta`） |
| POST `/api/chat/stop` | 停止当前会话流式生成 |
| GET `/api/models` | 模型列表（均为 `deepseek-chat`，模式不同） |

## 测试

```powershell
cd backend
python -m pytest tests -q
```

```powershell
cd frontend
npm run build
```

DeepSeek 流式演示（需 `.env` 中 Key）：

```powershell
cd backend
python scripts/deepseek_stream_demo.py
```

## 规划文档

见 [docs/plans/2026-05-22-chatgpt-style-chat-plan.md](docs/plans/2026-05-22-chatgpt-style-chat-plan.md)
