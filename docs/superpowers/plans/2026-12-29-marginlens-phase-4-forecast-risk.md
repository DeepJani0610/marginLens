# MarginLens Phase 4 Forecast and Risk Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show which products are likely to miss their margin in 7, 15 or 30 days, and the price that fixes it.

**Architecture:** A pure forecast function works on the daily series. A forecast service adds saving. The margin service runs the existing engine at today's, estimated and top-of-range rates, then classifies.

**Tech Stack:** decimal.js, Prisma, Recharts.

**Spec:** `docs/superpowers/specs/2026-12-29-marginlens-design.md`

## Global Constraints
- Horizons are exactly 7, 15 and 30 days. The range is meant to hold 80% of outcomes.
- Critical: projected margin < minimum. Warning: projected < target, or top-of-range margin < minimum. Healthy: otherwise.
- Suggested price = projected replacement cost / (1 - target margin), rounded up to a whole rupee.
- Forecasts are labelled as estimates. Sample data is labelled on every page that uses it.
- No commits until the user asks.

## Review Focus
- Fewer than 30 days of history: current margins still show, projections say unavailable. Tasks 1 and 2.
- Margin exactly at the minimum or target: not below it. Task 1.
- Falling prices: estimate is lower, but top-of-range risk still flags. Task 1.
- Missing days in the series: volatility is not inflated. Task 1.
- Unsupported horizon: 400. Task 2.

### Task 1: Forecast and risk rules
**Files:** `server/src/pricing/{forecast,risk}.js`, `server/tests/forecast.test.js`

**Interfaces:** Produces `forecastPrices(series, horizons)` returning `[{ horizonDays, estimate, low, high, changePct }]` or `null`, and `classifyRisk({ projected, worstCase, minimum, target })` returning `{ status, reason }`.

- [x] Write tests, see them fail, implement, see them pass
- [x] Backtest on the saved history against a no-change baseline

### Task 2: Service and endpoints
**Files:** `server/src/services/forecast.{service,repository}.js`, `server/src/services/margin.service.js`, forecast controller and route, `server/tests/{forecast,margins}.test.js`

**Interfaces:** Produces `createForecastService({ market, repo, now }).getForecasts()`, `GET /api/forecasts`, and `GET /api/margins?days=7|15|30` with `projected`, `worstCase`, `marginChange`, `risk` and `summary`.

- [x] Write tests, see them fail, implement, see them pass

### Task 3: Screens
**Files:** `client/src/pages/{MarginAnalysis,Market,Products}.jsx`, `client/src/components/{PriceChart,PriceNotice,RiskBadge,Choice}.jsx`

- [x] Implement and check in a browser on desktop and phone widths
