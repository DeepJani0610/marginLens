# MarginLens Phase 2 Auth and Products Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An owner can register, log in and manage only their own products.

**Architecture:** Express routes call thin controllers and Prisma services. A JWT identifies the user; the business is looked up from the database on each request. React keeps the token and guards routes.

**Tech Stack:** Prisma 7.10.1, zod, bcrypt, jsonwebtoken, React Router, shadcn UI.

**Spec:** `docs/superpowers/specs/2026-12-29-marginlens-design.md`

## Global Constraints
- Never reset the database: generate with `--create-only`, review, apply with `migrate deploy`.
- Tests delete only the businesses they create.
- Decimals travel as strings in JSON. Errors are `{ error: { message, fields? } }`.
- A business_id in a request body is always ignored.

## Review Focus
- Another business's product id: 404 for update and delete, never 403. Task 2.
- Same email in different letter case: 409 on register, works on login. Task 1.
- Password over bcrypt's 72 bytes: rejected, not truncated. Task 1.
- Gold with 925 purity, or target below minimum: 400 naming the field. Task 2.
- Expired or deleted login: 401, and the client returns to the login page. Tasks 1 and 3.

### Task 1: Tables and authentication
**Files:** `server/prisma/migrations/`, `server/src/{services/auth.service,controllers/auth.controller,routes/auth.routes,middleware/auth,middleware/validate,utils/schemas}.js`, `server/tests/auth.test.js`

**Interfaces:** Produces `requireAuth` (sets `req.user = { id, businessId }`), `validate(schema)` (sets `req.body`), `POST /api/auth/register|login` returning `{ token, user }`, `GET /api/auth/me` returning `{ user }`.

- [x] Generate, review and apply the migration, with CHECK constraints for purity, positive amounts and margins
- [x] Write auth tests, see them fail, implement, see them pass

### Task 2: Product CRUD
**Files:** `server/src/{services/product.service,controllers/product.controller,routes/product.routes}.js`, `server/tests/products.test.js`

**Interfaces:** Consumes `requireAuth`, `validate`. Produces `GET|POST /api/products`, `PUT|DELETE /api/products/:id`. Creating a product or changing its selling price writes a pricing_history row.

- [x] Write CRUD, validation and isolation tests, see them fail, implement, see them pass

### Task 3: Login and product screens
**Files:** `client/src/{context/AuthContext,components/AppLayout,components/ProductForm,pages/AuthPage,pages/Products,App}.jsx`

- [x] Implement, build, and drive register, add, edit, search, delete and logout in a browser
