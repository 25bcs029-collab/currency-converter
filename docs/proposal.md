# Project Proposal — Lilac Exchange (Currency Exchange Rate Converter)

**Problem statement:** Travellers and online shoppers need to know what an amount is worth in another currency and how fresh the rate is.

**Target user:** Students, travellers and freelancers dealing with foreign money.

## Features
**Must-have:** live rates with cache + timestamp · cross-rate conversion · freshness indicator (green/amber/red) · offline banner and fallback rates · 30/90/365-day trend chart · watchlist with change since last visit · quick amount chips · per-currency formatting · manual custom rate · conversion history.
**Good-to-have:** searchable currency pickers, swap animation, toast messages.
**Out of scope:** accounts, real money transfers, server-side code.

## Screens
Single page with four sections: Converter, Trend, Watchlist, History.

## Data model (localStorage)
- `fx:cache` → `{ base, rates, fetchedAt, sourceAt }`
- `fx:watch` → `[{ from, to, lastSeenRate, lastSeenAt }]`
- `fx:history` → `[{ from, to, amount, rate, result, source, at }]`
- `fx:prefs` → `{ from, to, amountText }`

## APIs
Exchange Rate API (latest rates, keyless) and Frankfurter (history, keyless).

## Risks
API downtime (mitigated by cache + sample rates), free-tier limits (cache for 1 hour), history missing for some currencies (clear message).
