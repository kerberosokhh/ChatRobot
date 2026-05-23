# ChatGPT-Style Chat System

[中文 README](./README.md)

A multi-turn chat application built with React + FastAPI + DeepSeek, supporting **Chat mode** and **Reasoning mode** (streaming display of the thinking process).

## Quick Start (Local Development)

### 1. Backend

Copy `backend/.env.example` to `backend/.env` and set `DEEPSEEK_API_KEY` (**keep the key in `.env` only — never commit it to code**).

**Windows PowerShell (recommended)**:

```powershell
cd backend
python -m pip install -r requirements.txt
.\run.ps1
```

If you see `WinError 10013` (port 8000 already in use):

```powershell
.\stop.ps1
.\run.ps1
```

Health check: http://localhost:8000/health

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

| URL | Description |
|-----|-------------|
| http://localhost:5173/login | Register / Sign in |
| http://localhost:5173/ | Main chat UI |
| http://localhost:5173/settings | Profile / nickname |
| http://localhost:5173/dev/health | API health check |

### 3. Usage

1. Register and sign in
2. Choose **Chat** (thinking disabled) or **Reasoning** (thinking enabled + thinking panel)
3. Send a message → receive a streaming DeepSeek reply
4. While generating, click **Stop** → calls `POST /api/chat/stop` and keeps partial content

## Full Stack with Docker

Ensure `DEEPSEEK_API_KEY` is set in `backend/.env`:

```bash
docker compose up -d --build
```

| Service | URL |
|---------|-----|
| Frontend (nginx) | http://localhost:8080 |
| API | http://localhost:8000 |
| PostgreSQL | localhost:5432 |

In Docker, the frontend proxies `/api` to `api:8000` via nginx — no extra CORS origin setup needed.

## Environment Variables

- `backend/.env.example` — `DEEPSEEK_API_KEY`, `DATABASE_URL`, `JWT_SECRET`, etc.
- `frontend/.env.example` — `VITE_API_BASE_URL` (default locally: `http://localhost:8000/api`)

## Main API Endpoints

| Path | Description |
|------|-------------|
| POST `/api/auth/register` | Register |
| POST `/api/auth/login` | Sign in |
| GET/PATCH `/api/users/me` | User profile / nickname |
| GET/POST/DELETE `/api/conversations` | Conversation CRUD |
| POST `/api/chat/stream` | SSE stream (`reasoning_delta` / `content_delta`) |
| POST `/api/chat/stop` | Stop streaming for the current conversation |
| GET `/api/models` | Model list (all use `deepseek-chat`, modes differ) |

## Testing

```powershell
cd backend
python -m pytest tests -q
```

```powershell
cd frontend
npm run build
```

DeepSeek streaming demo (requires API key in `.env`):

```powershell
cd backend
python scripts/deepseek_stream_demo.py
```

## Planning Docs

See [docs/plans/2026-05-22-chatgpt-style-chat-plan.md](docs/plans/2026-05-22-chatgpt-style-chat-plan.md)
