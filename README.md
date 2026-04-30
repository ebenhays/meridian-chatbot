# MCP Chat — E-Commerce AI Assistant

A full-stack conversational AI application that lets customers browse products, authenticate, and place orders through a natural-language chat interface. The backend exposes a FastAPI service that connects an LLM to an external MCP (Model Context Protocol) tool server; the frontend is a Next.js React application.

---

## Architecture

```
┌─────────────────────┐        ┌──────────────────────────┐        ┌─────────────────┐
│   Next.js Frontend  │  HTTP  │   FastAPI Backend (api/)  │  HTTP  │   MCP Tool      │
│   (src/)            │◄──────►│   – /chat                 │◄──────►│   Server        │
│                     │        │   – /mcp/tools            │        │   (external)    │
│   React + TypeScript│        │   – /health               │        │                 │
└─────────────────────┘        └──────────────────────────┘        └─────────────────┘
                                         │
                                         ▼
                                 OpenRouter LLM API
                                 (tool-calling loop)
```

**Key design decisions:**

- The LLM operates in an agentic tool-calling loop (up to 8 turns) — it fetches prices, verifies customers, and creates orders autonomously before replying.
- Input guardrails sanitize every user message for prompt-injection patterns, control characters, and length limits before the content reaches the model.
- MCP tool definitions are cached in-memory for 5 minutes to avoid repeated network round-trips.
- The frontend streams no state to the server — the full conversation history is sent with each request, keeping the backend stateless.

---

## Project Structure

```
.
├── api/                        # FastAPI backend
│   ├── app.py                  # Application factory (CORS, routers)
│   ├── config.py               # Environment variable accessors
│   ├── models.py               # Pydantic request/response models
│   ├── routes/
│   │   ├── chat.py             # POST /chat endpoint
│   │   ├── health.py           # GET /health endpoint
│   │   └── mcp.py              # GET /mcp/tools endpoint
│   ├── services/
│   │   ├── guardrails.py       # Input sanitization & injection detection
│   │   ├── llm.py              # Agentic LLM loop via OpenRouter
│   │   └── mcp_client.py       # MCP JSON-RPC client with retry & caching
│   └── requirements.txt
│
├── src/                        # Next.js frontend
│   ├── app/                    # App Router pages
│   ├── components/
│   │   ├── ChatWindow.tsx      # Message list with markdown rendering
│   │   └── MessageInput.tsx    # Textarea with send/keyboard controls
│   └── lib/                    # API client utilities
│
├── tests/                      # Vitest unit tests (frontend)
├── packages/                   # Shared packages (if any)
├── .env.example                # Required environment variables
├── next.config.js
├── package.json
└── vercel.json
```

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 18 + |
| Python | 3.11 + |
| uv | latest |
| npm | 9 + |

---

## Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `MCP_BASE_URL` | Base URL of the MCP tool server |
| `MCP_API_KEY` | API key for the MCP server (if required) |
| `OPENROUTER_API_KEY` | Your [OpenRouter](https://openrouter.ai) API key |
| `OPENROUTER_MODEL` | Model identifier (e.g. `openai/gpt-4o`) |
| `CORS_ORIGINS` | Comma-separated allowed origins (e.g. `http://localhost:3000`) |
| `NEXT_PUBLIC_API_BASE_URL` | Backend URL visible to the browser (e.g. `http://localhost:8000`) |

---

## Getting Started

### 1. Backend

Install dependencies and start the development server:

```bash
# Install Python dependencies
pip install -r api/requirements.txt

# Start the FastAPI server (reloads on file changes)
uvicorn api.app:app --reload --port 8000
```

The API will be available at `http://localhost:8000`. Interactive docs are at `http://localhost:8000/docs`.

### 2. Frontend

```bash
# Install Node dependencies
npm install

# Start the Next.js development server
npm run dev
```

The app will be available at `http://localhost:3000`.

---

## Available Scripts

### Frontend (`npm`)

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build for production |
| `npm start` | Start the production server |
| `npm test` | Run unit tests with Vitest |
| `npm run test:e2e` | Run end-to-end tests with Playwright |

---

## API Reference

### `POST /chat`

Send a user message and conversation history; receive the assistant's reply.

**Request body:**

```json
{
  "message": "Show me your laptops",
  "history": [
    { "role": "user", "content": "Hello" },
    { "role": "assistant", "content": "Hi! How can I help you today?" }
  ]
}
```

**Response:**

```json
{
  "reply": "Here are our available laptops: ..."
}
```

### `GET /mcp/tools`

Returns the list of tool definitions currently available from the MCP server.

### `GET /health`

Returns `{ "status": "ok" }`. Use for liveness probes.

---

## Guardrails

All user input is processed through `api/services/guardrails.py` before reaching the LLM:

- **Control character stripping** — removes non-printable ASCII characters.
- **Unicode normalization** — NFC-normalizes to collapse look-alike characters.
- **Length enforcement** — messages over 1,000 characters are rejected; history messages over 2,000 characters are truncated.
- **Prompt-injection detection** — regex patterns block common jailbreak and system-prompt override attempts (e.g. "ignore previous instructions", "jailbreak", "DAN mode").
- **History trimming** — only the most recent 40 turns are forwarded to the model.

---

## Deployment

The project includes a `vercel.json` for one-command deployment to Vercel (frontend). For the backend, any platform that supports Python ASGI apps (Railway, Render, Fly.io, etc.) works out of the box with the provided `requirements.txt`.

---

## License

This project was built as a final bootcamp project and is intended for educational purposes.
