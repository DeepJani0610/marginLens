# MarginLens Phase 3 Prices and Pricing Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Real gold and silver prices, saved history, and a correct current margin for every product.

**Architecture:** A market service sits between the price providers and PostgreSQL. A pure pricing engine turns a product, a rate and a duty into costs and margins. Controllers join the two.

**Tech Stack:** Node fetch, decimal.js, Prisma, Recharts.

**Spec:** `docs/superpowers/specs/2026-12-29-marginlens-design.md`

## Global Constraints
- Troy ounce = 31.1034768 g. 18K 0.750, 22K 0.916, 24K 0.999, 925 0.925.
- Snapshots store the international rate per fine gram, before duty. Duty is applied per business when read.
- Mock prices appear only with `MARKET_DATA_MODE=mock`, never as an automatic fallback, and are never mixed with real ones.
- No business data goes to a price provider. Tests never write to the shared price tables.

## Review Focus
- Provider down with a saved price: serve it marked stale. With none: 503. Task 2.
- Provider returns zero, text or a wrong symbol: treated as a failure, not saved. Task 2.
- Several people open the app at once: one provider request. Task 2.
- Selling price below cost: a negative margin, not an error. Task 1.
- A missing day of history: skipped, and the rest still loads. Task 2.

### Task 1: Pricing engine
**Files:** `server/src/pricing/engine.js`, `server/tests/engine.test.js`

**Interfaces:** Produces `domesticRate(inrPerGram, dutyPct)`, `purityRate(domestic, purity)` and `evaluateProduct(product, inrPerGram, dutyPct)` returning strings `{ metalRate, metalValue, replacementCost, marginPct, suggestedPrice }`.

- [x] Write tests with hand-worked values, see them fail, implement, see them pass

### Task 2: Market service
**Files:** `server/src/services/{priceProviders,market.repository,market.service}.js`, `server/tests/market.test.js`

**Interfaces:** Produces `createMarketService({ repo, providers, now })` with `getCurrent()`, `getSavedRates()`, `getDailySeries(metal, days)`, `backfill(days)`.

- [x] Write tests with an in-memory store, see them fail, implement, see them pass

### Task 3: Endpoints
**Files:** `server/src/{controllers,routes}/{market,margin,business}.*.js`, `server/tests/margins.test.js`

**Interfaces:** Produces `GET /api/metal-prices`, `GET /api/metal-prices/history?metal&days`, `GET /api/margins`, `GET /api/margins/:productId`, `PUT /api/business`.

- [x] Write tests including isolation, see them fail, implement, see them pass

### Task 4: Market page and current margin
**Files:** `client/src/pages/Market.jsx`, `client/src/components/PriceChart.jsx`, `client/src/pages/Products.jsx`

- [x] Implement, load real history, and check in a browser
