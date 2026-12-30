# MarginLens Phase 6 Dashboard and Demo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A home page that tells the whole story at a glance, a labelled demo account, and setup steps a newcomer can follow.

**Architecture:** The dashboard combines existing endpoints; no new API. The demo script uses the same services as the app.

**Tech Stack:** React, Recharts, existing services.

**Spec:** `docs/superpowers/specs/2026-12-29-marginlens-design.md`

## Global Constraints
- The dashboard never contacts Gemini by itself.
- Demo data is labelled as sample in the business and product names.
- The demo script never touches any other account, and replaces its own only with `--reset`.
- No commits until the user asks.

## Review Focus
- One data source fails: the rest of the dashboard still shows. Task 1.
- New owner with no products: a clear first step. Task 1.
- Negative margins and long names in the chart. Task 1.
- Demo script run twice: refuses instead of duplicating. Task 2.
- Fresh copy of the project: README steps work as written. Task 2.

### Task 1: Dashboard
**Files:** `client/src/pages/Dashboard.jsx`, `client/src/components/{MarginChart,PriceHistory,Change}.jsx`

- [x] Implement, make it the home page, check in a browser

### Task 2: Demo account and README
**Files:** `server/scripts/seed-demo.js`, `server/tests/demo.test.js`, `README.md`

**Interfaces:** Produces `buildDemoProducts(rates, dutyPct)` returning valid product input.

- [x] Write the test, see it fail, implement, see it pass
- [x] Follow the README in a fresh copy

### Task 3: Whole journey
- [x] Register, add products, see prices, projections, risks and AI advice in one browser run
