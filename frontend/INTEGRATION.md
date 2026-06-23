# Frontend Integration Guide (Expo)

This document describes how an Expo app should integrate with the **crm-agent** backend (`AI Growth Copilot`). It covers API contracts, client state, and conversation flows only — not UI layout or styling.

---

## Overview

The backend is a single-user agentic planner API. The frontend's main jobs are:

1. Send chat messages and consume **Server-Sent Events (SSE)** from `POST /api/v1/chat`
2. Persist and resend **`conversationId`** and **`planId`** across turns
3. Load plans and conversations for history / progress views
4. Upload a resume PDF and trigger GitHub sync (server-side token)

Default base URL (local dev):

```text
http://localhost:8000
```

On a physical device or emulator, use your machine's LAN IP instead of `localhost`, e.g. `http://192.168.1.10:8000`.

Recommended Expo env var:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:8000
```

Health check:

```http
GET /health
→ 200 { "status": "ok" }
```

All feature routes are under **`/api/v1`**.

---

## Core client state

Store these values in app state (AsyncStorage, Zustand, React Context, etc.):

| Key | Source | Purpose |
|-----|--------|---------|
| `conversationId` | SSE `done` event (first message creates one) | Continue multi-turn chat |
| `planId` | SSE `plan_draft` / `done` | Revise draft, continue plan, update progress |
| `activePlanId` | `POST /plans/:id/activate` or list/filter | Which plan the user is working on |

### Rules

- **Always send `conversationId`** after the first chat response.
- **Send `planId`** when the user is editing a draft, continuing an active plan, or updating task progress.
- Draft plans are **auto-saved in MongoDB** when generated. The backend returns `planId` in SSE — persist it immediately.
- The backend does **not** infer the active plan from conversation alone for revisions; the frontend must pass `planId`.

---

## Chat API (primary integration)

### Request

```http
POST /api/v1/chat
Content-Type: application/json
```

```json
{
  "message": "Help me learn Docker in 4 weeks",
  "conversationId": "optional-mongo-object-id",
  "planId": "optional-mongo-object-id"
}
```

| Field | Required | Description |
|-------|----------|-------------|
| `message` | yes | User's latest message |
| `conversationId` | no | Omit on first message; required afterward |
| `planId` | no | Pass when revising/continuing/updating a known plan |

### Response

`Content-Type: text/event-stream`

Each event:

```text
event: <eventName>
data: <json>

```

### SSE event reference

| Event | When | Payload |
|-------|------|---------|
| `clarification` | Agent needs more info before planning | `{ "questions": string[] }` |
| `plan_draft` | Structured plan generated | `{ "plan": PlanDraft, "planId": string }` |
| `tool_call` | Web research ran | `{ "name": "web_search", "query": string }` |
| `token` | Streaming assistant text | `{ "text": string }` |
| `done` | Turn complete | See below |
| `error` | Failure | `{ "message": string }` |

**`done` payload:**

```json
{
  "conversationId": "string",
  "planId": "string | undefined",
  "clarificationNeeded": false,
  "hasPlanDraft": true
}
```

### Event order (typical turns)

**Clarification turn:**

```text
clarification → token (many) → done
```

**Plan generation turn:**

```text
tool_call (optional) → plan_draft → token (many) → done
```

**General / continue / progress turn:**

```text
token (many) → done
```

### Assembling the assistant message

Concatenate all `token` events in order:

```ts
let assistantText = "";
// on each token event:
assistantText += event.data.text;
```

Use structured data from `clarification`, `plan_draft`, and `done` separately — do not parse them from the token stream.

---

## Conversation flows

### 1. New planning request

```text
User: "Create a Docker learning plan"
→ POST /chat { message }
← clarification (questions)
← tokens + done { conversationId }
```

Store `conversationId`. Show clarification questions; user replies in the same conversation.

### 2. Clarification follow-up

```text
User: "10 hrs/week, project-based, beginner"
→ POST /chat { message, conversationId }
← tool_call (optional)
← plan_draft { plan, planId }
← tokens + done { conversationId, planId, hasPlanDraft: true }
```

Store `planId`. Render `plan` from `plan_draft` (structured JSON), not only the streamed summary text.

### 3. Approve / activate draft

```http
POST /api/v1/plans/:id/activate
→ 200 Plan (status: "active")
```

Or:

```http
POST /api/v1/plans
Content-Type: application/json

{ "planId": "<draft-id>" }
```

Store returned plan as the user's active plan.

### 4. Revise draft (before approval)

```text
User: "Make it 2 weeks and add a deployment phase"
→ POST /chat { message, conversationId, planId }
← plan_draft (updated)
← done { planId }
```

Always pass the existing **`planId`**. The backend upserts the same draft.

### 5. Continue active plan

```text
User: "What should I focus on today?"
→ POST /chat { message, conversationId, planId }
← tokens + done
```

Pass **`planId`** of the active plan so the agent loads plan context.

### 6. Mark task complete

Use the REST API (task IDs come from `GET /plans/:id`):

```http
PATCH /api/v1/plans/:planId/tasks/:taskId
Content-Type: application/json

{ "completed": true }
```

Task `_id` values exist on persisted plans only (not on raw `PlanDraft` from SSE before save — after `plan_draft`, fetch `GET /plans/:planId` for task IDs).

Chat can also handle progress conversationally when `planId` is sent (`update_progress` intent), but the PATCH endpoint is the source of truth for completion state.

---

## TypeScript types

Mirror these in the Expo app (e.g. `types/api.ts`):

```ts
export interface ChatRequest {
  message: string;
  conversationId?: string;
  planId?: string;
}

export interface PlanTaskDraft {
  title: string;
  description: string;
  resources: string[];
  estimatedTime: string;
}

export interface PlanDayDraft {
  title: string;
  tasks: PlanTaskDraft[];
}

export interface PlanPhaseDraft {
  title: string;
  objectives: string[];
  days: PlanDayDraft[];
}

export interface PlanDraft {
  title: string;
  goal: string;
  estimatedDuration: string;
  phases: PlanPhaseDraft[];
}

export interface PlanTask extends PlanTaskDraft {
  _id: string;
  completed: boolean;
  completedAt?: string;
}

export interface PlanDay {
  title: string;
  tasks: PlanTask[];
}

export interface PlanPhase {
  title: string;
  objectives: string[];
  days: PlanDay[];
}

export interface Plan {
  _id: string;
  title: string;
  goal: string;
  estimatedDuration: string;
  progress: number;
  status: "draft" | "active" | "completed";
  conversationId?: string;
  phases: PlanPhase[];
  createdAt: string;
  updatedAt: string;
}

export interface ConversationSummary {
  _id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface Conversation extends ConversationSummary {
  messages: ConversationMessage[];
}

export interface ChatDonePayload {
  conversationId: string;
  planId?: string;
  clarificationNeeded?: boolean;
  hasPlanDraft?: boolean;
}

export type ChatSSEEvent =
  | { event: "clarification"; data: { questions: string[] } }
  | { event: "plan_draft"; data: { plan: PlanDraft; planId: string } }
  | { event: "tool_call"; data: { name: "web_search"; query: string } }
  | { event: "token"; data: { text: string } }
  | { event: "done"; data: ChatDonePayload }
  | { event: "error"; data: { message: string } };
```

---

## REST endpoints

### Plans

| Method | Path | Body | Response |
|--------|------|------|----------|
| GET | `/api/v1/plans` | — | Plan summary list |
| GET | `/api/v1/plans/:id` | — | Full plan with task `_id`s |
| POST | `/api/v1/plans/:id/activate` | — | Activated plan |
| POST | `/api/v1/plans` | `{ planId }` or full `{ plan, conversationId?, status? }` | Created/activated plan |
| PATCH | `/api/v1/plans/:planId/tasks/:taskId` | `{ completed: boolean }` | Updated plan |

List response shape (summary):

```json
{
  "_id": "...",
  "title": "...",
  "goal": "...",
  "estimatedDuration": "...",
  "progress": 0,
  "status": "draft",
  "createdAt": "...",
  "updatedAt": "..."
}
```

### Conversations

| Method | Path | Response |
|--------|------|----------|
| GET | `/api/v1/conversations` | Summary list |
| GET | `/api/v1/conversations/:id` | Full thread with messages |

### Resume upload

```http
POST /api/v1/resume/upload
Content-Type: multipart/form-data
```

Form field: **`file`** (PDF).

```json
{ "message": "Resume uploaded successfully" }
```

Processing is async (BullMQ worker). The agent uses resume context on later chat turns — no polling endpoint yet. Allow a short delay after upload before expecting personalized plans.

Expo: use `expo-document-picker` + `FormData`:

```ts
const formData = new FormData();
formData.append("file", {
  uri: file.uri,
  name: file.name ?? "resume.pdf",
  type: "application/pdf",
} as unknown as Blob);

await fetch(`${API_URL}/api/v1/resume/upload`, {
  method: "POST",
  body: formData,
});
```

### GitHub sync

```http
POST /api/v1/github/sync
```

No request body. Token is read from server env (`GITHUB_TOKEN`).

```json
{
  "message": "GitHub sync queued",
  "repositoryCount": 12
}
```

Also async via worker. Call once during onboarding or from settings — not on every chat message.

---

## SSE client notes (Expo / React Native)

React Native's built-in `fetch` does **not** reliably expose SSE streams on all platforms. Options:

1. **`react-native-sse`** or **`expo-fetch`** with streaming support (verify against your Expo SDK)
2. **`XMLHttpRequest` onprogress** (legacy fallback)
3. **Native module** if you need production-grade streaming everywhere

Minimal parser (works if the response body is readable as text chunks):

```ts
async function streamChat(
  body: ChatRequest,
  onEvent: (event: ChatSSEEvent) => void,
): Promise<void> {
  const response = await fetch(`${API_URL}/api/v1/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Chat failed: ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error("Streaming not supported on this platform");
  }

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";

    for (const block of blocks) {
      const lines = block.split("\n");
      let eventName = "message";
      let dataLine = "";

      for (const line of lines) {
        if (line.startsWith("event: ")) eventName = line.slice(7);
        if (line.startsWith("data: ")) dataLine = line.slice(6);
      }

      if (dataLine) {
        onEvent({
          event: eventName,
          data: JSON.parse(dataLine),
        } as ChatSSEEvent);
      }
    }
  }
}
```

If streaming is unavailable, a fallback is to wait for the full response body and parse SSE blocks from the complete string (worse UX, but works for MVP).

---

## Suggested API client module

Organize client code roughly as:

```text
frontend/
  INTEGRATION.md          ← this file
  lib/
    api/
      client.ts           ← base URL, fetch wrapper, error handling
      chat.ts             ← streamChat()
      plans.ts            ← listPlans, getPlan, activatePlan, updateTask
      conversations.ts    ← listConversations, getConversation
      upload.ts           ← uploadResume()
      github.ts           ← syncGitHub()
    types/
      api.ts              ← types above
    storage/
      session.ts          ← conversationId, planId persistence
```

Example REST helper:

```ts
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

export async function getPlan(planId: string): Promise<Plan> {
  const res = await fetch(`${API_URL}/api/v1/plans/${planId}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
```

---

## Backend agent behavior (what the UI should expect)

Understanding backend flow helps wire the right state at the right time:

```text
classifyIntent → gatherContext → checkClarification
  → if clarification needed: respond with questions, END
  → else: webResearch → generatePlan → respond → persistMemory → END
```

| User scenario | Expected backend behavior |
|---------------|---------------------------|
| First plan request | May ask **one round** of clarification |
| Clarification answers | Web search + new plan draft saved as `draft` |
| Message with `planId` + edit request | Regenerates plan (`revise_plan`) |
| Message with `planId`, no new plan | Conversational reply (`continue_plan` / `update_progress`) |
| `general` small talk | Short reply, no plan |

The assistant's **`finalResponse`** is a human-readable summary. The structured plan for rendering checklists, phases, and resources is in the **`plan_draft`** event.

---

## Error handling

| Status | Meaning |
|--------|---------|
| 400 | Missing/invalid body (`message`, `completed`, etc.) |
| 404 | Plan or conversation not found |
| 500 | Server misconfiguration (e.g. missing `GITHUB_TOKEN`) |
| 502 | GitHub sync upstream failure |

SSE errors arrive as an `error` event before the stream closes. Always handle both HTTP errors (before stream) and SSE `error` events.

---

## Dev checklist

1. Backend running: `npm run dev` (port 8000) + `npm run dev:worker` for resume/GitHub ingest
2. `EXPO_PUBLIC_API_URL` points to reachable host from device/emulator
3. First chat without `conversationId`; persist ID from `done`
4. On `plan_draft`, persist `planId` and optionally fetch full plan for task IDs
5. Activate draft via `POST /plans/:id/activate` when user approves
6. Pass `planId` on all subsequent plan-related chat
7. Upload resume before expecting personalized planning
8. Optional: `POST /github/sync` once for project-aware plans

---

## Out of scope (backend today)

No frontend API yet for:

- Reading or editing memory profile directly (memory is extracted automatically after chat)
- Polling resume/GitHub ingest job status
- Auth / multi-user (single-user MVP)

If you add these later, extend this doc and the client module accordingly.
