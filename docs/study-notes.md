# Study notes — understand the backend

## The big picture
```
user types / clicks
      │
   page script (home.js, trends.js ...) ── keeps `state`, decides what to do
      │  ├── api.js      get rates, do the maths, get trend data
      │  ├── storage.js  save / load from localStorage (shared by all pages)
      │  ├── ui.js       formatting, dropdown, status badge
      │  └── chart.js    draw the trend line on the canvas
```
Rule: **api.js and storage.js never touch the page. ui.js and chart.js only draw.**
All JS files are plain scripts loaded with `<script>` tags in a fixed order (see the bottom of each HTML page), so a function written in `api.js` can be called from `home.js`.

**Why the pages share data:** every page reads the same localStorage, so a pair you add on Home appears on the Watchlist page, and a saved conversion appears on the History page. Links such as `index.html?from=EUR&to=USD&amount=50` carry a choice from one page to another (`URLSearchParams` in home.js).

## 1. How rates are fetched (`getRates` in api.js)
1. Look in localStorage (`fx:cache`). If the saved rates are younger than 1 hour → use them. No internet call.
2. Otherwise `fetch()` fresh rates from the first provider in `RATE_SOURCES`; if that provider fails, try the next one. Save the first good answer with `fetchedAt = Date.now()`.
3. If every provider fails but old rates exist → use the old ones and set `stale: true` (the app shows a warning).
4. If nothing was ever saved → use `MANUAL_RATES` and set `offlineOnly: true`.

It never throws an error, so the app can't crash because of the network. `fetchJson` also has an 8-second timeout so there is never an infinite spinner.

## 2. Cross-rates (`convert`)
Every rate is “units of this currency per 1 USD”. To convert A → B:
```
result = amount ÷ rate[A] × rate[B]
```
Example with rate[EUR] = 0.86 and rate[INR] = 90: 100 EUR → 100 ÷ 0.86 × 90 = 10,465.12 INR.
**Why one table is enough:** every currency is measured against the same base, so any pair can be reached by going through the base. With 43 currencies you need 1 request, not 43 × 42 = 1,806 pairs.
Test: (USD→EUR) must equal (USD→INR) ÷ (EUR→INR) — both give 0.86 here.

## 3. Freshness colours (`updateStatus` in app.js)
Age = now − `fetchedAt`. Under 1 hour → green. Under 24 hours → amber. Older, or offline → red. If a refresh failed we never show green.

## 4. Formatting money (`formatMoney` in ui.js)
`Intl.NumberFormat(locale, { style:"currency", currency:"INR" })` knows the symbol, decimal rules and digit grouping. `en-IN` gives ₹1,23,456.78, `en-US` gives $123,456.78. Building these strings by hand is error-prone (lakh grouping, JPY has no decimals, KWD has three), so we let the browser do it.

## 5. Trend chart (`getTrend`, `summarise`, `drawChart`)
`getTrend` asks Frankfurter for one rate per day and returns `[{date, rate}]`. `summarise` finds min, max, average and % change = (last − first) ÷ first × 100. `drawChart` converts each rate to an x/y pixel position and draws lines on a `<canvas>`; `pointIndexAt` finds the point nearest to the mouse for the tooltip.

## 6. Watchlist “change since last visit”
When you leave the page (`pagehide`) we save today's rate as `lastSeenRate`. Next visit: change % = (rate now − lastSeenRate) ÷ lastSeenRate × 100.

## Likely viva questions
- What is a cross-rate, and why does one base-currency table suffice? → section 2
- Why `Intl.NumberFormat` instead of building strings by hand? → section 4
- How do you decide if a cached rate is too old? → section 3
- What happens with no internet? → section 1
- Why cache at all? → free APIs have request limits; caching avoids hitting them and makes the app faster.

## 7. The contact form (contact.js)
A web page cannot send email on its own (that needs a server). We use FormSubmit.co: `fetch()` sends the form as JSON to `https://formsubmit.co/ajax/<email>`, and the service emails it to that address. The code first validates the fields (name, email format, message length), ignores hidden "honeypot" input (bots fill it, people don't), shows "Sending…", then shows a success message, or the exact reason it failed (activation needed, refused, no network) plus a `mailto:` link as a backup.
