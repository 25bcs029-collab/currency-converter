// ui.js  –  helpers shared by every page: formatting, the currency
//           dropdown, the rate-status badge and pop-up messages
// Rule of this app: helpers like these only format and draw. The page
// scripts (home.js, trends.js ...) make the decisions.
//
// We build some HTML with template strings. That is safe here because we
// only put in our own data (currency names, formatted numbers), never raw
// text typed by the visitor.

/* ============================================================
   1. Formatting helpers
   ============================================================ */

// Money, written the way that currency's country writes it.
// Intl.NumberFormat does the hard work: symbols, commas, lakh grouping
// (₹1,23,456.78 vs $123,456.78) – no manual string tricks needed.
function formatMoney(value, currency) {
  const options = {
    style: "currency",
    currency: currency.code,
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  };
  // A tiny amount would show as "0.00", which is misleading – show more digits.
  if (value !== 0 && Math.abs(value) < Math.pow(10, -currency.decimals)) {
    options.maximumFractionDigits = 6;
  }
  return new Intl.NumberFormat(currency.locale, options).format(value);
}

// A plain number with commas, e.g. 12345.5 → "12,345.5"
function formatNumber(value) {
  return Number(value).toLocaleString("en-US", { maximumFractionDigits: 6 });
}

// An exchange rate: big rates need fewer decimals than small ones.
function formatRate(value) {
  if (!Number.isFinite(value)) return "—";
  const digits = value >= 100 ? 2 : value >= 1 ? 4 : 6;
  return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

// "2026-11-14" → "14 Nov"  (or "14 Nov 2026" when style is "long")
function formatDate(isoDate, style = "short") {
  const date = new Date(isoDate + "T00:00:00");
  const options = {
    short: { day: "numeric", month: "short" },
    long: { day: "numeric", month: "short", year: "numeric" },
    month: { month: "short", year: "2-digit" },
  }[style];
  return date.toLocaleDateString("en-GB", options);
}

// 5 minutes ago → "5 min ago"
function timeAgo(timestamp) {
  const minutes = Math.round((Date.now() - timestamp) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} days ago`;
}

/* ============================================================
   2. Round currency badge (a pastel circle with the symbol)
   ============================================================ */
function badgeColor(code) {
  let hash = 0;
  for (const letter of code) hash = (hash * 31 + letter.charCodeAt(0)) % 360;
  const hue = 230 + (hash % 110); // stay in the blue → purple → pink range
  return `hsl(${hue} 80% 90%)`;
}
function badgeHtml(currency) {
  return `<span class="badge" style="background:${badgeColor(currency.code)}">${currency.symbol}</span>`;
}

/* ============================================================
   3. Currency dropdown – a button that opens a searchable list
   ============================================================ */
function createPicker(container, label, currencies, onSelect) {
  container.innerHTML = `
    <button type="button" class="picker-btn" aria-expanded="false"></button>
    <div class="picker-panel" hidden>
      <input type="search" class="picker-search" placeholder="Search currency or country…" aria-label="Search currency or country" autocomplete="off">
      <ul class="picker-list"></ul>
    </div>`;

  const button = container.querySelector(".picker-btn");
  const panel = container.querySelector(".picker-panel");
  const search = container.querySelector(".picker-search");
  const list = container.querySelector(".picker-list");
  let selected = currencies[0];

  // Show the chosen currency on the button
  function setValue(code) {
    selected = byCode(code) || selected;
    button.innerHTML = `${badgeHtml(selected)}
      <span class="picker-text"><strong>${selected.code}</strong><small>${selected.name}</small></span>
      <span class="chevron" aria-hidden="true">▾</span>`;
    button.setAttribute("aria-label", `${label}: ${selected.name}. Press to change`);
  }

  // Fill the list, keeping only currencies that match what was typed
  function fillList(filter = "") {
    const text = filter.trim().toLowerCase();
    const matches = currencies.filter(
      (c) =>
        c.code.toLowerCase().includes(text) ||
        c.name.toLowerCase().includes(text) ||
        c.country.toLowerCase().includes(text)
    );
    list.innerHTML = matches.length
      ? matches.map((c) => `
          <li><button type="button" class="picker-option" data-code="${c.code}">
            ${badgeHtml(c)}<span><strong>${c.code}</strong> <small>${c.name} · ${c.country}</small></span>
          </button></li>`).join("")
      : `<li class="picker-empty">No currency found</li>`;
  }

  function open() {
    search.value = "";
    fillList();
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    search.focus();
  }
  function close() {
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
  }
  function choose(code) {
    setValue(code);
    close();
    onSelect(code);
  }

  button.addEventListener("click", () => (panel.hidden ? open() : close()));
  search.addEventListener("input", () => fillList(search.value));
  search.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {              // Enter picks the first match
      const first = list.querySelector(".picker-option");
      if (first) choose(first.dataset.code);
    }
  });
  list.addEventListener("click", (event) => {
    const option = event.target.closest(".picker-option");
    if (option) choose(option.dataset.code);
  });
  container.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { close(); button.focus(); }
  });
  document.addEventListener("click", (event) => {
    if (!container.contains(event.target)) close(); // click outside closes it
  });

  setValue(currencies[0].code);
  return { setValue };
}

/* ============================================================
   4. Rate status badge (green / amber / red) + banner
   ============================================================ */
// Turns the result of getRates() into words and a colour.
function describeRateStatus(info) {
  if (!info) {
    return { level: "loading", text: "Fetching rates…", title: "", banner: "" };
  }
  if (info.offlineOnly) {
    return {
      level: "red",
      text: "Offline · sample rates",
      title: "No live rates could be loaded",
      banner: "You’re offline, so built-in sample rates are being used. They are only approximate. Reconnect and press Refresh for live rates.",
    };
  }

  // Green: younger than 1 hour · Amber: younger than 1 day · Red: older
  const age = Date.now() - info.fetchedAt;
  let level = age < ONE_HOUR ? "green" : age < ONE_DAY ? "amber" : "red";
  if (info.stale && level === "green") level = "amber"; // we could not refresh

  const label = info.stale ? "Saved rates" : "Live rates";
  const providerTime = info.sourceAt ? new Date(info.sourceAt).toLocaleString() : "unknown";
  return {
    level,
    text: `${label} · ${timeAgo(info.fetchedAt)}`,
    title: `Source: ${info.source || "unknown"}. Provider last updated: ${providerTime}`,
    banner: info.stale
      ? `Couldn’t reach the rate servers, so you’re seeing saved rates from ${timeAgo(info.fetchedAt)}.`
      : "",
  };
}

// Paint that description onto the pill and banner elements of the page.
function paintStatus(status) {
  const pill = document.getElementById("status-pill");
  const text = document.getElementById("status-text");
  const banner = document.getElementById("banner");
  if (pill) {
    pill.className = `pill pill-${status.level}`;
    pill.title = status.title;
  }
  if (text) text.textContent = status.text;
  if (banner) {
    banner.hidden = !status.banner;
    banner.textContent = status.banner;
  }
}

function setRefreshing(isBusy) {
  const button = document.getElementById("refresh-btn");
  if (!button) return;
  button.disabled = isBusy;
  button.textContent = isBusy ? "Refreshing…" : "Refresh";
}

/* ============================================================
   5. Small pop-up message at the bottom of the screen
   ============================================================ */
let toastTimer;
function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
}
