# Upnext

**AI Growth Copilot** — personalized learning and project roadmaps powered by LangGraph, resume RAG, GitHub project context, and live web research.

Monorepo with an Expo mobile app and Express/LangGraph backend.

## Structure

```text
upnext/
  backend/   Express API, LangGraph agent, MongoDB, Qdrant, BullMQ
  frontend/  Expo Router mobile app
```

| Package | Description |
|---------|-------------|
| [backend/README.md](./backend/README.md) | API, agent workflow, setup, env vars |
| [frontend/README.md](./frontend/README.md) | Mobile app, screens, client setup |

## Quick start

### 1. Infrastructure

```bash
docker compose up -d
```

Starts MongoDB, Redis, and Qdrant.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env   # add OPENAI_API_KEY, TAVILY_API_KEY, etc.
npm run dev
npm run dev:worker     # separate terminal
```

### 3. Frontend

```bash
cd frontend
npm install
npm start
```

On a physical device, configure `EXPO_PUBLIC_API_URL` in `frontend/.env` to your machine's LAN IP.

## Health check

```http
GET http://localhost:8000/health
```

## License

ISC
