# Upnext

AI Growth Copilot — Expo mobile app + LangGraph backend for personalized learning and project roadmaps.

## Structure

```text
upnext/
  backend/   Express API, LangGraph agent, MongoDB, Qdrant, BullMQ
  frontend/  Expo Router app
```

See [frontend/INTEGRATION.md](./frontend/INTEGRATION.md) for API contracts and client integration details.

## Prerequisites

- Node.js 20+
- MongoDB
- Redis (BullMQ worker)
- Qdrant
- API keys: OpenAI, Tavily (optional: GitHub token for project sync)

## Backend

```bash
cd backend
npm install
cp .env.example .env   # create and fill in your values
npm run dev            # API on http://localhost:8000
npm run dev:worker     # resume + GitHub ingest worker
```

## Frontend

```bash
cd frontend
npm install
cp .env.example .env   # set EXPO_PUBLIC_API_URL if needed
npm start
```

On a physical device, point `EXPO_PUBLIC_API_URL` at your machine's LAN IP (not `localhost`).

## Health check

```http
GET http://localhost:8000/health
```
