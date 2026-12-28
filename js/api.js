// api.js  –  the "backend" of the app
// This file does three jobs:
//   1. getRates()  – get today's exchange rates (internet → saved copy → backup table)
//   2. convert()   – do the maths for any pair of currencies
//   3. getTrend()  – get old rates for the 30/90/365-day chart
//
// All providers are free and need no API key. If the first one is down,
// we simply try the next one – so one broken website can't break the app.

const BASE = "USD";                        // every rate is "per 1 US Dollar"
const ONE_HOUR = 60 * 60 * 1000;           // in milliseconds
const ONE_DAY = 24 * ONE_HOUR;
const TIMEOUT_MS = 7000;                   // give up on one request after 7 seconds

// The list of places we can ask for the latest rates.
// Each one has a url and a parse() function that turns that website's
// answer into the same simple shape: { rates: { INR: 90.1, ... }, sourceAt }
const RATE_SOURCES = [
  {
    name: "Exchange Rate API",
    url: `https://open.er-api.com/v6/latest/${BASE}`,
    parse(data) {
      if (data.result !== "success" || !data.rates) return null;
      return { rates: data.rates, sourceAt: data.time_last_update_unix * 1000 };
    },
  },
  {
    name: "Exchange Rate API (v4)",
    url: `https://api.exchangerate-api.com/v4/latest/${BASE}`,
    parse(data) {
      if (!data.rates) return null;
      return { rates: data.rates, sourceAt: (data.time_last_updated || 0) * 1000 };
    },
  },
  {
    name: "Currency API",
    url: "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
    parse(data) {
      if (!data.usd) return null;
      const rates = {};
      for (const [code, value] of Object.entries(data.usd)) rates[code.toUpperCase()] = value; // "inr" → "INR"
      return { rates, sourceAt: new Date(data.date).getTime() };
    },
  },
];

// Places we can ask for old (historical) rates.
// Frankfurter publishes European Central Bank data.
const TREND_SOURCES = [
  (start, end, from, to) => `https://api.frankfurter.dev/v1/${start}..${end}?base=${from}&symbols=${to}`,
  (start, end, from, to) => `https://api.frankfurter.app/${start}..${end}?from=${from}&to=${to}`,
];


// fetchJson – download a URL and return the JSON inside.
// The timeout makes sure the app never waits forever.
async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error("http-" + response.status);
    return await response.json();
  } finally {
    clearTimeout(timer); // always stop the timer
  }
}

// getRates – returns an object like:
//   { base:"USD", rates:{ INR:90.1, EUR:0.86, ... }, fetchedAt, sourceAt,
//     source:"Exchange Rate API", stale:false, offlineOnly:false }
//
// Order of attempts:
//   1. Saved rates younger than maxAgeMs        → use them (no internet call)
//   2. Ask each provider in RATE_SOURCES         → use the first answer, save it
//   3. All providers failed but we have an old saved copy → use it, stale:true
//   4. All failed and nothing saved              → MANUAL_RATES, offlineOnly:true
//
// This function never throws, so the app can't crash on a bad network.
async function getRates({ maxAgeMs = ONE_HOUR } = {}) {
  const cached = readStorage(STORAGE_KEYS.cache);
  const cacheIsFresh =
    cached && cached.base === BASE && Date.now() - cached.fetchedAt < maxAgeMs;

  if (cacheIsFresh) {
    return { ...cached, stale: false, offlineOnly: false };
  }

  let lastError = "no-source";
  for (const source of RATE_SOURCES) {
    try {
      const data = await fetchJson(source.url);
      const parsed = source.parse(data);
      if (!parsed) throw new Error("bad-data");

      parsed.rates[BASE] = 1; // the base is always exactly 1
      const fresh = {
        base: BASE,
        rates: parsed.rates,
        fetchedAt: Date.now(),                         // when WE downloaded it
        sourceAt: Number.isFinite(parsed.sourceAt) ? parsed.sourceAt : null, // when the provider updated it
        source: source.name,
      };
      writeStorage(STORAGE_KEYS.cache, fresh);
      return { ...fresh, stale: false, offlineOnly: false };
    } catch (error) {
      lastError = error.message; // try the next provider
    }
  }

  if (cached && cached.base === BASE) {
    return { ...cached, stale: true, offlineOnly: false, error: lastError };
  }
  return {
    base: BASE, rates: MANUAL_RATES, fetchedAt: null, sourceAt: null, source: "built-in sample",
    stale: true, offlineOnly: true, error: lastError,
  };
}

// convert – the core formula.
//
// All rates are "per 1 USD". To go from currency A to currency B:
//   1. amount ÷ rate[A]  → turns the amount into US Dollars
//   2. × rate[B]         → turns the dollars into currency B
//
// This is called a CROSS-RATE. Because every currency is measured
// against one base (USD), one table of rates works for ANY pair.
// Example: 100 EUR → INR  =  100 ÷ 0.86 × 90  =  10,465.12
//
// Returns null when a currency is missing from the table.
function convert(amount, from, to, rates) {
  if (!rates[from] || !rates[to]) return null;
  return (amount / rates[from]) * rates[to];
}

// getTrend – daily rates for the last `days` days, e.g.
//   [ { date:"2026-11-14", rate:89.8 }, { date:"2026-11-15", rate:89.9 }, ... ]
// Results are remembered for 30 minutes so switching tabs is instant.
const trendMemory = new Map();

function isoDate(date) {
  return date.toISOString().slice(0, 10); // "2026-12-14"
}

async function getTrend(from, to, days) {
  const key = `${from}-${to}-${days}`;
  const remembered = trendMemory.get(key);
  if (remembered && Date.now() - remembered.savedAt < 30 * 60 * 1000) {
    return remembered.points;
  }

  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);

  let data = null;
  for (const buildUrl of TREND_SOURCES) {
    try {
      data = await fetchJson(buildUrl(isoDate(start), isoDate(end), from, to));
      if (data && data.rates) break;
    } catch (error) {
      data = null; // try the next source
    }
  }
  if (!data || !data.rates) throw new Error("trend-unavailable");

  // data.rates looks like { "2026-11-14": { INR: 89.8 }, ... }
  const points = Object.entries(data.rates)
    .map(([date, values]) => ({ date, rate: values[to] }))
    .filter((point) => Number.isFinite(point.rate))
    .sort((a, b) => a.date.localeCompare(b.date));

  trendMemory.set(key, { points, savedAt: Date.now() });
  return points;
}

// summarise – lowest, highest, average and % change of a trend
function summarise(points) {
  const rates = points.map((point) => point.rate);
  const first = rates[0];
  const last = rates[rates.length - 1];
  return {
    min: Math.min(...rates),
    max: Math.max(...rates),
    average: rates.reduce((sum, rate) => sum + rate, 0) / rates.length,
    first,
    last,
    changePercent: ((last - first) / first) * 100,
  };
}
