# MarginLens

MarginLens helps Indian jewellery businesses see which products are about to stop earning enough, and what price fixes that. It combines live gold and silver prices, a likely price range for the next 7, 15 and 30 days, and each product's own costs.

## What you can do

1. Register your business and add your products.
2. See today's gold and silver prices, with import duty included.
3. See each product's margin today, its projected margin, and its margin if prices rise.
4. See which products are Critical, Warning or Healthy, and the price that reaches your target.
5. Ask Google Gemini to explain the results and suggest next steps.

## Set it up

You need Node.js 22.18 or newer and PostgreSQL.

1. Create an empty PostgreSQL database, for example `marginLens`.
2. Copy `.env.example` to `.env` in this folder and fill in the database settings. Set `JWT_SECRET` to a long random string, at least 32 characters. `GEMINI_API_KEY` is optional.
3. Install both apps and create the tables:

   ```
   npm --prefix server install
   npm --prefix client install
   npm --prefix server run db:generate
   npm --prefix server run db:migrate
   ```

4. Start each app in its own terminal, then open http://localhost:5173:

   ```
   npm --prefix server run dev
   npm --prefix client run dev
   ```

The first start downloads 180 days of price history, which takes a minute or two.

### Demo account

```
npm --prefix server run demo
```

This creates "Demo Jewellers (sample data)" with eight sample products and prints its login. Add `-- --reset` to delete that account and start again.

### Tests

```
npm --prefix server test
```

The tests use the database in `.env` and delete only the accounts they create.

## How the numbers work

| Figure | Calculation |
|---|---|
| Metal rate | International price per gram × (1 + import duty) |
| Replacement cost | Metal rate × purity × weight + making charges + additional costs |
| Margin | (Selling price − replacement cost) ÷ selling price |
| Price for target | Projected replacement cost ÷ (1 − target margin), rounded up to a rupee |

- **Purity:** 18K is 0.750, 22K is 0.916, 24K is 0.999 and 925 silver is 0.925.
- **Critical:** the projected margin is below your minimum.
- **Warning:** the projected margin is below your target, or would fall below your minimum at the top of the likely price range.
- **Healthy:** everything else.
- Purchase cost is kept for reference and is not part of these margins. All amounts exclude GST.

## Limits to know about

- **Estimates are not predictions.** The middle estimate continues the last 90 days' trend with fading strength. On about six months of history it was no more accurate than assuming today's price holds. The range is meant to hold 80% of outcomes; it held about 75% for gold, and 54% for silver at 30 days.
- **Prices are approximate.** They are international prices plus duty, not your local bullion association's rate.
- **AI only explains.** Gemini may not write figures, and answers with figures are rejected. It is contacted only when you press "Get AI insights". Names, selling prices, costs and margins of products at risk are then sent to Google.

## Where the data comes from

- Live prices: [gold-api.com](https://gold-api.com)
- Daily history: [fawazahmed0/currency-api](https://github.com/fawazahmed0/exchange-api)

Neither needs a key or guarantees availability. If one fails, the last saved price is shown with a notice. To work offline, set `MARKET_DATA_MODE=mock`; those prices are labelled as samples.

## Project layout

```
client/          React app (pages, components, api)
server/src/      Express API (routes, controllers, services)
server/src/pricing/   Margin, forecast and risk calculations
server/prisma/   Database schema and migrations
docs/            Design and build plans
```
