// home.js  –  the Home page: hero + converter + amount list
// Flow:  user does something → we update `state` → ask api.js for data
//        → draw the result on the page.

const els = {
  amount: document.getElementById("amount"),
  amountSymbol: document.getElementById("amount-symbol"),
  amountError: document.getElementById("amount-error"),
  chips: document.getElementById("chips"),
  swapBtn: document.getElementById("swap-btn"),
  resultLabel: document.getElementById("result-label"),
  resultValue: document.getElementById("result-value"),
  rateLine: document.getElementById("rate-line"),
  customTag: document.getElementById("custom-tag"),
  customToggle: document.getElementById("custom-toggle"),
  customRow: document.getElementById("custom-row"),
  customRate: document.getElementById("custom-rate"),
  customFromLabel: document.getElementById("custom-from-label"),
  customToLabel: document.getElementById("custom-to-label"),
  saveBtn: document.getElementById("save-btn"),
  watchBtn: document.getElementById("watch-btn"),
  refreshBtn: document.getElementById("refresh-btn"),
  statCount: document.getElementById("stat-count"),
  quickList: document.getElementById("quick-list"),
  quickSubtitle: document.getElementById("quick-subtitle"),
};

// STATE – everything the page needs to remember while it runs
const state = {
  from: "USD",
  to: "INR",
  amountText: "100",        // exactly what is typed in the box
  rates: null,              // result of getRates() – null until loaded
  useCustomRate: false,
  customRateText: "",
  latest: null,             // the last valid conversion (used by "Save")
};

let fromPicker;
let toPicker;

// Currencies shown in the "your amount in other currencies" list
const QUICK_CODES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "CHF", "SGD", "AED", "CNY"];

// INPUT CHECKING
// Turns typed text into a number, or explains what is wrong.
function parseNumber(text) {
  const cleaned = text.replace(/[,\s]/g, "");       // allow "1,000"
  if (cleaned === "") return { message: "Type an amount to convert." };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    return { message: "Use positive numbers only, like 2500 or 99.50." };
  }
  const value = Number(cleaned);
  if (value > 1e12) return { message: "That number is too large." };
  return { value };
}

// THE CONVERTER
// Which rate should we use right now: the user's own, or the live one?
function currentRate() {
  if (state.useCustomRate) {
    const custom = parseNumber(state.customRateText);
    if (custom.value > 0) return { value: custom.value, source: "manual" };
    return { message: "Type your own rate, or switch off “Use my own rate”." };
  }
  if (!state.rates) return { message: "Rates are loading…" };

  const value = convert(1, state.from, state.to, state.rates.rates);
  if (value === null) return { message: `No rate available for ${state.from} → ${state.to}.` };

  let source = "live";
  if (state.rates.offlineOnly) source = "offline";
  else if (state.rates.stale) source = "saved";
  return { value, source };
}

// Show a message instead of a result (bad amount, rates loading ...)
function showResultMessage(message) {
  els.resultLabel.textContent = message;
  els.resultValue.textContent = "—";
  els.rateLine.textContent = "";
  els.customTag.hidden = true;
}

// Recalculate and redraw the converter card.
function refreshConverter() {
  const from = byCode(state.from);
  const to = byCode(state.to);
  els.amountSymbol.textContent = from.symbol;
  els.customFromLabel.textContent = `1 ${from.code} =`;
  els.customToLabel.textContent = to.code;
  setWatchButton(isWatched());
  renderQuickList();

  const amount = parseNumber(state.amountText);
  els.amountError.hidden = !amount.message;
  els.amountError.textContent = amount.message || "";
  els.amount.setAttribute("aria-invalid", amount.message ? "true" : "false");
  els.chips.querySelectorAll(".chip").forEach((chip) => {
    chip.classList.toggle("active", Number(chip.dataset.amount) === amount.value);
  });
  state.latest = null;

  if (amount.message) return showResultMessage("Enter an amount to see the result");
  const rate = currentRate();
  if (rate.message) return showResultMessage(rate.message);

  const result = amount.value * rate.value;
  state.latest = { from, to, amount: amount.value, rate: rate.value, result, source: rate.source };

  els.resultLabel.textContent = `${formatNumber(amount.value)} ${from.name} equals`;
  els.resultValue.textContent = formatMoney(result, to);
  els.rateLine.textContent = `1 ${from.code} = ${formatRate(rate.value)} ${to.code}`;
  els.customTag.hidden = rate.source !== "manual";

  // Replay the little "pop" animation: remove the class, force the browser
  // to notice (offsetWidth), then add it again.
  els.resultValue.classList.remove("pop");
  void els.resultValue.offsetWidth;
  els.resultValue.classList.add("pop");
}

// The list on the right: the typed amount in other popular currencies.
// Same maths as the converter – convert() – just repeated for each row.
function renderQuickList() {
  const amount = parseNumber(state.amountText);
  const ready = amount.value !== undefined && state.rates !== null;

  els.quickSubtitle.textContent = ready
    ? `Based on ${formatNumber(amount.value)} ${state.from} · tap a currency to convert`
    : "Enter an amount to see this list";

  els.quickList.innerHTML = QUICK_CODES
    .filter((code) => code !== state.from)
    .slice(0, 10)
    .map((code) => {
      const currency = byCode(code);
      const value = ready ? convert(amount.value, state.from, code, state.rates.rates) : null;
      const text = value === null ? "—" : formatMoney(value, currency);
      const isSelected = code === state.to;
      return `
        <li>
          <button type="button" class="quick-row${isSelected ? " active" : ""}" data-code="${code}" aria-pressed="${isSelected}">
            ${badgeHtml(currency)}
            <span class="quick-name"><strong>${code}</strong><small>${currency.name}</small></span>
            <span class="quick-value">${text}</span>
          </button>
        </li>`;
    })
    .join("");
}

function setWatchButton(isWatched) {
  els.watchBtn.textContent = isWatched ? "★ In your watchlist" : "☆ Add to watchlist";
  els.watchBtn.setAttribute("aria-pressed", String(isWatched));
}

// Remember the current choices (all pages share them)
function rememberChoices() {
  savePrefs({ from: state.from, to: state.to, amountText: state.amountText });
}

// Called whenever the user picks a different currency
function onPairChanged() {
  rememberChoices();
  refreshConverter();
}

// RATES
async function loadRates(force = false) {
  paintStatus(describeRateStatus(null));
  setRefreshing(true);
  state.rates = await getRates({ maxAgeMs: force ? 0 : ONE_HOUR }); // never throws
  setRefreshing(false);
  paintStatus(describeRateStatus(state.rates));
  refreshConverter();
}

// SAVE TO HISTORY / WATCHLIST
function saveConversion() {
  if (!state.latest) return showToast("Enter a valid amount first");
  const { from, to, amount, rate, result, source } = state.latest;
  addConversion({ from: from.code, to: to.code, amount, rate, result, source, at: Date.now() });
  showToast("Saved to history");
}

function isWatched() {
  return getWatchlist().some((item) => item.from === state.from && item.to === state.to);
}

function toggleWatch() {
  if (state.from === state.to) return showToast("Pick two different currencies first");

  const list = getWatchlist();
  const index = list.findIndex((item) => item.from === state.from && item.to === state.to);
  if (index >= 0) {
    list.splice(index, 1);
    showToast("Removed from watchlist");
  } else {
    const rate = state.rates ? convert(1, state.from, state.to, state.rates.rates) : null;
    if (rate === null) return showToast("Rates are not ready yet");
    list.push({ from: state.from, to: state.to, lastSeenRate: rate, lastSeenAt: Date.now() });
    showToast("Added to watchlist");
  }
  saveWatchlist(list);
  setWatchButton(isWatched());
}

// EVENTS
function bindEvents() {
  els.amount.addEventListener("input", () => {
    state.amountText = els.amount.value;
    rememberChoices();
    refreshConverter();
  });

  els.chips.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    state.amountText = chip.dataset.amount;
    els.amount.value = chip.dataset.amount;
    rememberChoices();
    refreshConverter();
  });

  els.swapBtn.addEventListener("click", () => {
    [state.from, state.to] = [state.to, state.from];
    fromPicker.setValue(state.from);
    toPicker.setValue(state.to);

    // A custom rate for A→B must become 1 ÷ rate for B→A
    const custom = parseNumber(state.customRateText);
    if (state.useCustomRate && custom.value > 0) {
      state.customRateText = String(Number((1 / custom.value).toFixed(6)));
      els.customRate.value = state.customRateText;
    }
    swapRotation += 180;
    els.swapBtn.style.transform = `rotate(${swapRotation}deg)`;
    onPairChanged();
  });

  els.customToggle.addEventListener("change", () => {
    state.useCustomRate = els.customToggle.checked;
    els.customRow.hidden = !state.useCustomRate;
    if (state.useCustomRate) els.customRate.focus();
    refreshConverter();
  });
  els.customRate.addEventListener("input", () => {
    state.customRateText = els.customRate.value;
    refreshConverter();
  });

  els.refreshBtn.addEventListener("click", () => loadRates(true));
  els.saveBtn.addEventListener("click", saveConversion);
  els.watchBtn.addEventListener("click", toggleWatch);

  // tap a row in the list → it becomes the "To" currency
  els.quickList.addEventListener("click", (event) => {
    const row = event.target.closest(".quick-row");
    if (!row) return;
    state.to = row.dataset.code;
    toPicker.setValue(state.to);
    onPairChanged();
  });

  // "Start converting" scrolls down; then put the cursor in the amount box
  document.getElementById("start-btn").addEventListener("click", () => {
    setTimeout(() => els.amount.focus({ preventScroll: true }), 700);
  });

  // leaving the page: store today's rates as "last seen" for the watchlist
  window.addEventListener("pagehide", () => rememberLastSeen(state.rates));
}
let swapRotation = 0;

// START
async function init() {
  // 1. choices from last visit
  const prefs = getPrefs();
  if (byCode(prefs.from)) state.from = prefs.from;
  if (byCode(prefs.to)) state.to = prefs.to;
  if (typeof prefs.amountText === "string") state.amountText = prefs.amountText;

  // 2. choices from the link, e.g. index.html?from=EUR&to=USD&amount=50
  //    (the Watchlist and History pages link here)
  const params = new URLSearchParams(window.location.search);
  const linkFrom = (params.get("from") || "").toUpperCase();
  const linkTo = (params.get("to") || "").toUpperCase();
  const linkAmount = params.get("amount");
  if (byCode(linkFrom)) state.from = linkFrom;
  if (byCode(linkTo)) state.to = linkTo;
  if (linkAmount && parseNumber(linkAmount).value !== undefined) state.amountText = linkAmount;
  rememberChoices();

  els.amount.value = state.amountText;
  els.statCount.textContent = String(CURRENCIES.length);

  fromPicker = createPicker(document.getElementById("from-picker"), "From currency", CURRENCIES, (code) => {
    state.from = code;
    onPairChanged();
  });
  toPicker = createPicker(document.getElementById("to-picker"), "To currency", CURRENCIES, (code) => {
    state.to = code;
    onPairChanged();
  });
  fromPicker.setValue(state.from);
  toPicker.setValue(state.to);

  bindEvents();

  // first paint (rates are not here yet, so the result says "loading")
  refreshConverter();

  await loadRates();
  setInterval(() => paintStatus(describeRateStatus(state.rates)), 60 * 1000); // keep "5 min ago" fresh
}

// Shared with the watchlist page: store today's rate as "last seen" for each pair.
function rememberLastSeen(ratesInfo) {
  if (!ratesInfo || ratesInfo.offlineOnly) return;
  const updated = getWatchlist().map((item) => {
    const rate = convert(1, item.from, item.to, ratesInfo.rates);
    return rate === null ? item : { ...item, lastSeenRate: rate, lastSeenAt: Date.now() };
  });
  saveWatchlist(updated);
}

init();
