# Final Bootcamp Project

Monorepo with:

- `apps/backend` (FastAPI, managed by `uv`)
- `apps/frontend` (Next.js, managed by `npm`)

## Python (`uv`) setup

`uv` is only used in `apps/backend`.

### Install backend dependencies

```bash
cd apps/backend
uv sync --all-groups
```

### Run backend API

```bash
cd apps/backend
uv run uvicorn main:app --app-dir src --reload
```

### Run backend tests

```bash
cd apps/backend
uv run pytest
```

## Frontend setup

```bash
cd apps/frontend
npm install
npm run dev
```
