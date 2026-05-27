# VedaAI — AI Assessment Creator

A full-stack platform for teachers to create AI-generated question papers with real-time progress tracking.

## Architecture Overview

```
┌─────────────┐     HTTP/WS      ┌──────────────────────────────────────┐
│   Next.js   │ ◄──────────────► │          Express API (port 4000)      │
│  Frontend   │                  │  - REST routes (/api/assignments, ...) │
│  port 3000  │                  │  - WebSocket server (/ws)             │
└─────────────┘                  │  - Redis pub/sub subscriber           │
                                 └──────────────┬───────────────────────┘
                                                │
                                    ┌───────────▼───────────┐
                                    │   BullMQ Job Queue    │
                                    │   (Redis-backed)      │
                                    └───────────┬───────────┘
                                                │
                                    ┌───────────▼───────────┐
                                    │   Worker Process      │
                                    │  - Picks job          │
                                    │  - Calls Claude API   │
                                    │  - Saves Paper to DB  │
                                    │  - Publishes progress │
                                    │    to Redis pub/sub   │
                                    └───────────────────────┘

Flow:
1. User fills form → POST /api/assignments
2. Server creates Assignment, enqueues BullMQ job, returns {assignment, jobId}
3. Frontend subscribes to WS with assignmentId
4. Worker picks job → broadcasts progress events via Redis pub/sub
5. API server receives pub/sub messages → forwards to WS clients
6. Worker calls Claude API → saves Paper → broadcasts job:completed with paperId
7. Frontend receives job:completed → fetches Paper → renders OutputPage
```

## Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- Redis (local or Redis Cloud)
- Anthropic API key

## Setup

### 1. Clone and install

```bash
git clone <repo>
cd veda-ai
```

### 2. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your values
npm install
npm run dev          # API server on :4000
```

In a separate terminal:
```bash
cd backend
npm run worker       # BullMQ worker process
```

### 3. Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev          # Next.js on :3000
```

Open http://localhost:3000

## Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|---|---|---|
| `PORT` | `4000` | API server port |
| `MONGODB_URI` | `mongodb://localhost:27017/vedaai` | MongoDB connection string |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection string |
| `ANTHROPIC_API_KEY` | — | **Required.** Your Anthropic API key |
| `FRONTEND_URL` | `http://localhost:3000` | CORS allowed origin |
| `NODE_ENV` | `development` | Environment |

### Frontend (`frontend/.env.local`)

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Backend API base URL |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:4000/ws` | WebSocket URL |

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/assignments` | List all assignments (cached 60s) |
| `POST` | `/api/assignments` | Create assignment + enqueue generation job |
| `GET` | `/api/assignments/:id` | Get single assignment (cached 60s) |
| `DELETE` | `/api/assignments/:id` | Delete assignment + paper + cache |
| `POST` | `/api/assignments/:id/regenerate` | Delete old paper + enqueue new job |
| `GET` | `/api/papers/:id` | Get paper by ID (cached 1hr) |
| `GET` | `/api/papers/by-assignment/:id` | Get paper by assignment ID (cached 1hr) |
| `GET` | `/api/jobs/:jobId` | Get BullMQ job state |
| `WS` | `/ws` | WebSocket — send `{type:"subscribe",assignmentId}` |

## WebSocket Events

**Client → Server:**
```json
{ "type": "subscribe", "assignmentId": "..." }
{ "type": "unsubscribe", "assignmentId": "..." }
```

**Server → Client:**
```json
{ "type": "connected", "clientId": "uuid" }
{ "type": "job:progress", "jobId": "...", "assignmentId": "...", "status": "processing", "progress": 50, "message": "Generating..." }
{ "type": "job:completed", "jobId": "...", "assignmentId": "...", "status": "completed", "progress": 100, "paperId": "..." }
{ "type": "job:failed", "jobId": "...", "assignmentId": "...", "status": "failed", "error": "..." }
```

## Docker (all services)

```bash
cp backend/.env.example backend/.env
# Set ANTHROPIC_API_KEY in backend/.env
docker-compose up --build
```

Services: MongoDB :27017, Redis :6379, Backend API :4000, Worker, Frontend :3000

## Worker vs API Server

The worker (`npm run worker`) is a **separate process** from the API server (`npm run dev`). This separation allows:
- Independent scaling of generation capacity
- API stays responsive even during heavy AI generation
- Worker crashes don't affect the API

Both communicate via Redis: the API enqueues jobs via BullMQ, the worker processes them and publishes progress to a Redis pub/sub channel (`ws:broadcast`), which the API server subscribes to and forwards to connected WebSocket clients.
