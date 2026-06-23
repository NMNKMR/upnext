# Upnext Frontend

Expo mobile app for **Upnext** — chat with your AI Growth Copilot, review generated roadmaps, track plan progress, and manage your learning profile.

Built with Expo Router, React Native, TanStack Query, and Zustand. Connects to the [Upnext backend](../backend/README.md) over REST and Server-Sent Events (SSE).

## Features

- **Chat** — streaming agent responses with clarification flows and plan draft previews
- **Roadmaps** — structured plan view (phases, days, tasks, resources)
- **Plan lifecycle** — review drafts, activate plans, mark tasks complete
- **History** — browse and resume past conversations; delete conversations
- **Settings** — resume upload, GitHub sync trigger, API configuration
- **Starter prompts** — quick chips for common planning requests

## Tech stack

| Layer | Technology |
|-------|------------|
| Framework | Expo SDK 55, React Native 0.83 |
| Routing | Expo Router (file-based) |
| Data fetching | TanStack React Query |
| Client state | Zustand |
| Storage | AsyncStorage (session IDs) |
| Styling | Custom theme provider, Expo fonts |

## Screens

| Route | Purpose |
|-------|---------|
| `/` | Home — starter chips, new chat entry |
| `/chat/[id]` | Active conversation with streaming UI |
| `/plan-draft` | Review and activate generated plan draft |
| `/settings` | Resume upload, GitHub sync, preferences |

## Project structure

```text
src/
  app/              Expo Router screens
  components/       UI (chat, plan view, history drawer, streaming status)
  lib/
    api/            REST + SSE client (chat, plans, conversations, upload)
    hooks/          useChat, useHistory
    query/          React Query client and keys
    storage/        conversationId / planId persistence
    types/          Shared API TypeScript types
    utils/          Formatting, plan helpers
  stores/           Chat store (Zustand)
  context/          Theme
```

## Prerequisites

- Node.js 20+
- [Upnext backend](../backend/README.md) running on port `8000`
- Expo Go app (device) or iOS Simulator / Android Emulator

## Setup

```bash
cd frontend
npm install
cp .env.example .env   # optional — see below
npm start
```

Then press `i` (iOS), `a` (Android), or scan the QR code in Expo Go.

### API URL configuration

Set in `.env`:

```env
EXPO_PUBLIC_API_URL=http://localhost:8000
```

| Environment | What to use |
|-------------|-------------|
| Web / iOS Simulator | `http://localhost:8000` |
| Physical device / Android emulator | Your PC's LAN IP, e.g. `http://192.168.1.15:8000` |
| Expo Go (recommended) | Leave unset or `localhost` — the app auto-resolves the Metro bundler LAN host |

The client resolves the API URL in `src/lib/api/client.ts`.

## Key client flows

### New planning chat

1. User sends a message → `POST /api/v1/chat`
2. Persist `conversationId` from the SSE `done` event
3. If `clarification` event arrives, show questions; user replies with same `conversationId`
4. On `plan_draft`, store `planId` and navigate to plan review

### Revise or continue a plan

Pass `planId` (and `conversationId`) in chat requests so the agent loads plan context.

### Task progress

Fetch plan detail for task `_id`s, then `PATCH /api/v1/plans/:planId/tasks/:taskId`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start Expo dev server |
| `npm run android` | Open on Android |
| `npm run ios` | Open on iOS |
| `npm run web` | Open in browser |
| `npm run lint` | Run ESLint |

## Backend dependency

This app requires the backend API and worker for full functionality:

```bash
# From repo root
docker compose up -d
cd backend && npm run dev
cd backend && npm run dev:worker   # separate terminal
```

See the [backend README](../backend/README.md) for API details, env vars, and architecture.
