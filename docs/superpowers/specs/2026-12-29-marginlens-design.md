# MarginLens design

**Why:** Indian jewellers price from stale lists while bullion moves. MarginLens shows which pieces are about to stop earning enough, and what price fixes that.

**Goal:** one reliable demo journey: register, add products, live prices, forecast, projected margins, risk status, AI explanation.

**Non-goals:** microservices, queues, caches, GST invoicing, multi-currency.
**Failure would be:** invented market data, AI-made numbers, or one business seeing another's data.

## Approaches
- **Market data:** chosen: keyless `gold-api.com` (live, INR) plus `fawazahmed0/currency-api` (daily history). A keyed provider adds signup and quotas that could not be confirmed. Mock data is a labelled fallback only.
- **Gold rate:** chosen: international rate plus editable import duty (default 15%). International rate alone understates replacement cost.
- **Forecast:** chosen: damped trend with a volatility range. An LLM is ruled out as the numerical engine.

## Data
| Table | Fields |
|---|---|
| businesses | name, import duty % |
| users | business_id, name, unique email, password hash |
| products | business_id, name, metal, purity, weight, purchase cost, making charges, additional costs, selling price, minimum margin, target margin |
| metal_price_snapshots | metal, INR per gram (before duty), source, is_mock, price time |
| price_forecasts | metal, horizon, base price, estimate, low, high, method, created time |
| pricing_history | business_id, product_id, old and new selling price, metal rate, margin, changed time |

A business has many users and products; a product has many pricing_history rows. Snapshots and forecasts are shared market data. Money, weight and percentages are Decimal. Every product query filters on the business_id from the login token.

## Rules
- Troy ounce = 31.1034768 g. Purity: 18K 0.750, 22K 0.916, 24K 0.999, 925 0.925.
- Domestic rate = international rate x (1 + duty %).
- Replacement cost = domestic rate x purity x weight + making charges + additional costs. Purchase cost is shown separately and never used for replacement margin.
- Margin % = (selling price - replacement cost) / selling price x 100.
- Suggested price = projected replacement cost / (1 - target margin).
- Critical: projected margin < minimum. Warning: projected margin < target, or margin at the top of the forecast range < minimum. Healthy: otherwise.
- Target margin defaults to minimum + 5 points.
- Prices and costs are entered excluding GST.
- If a price source fails, show the last saved price marked stale.
- Gemini only explains calculated results and may not write figures; answers with figures are rejected. It is contacted only when the owner asks. Otherwise, or if it fails, show a rule-based summary labelled as not AI.

## Builder's calls
- Settings stay in the root `.env`; the server assembles the database URL from its separate fields.
- Prisma is pinned to 7.10.1 because the 8.x client is not published.
