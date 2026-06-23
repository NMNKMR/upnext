# AI Growth Copilot - Backend Implementation Plan (V1)

## Objective

Build a personal AI Growth Copilot that:

- Understands user goals
- Asks follow-up questions
- Retrieves context from resume, projects, and memory
- Performs web research
- Generates learning/project roadmaps
- Creates structured plans (Week → Day → Tasks)
- Tracks progress
- Remembers previous interactions

The project should demonstrate:

- LangGraph
- LangChain
- Agentic Workflows
- Tool Calling
- RAG
- Memory Systems
- Qdrant
- BullMQ
- OpenAI
- Real Product Thinking

---

# Existing Infrastructure

Already Implemented:

- Node.js
- Express
- TypeScript
- BullMQ
- Redis
- Qdrant
- Document Ingestion
- Retrieval Tool

Reuse as much as possible.

---

# Final Backend Tech Stack

## AI

- LangGraph
- LangChain
- OpenAI GPT-4.1-mini
- OpenAI Embeddings (text-embedding-3-small)

## Storage

### MongoDB

Collections:

```text
conversations
plans
```

### Qdrant

Collections:

```text
resumes
projects
memory
```

## Queue

- BullMQ
- Redis

Used only for:

- Resume ingestion
- GitHub sync ingestion

Not used for chat flow.

## Search

- Tavily

---

# Phase 1 - Project Foundation

## Goal

Create backend structure and core infrastructure.

---

## Tasks

### Setup MongoDB

Create:

```text
Mongo Connection
```

---

### Create Models

#### Conversation

```ts
{
  _id;

  title;

  createdAt;
  updatedAt;
}
```

---

#### Plan

```ts
{
  _id

  title

  goal

  estimatedDuration

  progress

  phases[]

  createdAt
}
```

---

# Phase 2 - GitHub Knowledge System

## Goal

Allow agent to understand previous projects.

---

# Feature

Sync repositories into vector database.

---

## Endpoint

```http
POST /github/sync
```

---

## Input

```json
{
  "githubToken": ""
}
```

---

## Flow

```text
Fetch Repositories

↓

Fetch README

↓

Build Project Document

↓

Queue Job

↓

Embed

↓

Store Qdrant
```

---

## Stored Data

For each repository:

```json
{
  "repoName": "",

  "description": "",

  "topics": [],

  "languages": [],

  "readme": "",

  "createdAt": "",

  "updatedAt": ""
}
```

---

## Collection

```text
projects
```

---

## Deliverables

Agent can answer:

```text
What projects have I already built?

Suggest something different.

What skills am I missing?
```

---

# Phase 3 - Resume Knowledge

## Goal

Provide personal skill awareness.

---

Reuse Existing Ingestion.

---

## Endpoint

```http
POST /resume/upload
```

---

## Flow

```text
Upload PDF

↓

BullMQ Job

↓

Parse

↓

Chunk

↓

Embed

↓

Store
```

---

## Collection

```text
resumes
```

---

## Deliverables

Agent can answer:

```text
What are my strengths?

What should I learn next?

Am I ready for this project?
```

---

# Phase 4 - Long-Term Memory System

## Goal

Persistent user context.

---

## Collection

```text
memory
```

---

## Memory Examples

```text
User wants AI Engineer role

User prefers mobile apps

User knows React Native

User built MCP Server
```

---

## Tool

### SaveMemoryTool

Input:

```json
{
  "memory": ""
}
```

---

## Tool

### RetrieveMemoryTool

Input:

```json
{
  "query": ""
}
```

---

## Deliverables

Future conversations become contextual.

---

# Phase 5 - Tavily Web Search Tool

## Goal

Research latest information.

---

## Tool

### WebSearchTool

Input:

```json
{
  "query": ""
}
```

---

## Output

```json
{
  "title": "",
  "content": "",
  "url": ""
}
```

---

## Usage Examples

```text
Latest LangGraph Tutorials

Best MCP Resources

Current AI Trends

Latest Qdrant Features
```

---

# Phase 6 - Agent Architecture

## Goal

Create LangGraph Workflow.

---

# State

```ts
interface AgentState {
  userMessage: string;

  conversationHistory: Message[];

  intent?: string;

  clarificationNeeded?: boolean;

  clarificationQuestions?: string[];

  memoryContext?: string;

  resumeContext?: string;

  projectContext?: string;

  webContext?: string;

  generatedPlan?: Plan;

  finalResponse?: string;
}
```

---

# Phase 7 - Intent Node

## Purpose

Understand request.

---

## Supported Intents

```text
Learn Topic

Build Project

Career Guidance

Continue Existing Plan

Update Progress

General Question
```

---

## Output

```json
{
  "intent": ""
}
```

---

# Phase 8 - Clarification Node

## Purpose

Ask questions before planning.

---

## Example

Input:

```text
I want to learn LangGraph.
```

Output:

```text
How many hours weekly?

Interview prep or project?

Any deadline?
```

---

## Rule

If clarification required:

```text
STOP FLOW
```

Wait for user.

---

# Phase 9 - Context Retrieval Node

## Purpose

Retrieve relevant information.

---

### Retrieve Memory

Use:

```text
memory collection
```

---

### Retrieve Resume

Use:

```text
resumes collection
```

---

### Retrieve Projects

Use:

```text
projects collection
```

---

## Output

Combined Context.

---

# Phase 10 - Planning Decision Node

## Purpose

Decide tools.

---

Examples:

### Learn Topic

Use:

```text
Memory

Resume

Web Search
```

---

### Project Planning

Use:

```text
Projects

Resume

Web Search
```

---

### Progress Update

Use:

```text
Plans
```

---

# Phase 11 - Web Research Node

## Purpose

Research latest information.

---

Example

```text
Best LangGraph Resources

Latest MCP Adoption

OpenAI Agents SDK
```

---

## Output

Research Context

---

# Phase 12 - Plan Generator

## Purpose

Generate roadmap.

---

Output Format

```json
{
  "title": "",

  "goal": "",

  "estimatedDuration": "",

  "phases": []
}
```

---

# Structure

```text
Week 1

  Day 1
    Task
    Task

  Day 2
    Task
```

---

## Requirements

Every plan should include:

```text
Objectives

Estimated Time

Resources

Tasks

Milestones
```

---

# Phase 13 - User Approval Step

## Purpose

Avoid saving immediately.

---

Flow

```text
Generate Plan

↓

Show User

↓

Approve?

YES

↓

Save
```

---

## If No

Regenerate.

---

# Phase 14 - Plan Persistence

## Collection

```text
plans
```

---

## Schema

```ts
{
  title

  goal

  estimatedDuration

  progress

  phases[]
}
```

---

# Phase 15 - Progress Tracker

## Purpose

Track completion.

---

# Structure

```text
Week

 Day

  Task
```

---

## Update Endpoint

```http
PATCH /plans/task/:taskId
```

---

## Logic

```text
Task Completed

↓

Recalculate Progress

↓

Update Plan
```

---

## Example

```text
12/24 Tasks Complete

50%
```

---

# Phase 16 - Conversation History

## Goal

Support continuation.

---

## Collection

```text
conversations
```

---

## Store

```text
User Messages

Assistant Messages
```

---

## APIs

```http
GET /conversations

GET /conversation/:id
```

---

# Phase 17 - Plan Continuation

## Goal

Future conversations use previous plans.

---

Example

User:

```text
Continue my LangGraph roadmap
```

Agent:

```text
Fetch Plan

↓

Check Progress

↓

Suggest Next Tasks
```

---

# Phase 18 - Memory Extraction

## Goal

Store useful facts automatically.

---

After response generation:

LLM extracts:

```text
Preferences

Skills

Goals

Learning Interests
```

---

Store:

```text
memory collection
```

---

# Phase 19 - Final APIs

## Chat

```http
POST /chat
```

---

## Resume

```http
POST /resume/upload
```

---

## GitHub

```http
POST /github/sync
```

---

## Plans

```http
GET /plans

GET /plans/:id
```

---

## Progress

```http
PATCH /plans/task/:taskId
```

---

## Conversations

```http
GET /conversations

GET /conversations/:id
```

---

# V1 Success Criteria

The following demo should work:

```text
User:
I want to become good at LangGraph and build an AI project in 3 weeks.

↓

Agent asks clarification questions.

↓

Agent retrieves:
Resume
Projects
Memory

↓

Agent researches web.

↓

Agent generates roadmap.

↓

User approves.

↓

Plan saved.

↓

Tasks created.

↓

User completes tasks.

↓

Progress tracked.

↓

Future conversations reference plan history and personal context.
```

If this flow works smoothly, V1 is complete and already strong enough for GitHub, LinkedIn, and resume showcase.
