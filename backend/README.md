# Upnext Backend

Express API and LangGraph agent for **Upnext** — a personal AI Growth Copilot that builds personalized learning and project roadmaps from your resume, GitHub projects, memory, and live web research.

## What it does

- Classifies user intent (learn a topic, build a project, career guidance, revise/continue a plan, update progress)
- Gathers context from resume RAG, GitHub project RAG, user memory, and optional active plan
- Asks one round of clarification when needed (hours/week, deadline, experience level)
- Researches the web via Tavily for up-to-date tutorials and resources
- Generates structured multi-phase roadmaps (phases → days → tasks)
- Persists conversations, draft/active plans, and long-term memory in MongoDB
- Ingests resume PDFs and GitHub repos into Qdrant for semantic retrieval

## Tech stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js, TypeScript, Express 5 |
| Agent | LangGraph, LangChain, OpenAI |
| Database | MongoDB (conversations, plans, memory profile) |
| Vector store | Qdrant (resumes, projects) |
| Queue | BullMQ + Redis (async ingest) |
| Web search | Tavily |

## Agent workflow

```text
classifyIntent → gatherContext → checkClarification
  → clarification needed? → composeResponse → END
  → webResearch → generatePlan → composeResponse → persistMemory → END
```

**Nodes:** intent classification, context retrieval, clarification, Tavily web research, structured plan generation, response composition, background memory extraction.

## API (`/api/v1`)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/chat` | SSE agent chat (`message`, optional `conversationId`, `planId`) |
| `GET` | `/conversations` | List conversations |
| `GET` | `/conversations/:id` | Conversation with messages |
| `DELETE` | `/conversations/:id` | Delete conversation and linked plans |
| `GET` | `/plans` | List plans |
| `GET` | `/plans/:id` | Plan detail (includes task IDs) |
| `POST` | `/plans/:id/activate` | Activate a draft plan |
| `POST` | `/plans` | Create plan or activate by `planId` |
| `PATCH` | `/plans/:planId/tasks/:taskId` | Mark task complete/incomplete |
| `POST` | `/resume/upload` | Upload resume PDF (`multipart`, field: `file`) |
| `POST` | `/github/sync` | Queue GitHub repo ingest (uses server `GITHUB_TOKEN`) |

**Health:** `GET /health` → `{ "status": "ok" }`

### Chat SSE events

| Event | Payload |
|-------|---------|
| `clarification` | `{ questions: string[] }` |
| `plan_draft` | `{ plan, planId }` |
| `tool_call` | `{ name: "web_search", query }` |
| `token` | `{ text }` — streamed assistant text |
| `done` | `{ conversationId, planId?, clarificationNeeded?, hasPlanDraft? }` |
| `error` | `{ message }` |

## Project structure

```text
src/
  agents/          LangGraph workflow, nodes, schemas, query planners
  routes/          Express route handlers
  services/        Business logic (plans, conversations, memory, GitHub)
  models/          Mongoose schemas
  functions/       RAG retrieval helpers
  ingest/          BullMQ workers (resume PDF, GitHub repos)
  db/              MongoDB, Qdrant, Redis clients
  tools/           Tavily web search
```

## Prerequisites

- Node.js 20+
- MongoDB, Redis, Qdrant (see root `docker-compose.yml`)
- OpenAI API key (required)
- Tavily API key (recommended for web research)
- GitHub token (optional, for project sync)

## Setup

### 1. Infrastructure

From the repo root:

```bash
docker compose up -d
```

Starts MongoDB (`27017`), Redis (`6379`), and Qdrant (`6333`).

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
# Fill in OPENAI_API_KEY, TAVILY_API_KEY, etc.
npm run dev          # API on http://localhost:8000
npm run dev:worker   # separate terminal — resume + GitHub ingest
```

### 3. Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGODB_URI` | yes | MongoDB connection string |
| `OPENAI_API_KEY` | yes | OpenAI API key |
| `REDIS_URL` | yes | Redis URL for BullMQ |
| `QDRANT_URL` | yes | Qdrant HTTP URL |
| `TAVILY_API_KEY` | recommended | Web search |
| `GITHUB_TOKEN` | optional | Server-side GitHub sync |
| `PORT` | no | Default `8000` |
| `OPENAI_CHAT_MODEL` | no | Default `gpt-4.1-mini` |
| `OPENAI_EMBED_MODEL` | no | Default `text-embedding-3-small` |
| `QDRANT_RESUMES_COLLECTION` | no | Default `resumes` |
| `QDRANT_PROJECTS_COLLECTION` | no | Default `projects` |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start API with hot reload |
| `npm run dev:worker` | Start BullMQ ingest worker |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled production build |
| `npm run smoke-test` | Run smoke tests |
| `npm run queue:clean` | Clean BullMQ queues |

## Data model notes

- **Plans** have status `draft` | `active` | `completed`. Drafts are auto-saved when generated; frontend passes `planId` for revisions.
- **Memory** stores preferences, skills, and general facts. Past plan topics are not injected into new plan generation context.
- **Resume/project ingest** is async — allow a short delay after upload before expecting personalized results.
