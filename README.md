# Lilac Exchange — Currency Exchange Rate Converter
> Web Development Individual Project (Project 29) | Batch 2025–28

## Live Demo
- Netlify: https://lilac-currencyconverter.netlify.app
- Vercel: https://lilac-currencyconverter.vercel.app

## Problem Statement
People who travel, shop online or send money abroad need a quick, trustworthy way to see what an amount is worth in another currency, and to know how fresh that rate is. Lilac Exchange converts between 40+ currencies, shows how old each rate is, and keeps working when the internet drops.

## Student
| Name | Class | Trainer |
|---|---|---|
| Jefrina A | BSc CS 2 A | Mr. Dhileeban |

## Features
- [x] Live rates with a localStorage cache (1 hour) and a timestamp
- [x] Cross-rate conversion — one USD-based table works for any pair
- [x] Rate freshness indicator (green < 1 h, amber < 24 h, red older or offline)
- [x] Offline banner; saved rates or built-in sample rates when the network fails
- [x] Searchable currency pickers, swap button, quick amounts (100 / 500 / 1,000 / 10,000)
- [x] Correct number formatting per currency (`Intl.NumberFormat`, e.g. ₹1,23,456.78 vs $123,456.78)
- [x] Manual override: type your own rate, result is labelled “Custom rate”
- [x] 30 / 90 / 365-day trend chart (hand-drawn on `<canvas>`) with hover tooltip, lowest / highest / average / % change
- [x] Watchlist with change since your last visit
- [x] Conversion history with the rate and source used, “Use again” button
- [x] Five separate pages: Convert, Trends, Watchlist, History, Contact
- [x] “Your amount in other currencies” list beside the converter — tap a row to convert to it
- [x] Contact form that really emails the site owner (via FormSubmit.co, no server needed)
- [x] Backup data sources: if one rate provider is down the next one is tried automatically
- [x] Responsive (375 / 768 / 1024 / 1440 px), keyboard friendly, labelled controls
- [ ] Fee / spread simulation (stretch goal, planned)

## Tech Stack
HTML5, CSS3 (Grid, Flexbox, custom properties), Vanilla JavaScript (ES6, async/await, fetch, Canvas), localStorage. Scripts are plain `<script>` files, so the site also works when `index.html` is opened by double-click. **No frameworks and no libraries.**

## Folder Structure
```
currency-converter/
├── index.html             Home: hero + converter (left) + your amount in other currencies (right)
├── pages/
│   ├── trends.html        any pair, 30/90/365-day chart
│   ├── watchlist.html     followed pairs + change since last visit
│   ├── history.html       saved conversions
│   └── contact.html       contact form (sends an email)
├── css/
│   ├── style.css          main styles + design system (colour variables)
│   └── responsive.css     media queries only
├── js/                    (loaded in this order)
│   ├── currencies.js      currency list + backup sample rates
│   ├── storage.js         localStorage helpers
│   ├── api.js             "backend": getRates, convert, getTrend, summarise
│   ├── ui.js              formatting, currency dropdown, status badge, toast
│   ├── chart.js           canvas line chart (Trends page)
│   ├── trend-widget.js    the chart box on the Trends page
│   ├── app.js             runs on every page (mobile menu)
│   └── home.js / trends.js / watchlist.js / history.js / contact.js   one per page
├── assets/ (images, icons, fonts)
├── docs/ (proposal.md, study-notes.md)
├── data/
├── netlify.toml
├── vercel.json
├── .gitignore
└── README.md
```

## How to Run Locally
Just double-click `index.html`, or right-click it in VS Code and choose **Open with Live Server**. Both work.

## Contact Form
A website cannot send email by itself, so the form uses a free “form to email” service that delivers to `25bcs029@kgcas.com` (set in one place: `CONTACT_EMAIL` in `js/contact.js`).

**Option 1 – FormSubmit (default, no account).** The first time the form is used, FormSubmit emails an activation link to that address. Click it once (check spam), then send again. The page tells the visitor when this step is needed.

**Option 2 – Web3Forms (if option 1 gives trouble).** Go to web3forms.com, enter the email address, and they email you an access key. Paste it into `WEB3FORMS_KEY` at the top of `js/contact.js`. No activation click is needed.

If sending fails, the page shows the exact reason and a button that opens the visitor's own email app with the message already written.

## API Used
| | Latest rates | Trend history |
|---|---|---|
| Provider | Exchange Rate API (open access). Backups: Exchange Rate API v4, Currency API (jsDelivr) | Frankfurter (European Central Bank data). Backup: older Frankfurter address |
| Endpoint | `https://open.er-api.com/v6/latest/USD` | `https://api.frankfurter.dev/v1/{start}..{end}?base=…&symbols=…` |
| Key | none needed | none needed |
| Limits | rate-limited, updates about once a day | free, no key |
| If it fails | saved rates are shown with a warning; if nothing is saved, built-in sample rates are shown with a red “offline” label | the chart area explains that the trend is unavailable |

Rates are **indicative only and not financial advice**. They are not real-time interbank rates. Trend history covers the major currencies the ECB publishes.

## Known Limitations
- Data is stored in the browser's localStorage and is not synced across devices.
- Trend history is not available for every currency (for example some Gulf, African and South Asian currencies).
- Built-in offline rates are approximate sample values.

## AI Tool Usage Declaration
- Tool used: Claude (Anthropic) generated the first version of the code
  from my requirements and the project handbook.
- What I studied / changed / wrote myself: I changed the color palettes,
  added 36 currencies, changed the rate cache time to 30 minutes and tested
  how the freshness badge responds, wrote the fee simulation feature myself,
  wrote the testing document, and handled GitHub commits and deployment
  to Netlify and Vercel. I studied how the contact form works (`contact.js`): how the fields are validated, how the message is sent to the email service (FormSubmit), and how the "open in my email app" fallback works. I also set it up to deliver to my own email address and tested it.
- Sections I can explain line by line: api.js (rates, cache, convert,
  offline fallback), storage.js, and the fee simulation in home.js.

## Acknowledgements
- Layout inspired by a currency-exchange landing page design shared as a visual reference; all HTML, CSS and JavaScript here is written from scratch.
- Live rates: [Exchange Rate API](https://www.exchangerate-api.com). Trend data: [Frankfurter](https://frankfurter.dev).
- Reference: MDN Web Docs (`Intl.NumberFormat`, Canvas API, `fetch`, `localStorage`).