# MarginLens Phase 5 AI Insights Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gemini explains the calculated risks in plain language and suggests actions, without ever supplying a number.

**Architecture:** The insight service takes the margin results, picks the products at risk and builds rule-based text. On request it sends the facts to Gemini, checks the answer, and swaps in the AI text. Figures always come from the margin engine.

**Tech Stack:** @google/genai, zod.

**Spec:** `docs/superpowers/specs/2026-12-29-marginlens-design.md`

## Global Constraints
- `GET /api/insights` never contacts Google. Only `POST /api/insights` does, after the owner presses a button.
- Sent: product name, metal, purity, selling price, replacement cost, margins, limits, price estimates. Never sent: people's names, emails, business name, purchase cost, ids.
- AI text containing a figure, or covering the wrong products, is rejected as a whole.
- Rule-based text is always labelled as not AI.
- No commits until the user asks.

## Review Focus
- Gemini slow or down: backup model, then rule-based text with a clear message. Task 1.
- AI invents a price or percentage: rejected. Task 1.
- Product edited after insights were made: old AI text is not reused. Task 1.
- Repeated clicks: one request. Task 1.
- A product name containing digits or instructions: accepted as a name only. Task 1.

### Task 1: Service and endpoints
**Files:** `server/src/services/{gemini,insight.service,insight.text}.js`, insight controller and route, `server/tests/insights.test.js`

**Interfaces:** Produces `createGemini({ apiKey, models })` with `generate({ instructions, facts, schema, check })` returning `{ result, model }`; `createInsightService({ ai })` with `read(margins, forecasts, businessId)` and `generate(...)`.

- [x] Write tests with a fake AI, see them fail, implement, see them pass
- [x] Run once against Gemini with sample products

### Task 2: AI Insights page
**Files:** `client/src/pages/Insights.jsx`

- [x] Implement and check in a browser, including the failure state
