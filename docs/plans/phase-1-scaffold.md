# Phase 1 — 项目创建与接口健康度验证

> **预估工期**：2–3 天  
> **目标**：完成 monorepo 脚手架，打通前后端联通性，用**健康检查与契约探测**验证接口可用  
> **前置依赖**：无  
> **下一阶段**：[Phase 2 — 前端 UI 开发](./phase-2-frontend-ui.md)

[← 返回总览](./2026-05-22-chatgpt-style-chat-plan.md)

---

## 本阶段交付物

| 类别 | 交付 |
|------|------|
| 工程 | `frontend/`、`backend/`、`docker-compose.yml`（至少 `db` + `api`） |
| 后端 | 最小 FastAPI：`/health`、`/api/health`、`/api/ping`（可选 CORS 探测） |
| 前端 | Vite React 脚手架 + **系统健康页** `/dev/health` |
| 验证 | 自动化或半自动脚本确认前后端接口健康度 |

**本阶段不做**：业务对话、DeepSeek 调用、完整认证、数据库业务表（可仅起空库）。

---

## 后端任务

### 1.1 项目初始化

- [ ] 创建 `backend/`，`requirements.txt`：`fastapi`, `uvicorn`, `pydantic-settings`, `httpx`（探测用）
- [ ] `app/main.py`：应用入口、全局 CORS（允许 `http://localhost:5173`）
- [ ] `app/core/config.py`：`APP_NAME`, `API_PREFIX=/api`, `CORS_ORIGINS`

### 1.2 健康检查端点

| 方法 | 路径 | 响应示例 | 用途 |
|------|------|----------|------|
| GET | `/health` | `{ "status": "ok", "service": "api" }` | 负载均衡 / Docker healthcheck |
| GET | `/api/health` | `{ "status": "ok", "version": "0.1.0" }` | 前端统一走 `/api` 前缀探测 |
| GET | `/api/ready` | `{ "status": "ready", "db": "ok\|skip" }` | 可选：检测 PostgreSQL 连接（`docker compose up db` 后） |

- [ ] `GET /api/ping` 返回 `{ "pong": true, "timestamp": "..." }` — 用于 POST/鉴权前的最小 JSON 契约测试

### 1.3 Docker（最小）

- [ ] `docker-compose.yml`：`db`（PostgreSQL）、`api`（uvicorn）
- [ ] `api` 服务 `healthcheck` 指向 `GET /health`
- [ ] `.env.example` 仅含 `DATABASE_URL`（Phase 3 再用）、`CORS_ORIGINS`

---

## 前端任务

### 1.4 项目初始化

- [ ] `npm create vite@latest frontend -- --template react-ts`
- [ ] Tailwind + 基础路由（`react-router-dom`）
- [ ] `VITE_API_BASE_URL=http://localhost:8000/api`
- [ ] `src/api/client.ts`：axios/fetch 封装，`baseURL` 来自环境变量

### 1.5 健康度测试页 `/dev/health`

开发专用页面，展示探测结果（绿/红状态徽章）：

| 探测项 | 请求 | 通过条件 |
|--------|------|----------|
| API 可达 | `GET /api/health` | `status === "ok"` |
| Ping 契约 | `GET /api/ping` | 含 `pong: true` |
| CORS | 浏览器跨域请求上述接口 | 无 CORS 错误 |
| 延迟 | 记录 RTT | 显示 ms（不设硬性阈值，仅观测） |
| DB Ready（可选） | `GET /api/ready` | `db === "ok"` 或本阶段 `skip` |

- [ ] 「一键重测」按钮，汇总通过数 / 总数
- [ ] 失败时展示 `status`、响应体、网络错误信息

### 1.6 前端探针脚本（可选）

- [ ] `frontend/scripts/check-api.mjs`：Node 下请求 `VITE_API_BASE_URL/health`，CI 可用
- [ ] 根目录 `package.json` 或 `Makefile` 增加 `pnpm check:api`

---

## 接口健康度测试清单

完成项目创建后，**必须**跑通以下检查（手动或脚本）：

```text
[ ] docker compose up -d db api  → api 容器 healthy
[ ] curl http://localhost:8000/health → 200
[ ] curl http://localhost:8000/api/health → 200
[ ] curl http://localhost:8000/api/ping → 200 + JSON pong
[ ] 浏览器打开 http://localhost:5173/dev/health → 全部项绿色
[ ] 修改 VITE_API_BASE_URL 为错误地址 → 页面显示红色失败（证明探测有效）
[ ] 关闭 api 服务 → 前端显示连接失败（非静默失败）
```

---

## 环境变量（本阶段）

**backend `.env`**：

```env
CORS_ORIGINS=http://localhost:5173
# DATABASE_URL=postgresql+asyncpg://...  # Phase 3 启用
```

**frontend `.env`**：

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

---

## 本阶段验收标准

1. `frontend/`、`backend/` 目录存在，本地可分别启动
2. 后端 3 个健康相关端点均返回 200 与约定 JSON
3. 前端 `/dev/health` 能正确反映 API 在线/离线状态
4. CORS 配置正确，浏览器无跨域拦截
5. （可选）`check-api` 脚本在 CI/本地 exit 0

---

## 本阶段不做

- JWT 注册登录、会话、消息表
- DeepSeek / LLM 调用
- 聊天 UI、思考过程 UI
- SSE 流式

---

## 建议实施顺序

```text
1. backend 骨架 + /health /api/health /api/ping
2. docker-compose api + db
3. frontend 脚手架 + api client
4. /dev/health 页面联调
5. 跑通健康度测试清单 +（可选）脚本
```
