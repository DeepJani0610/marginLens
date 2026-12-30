# MarginLens Phase 1 Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Two running apps that talk to each other and to PostgreSQL, with a validated schema and no migrations applied.

**Architecture:** A Vite React client calls an Express API through the `/api` dev proxy. The API reaches PostgreSQL through Prisma and its pg adapter.

**Tech Stack:** Node 26, Express 5, Prisma 7.10.1, Vite 8, React 19, Tailwind 4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-29-marginlens-design.md`

## Global Constraints
- JavaScript only. Secrets only in the root `.env`, never logged or sent to the client.
- `prisma` and `@prisma/client` pinned to exactly 7.10.1.
- Never drop or reset the database. No migrations in this phase.
- Later phases get their own plan: 2 auth and products, 3 prices and pricing engine, 4 forecasts and risk, 5 Gemini, 6 full dashboard.

## Review Focus
- Password with URL-special characters (`@ : / #`): must still connect. Task 1.
- Missing database setting: startup names the missing setting without printing values. Task 1.
- PostgreSQL stopped: health returns 503 without credentials or a stack trace. Task 2.
- Malformed JSON body: returns 400 JSON, not an HTML error. Task 2.
- API stopped: the client shows it as unreachable, not a blank page. Task 3.

### Task 1: Configuration and schema
**Files:** Create `.gitignore`, `.env.example`, `server/src/config/env.js`, `server/src/config/prisma.js`, `server/prisma.config.js`, `server/prisma/schema.prisma`. Test: `server/tests/env.test.js`

**Interfaces:** Produces `buildDatabaseUrl(env): string`, `env` (`port`, `databaseUrl`, `clientOrigin`), and `prisma`.

- [x] Write tests: special characters round-trip through `buildDatabaseUrl`; a missing field throws an error naming it and not the password
- [x] Run `npm test` in `server`; expect failure, module missing
- [x] Implement the config and schema
- [x] Run `npm test`, `npx prisma validate`, `npx prisma generate`; expect success

### Task 2: API and health check
**Files:** Create `server/src/app.js`, `server/src/server.js`, `server/src/routes/health.routes.js`, `server/src/controllers/health.controller.js`, `server/src/middleware/error.js`, `server/src/utils/httpError.js`. Test: `server/tests/app.test.js`

**Interfaces:** Consumes `prisma`. Produces `createApp({ checkDatabase }): Express`; `GET /api/health` returns `{ status, database }`; errors return `{ error: { message } }`.

- [x] Write tests: 200 `{status:'ok',database:'connected'}`; 503 `{status:'degraded',database:'unavailable'}` with no error detail; unknown route 404 JSON; malformed JSON 400 JSON
- [x] Run `npm test`; expect failure
- [x] Implement, then run `npm test`; expect success

### Task 3: Client shell
**Files:** Create `client/` Vite app: `vite.config.js`, `components.json`, `src/index.css`, `src/lib/utils.js`, `src/api/client.js`, `src/components/ui/card.jsx`, `src/pages/SystemStatus.jsx`, `src/App.jsx`, `src/main.jsx`

**Interfaces:** Consumes `GET /api/health`. Produces the axios instance `api` and navy/gold theme tokens.

- [x] Implement a status page showing API and database state, including unreachable
- [x] Run `npm run build`; expect success
- [x] Start both apps and request `/api/health` through port 5173; expect `connected`
