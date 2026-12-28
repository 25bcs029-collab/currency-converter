// watchlist.js  –  the Watchlist page
// Each watchlist item is saved as { from, to, lastSeenRate, lastSeenAt }.
// "Change since your last visit" = (rate now − lastSeenRate) ÷ lastSeenRate × 100.
// When you leave the page we save today's rate as the new lastSeenRate.

const state = { from: "USD", to: "INR", rates: null };
const listEl = document.getElementById("watch-list");
const emptyEl = document.getElementById("watch-empty");
let fromPicker;
let toPicker;
let swapRotation = 0;

// Draw every watchlist card with today's rate and the change
function render() {
  const items = getWatchlist().map((item) => {
    const rate = state.rates ? convert(1, item.from, item.to, state.rates.rates) : null;
    const change = rate !== null && item.lastSeenRate
      ? ((rate - item.lastSeenRate) / item.lastSeenRate) * 100
      : null;
    return { ...item, rate, change };
  });

  emptyEl.hidden = items.length > 0;
  listEl.innerHTML = items.map((item, index) => {
    let changeHtml = `<span class="change flat">No change data yet</span>`;
    if (item.change !== null) {
      const rounded = Number(item.change.toFixed(2));
      const cls = rounded > 0 ? "up" : rounded < 0 ? "down" : "flat";
      const arrow = rounded > 0 ? "▲" : rounded < 0 ? "▼" : "•";
      changeHtml = `<span class="change ${cls}">${arrow} ${Math.abs(rounded).toFixed(2)}% since your last visit</span>`;
    }
    const rateText = item.rate === null ? "—" : `${formatRate(item.rate)} ${item.to}`;
    const link = `../index.html?from=${item.from}&to=${item.to}#converter`;
    return `
      <li class="watch-card">
        <a class="watch-main" href="${link}" aria-label="Open ${item.from} to ${item.to} in the converter">
          <span class="watch-pair">${item.from} → ${item.to}</span>
          <span class="watch-rate">${rateText}</span>
          ${changeHtml}
        </a>
        <button type="button" class="icon-btn" data-remove="${index}" aria-label="Remove ${item.from} to ${item.to} from the watchlist">✕</button>
      </li>`;
  }).join("");
}

async function loadRates(force = false) {
  paintStatus(describeRateStatus(null));
  setRefreshing(true);
  state.rates = await getRates({ maxAgeMs: force ? 0 : ONE_HOUR });
  setRefreshing(false);
  paintStatus(describeRateStatus(state.rates));
  render();
}

function addPair() {
  if (state.from === state.to) return showToast("Pick two different currencies");
  const list = getWatchlist();
  if (list.some((item) => item.from === state.from && item.to === state.to)) {
    return showToast("That pair is already in your watchlist");
  }
  const rate = state.rates ? convert(1, state.from, state.to, state.rates.rates) : null;
  if (rate === null) return showToast("Rates are not ready yet");

  list.push({ from: state.from, to: state.to, lastSeenRate: rate, lastSeenAt: Date.now() });
  saveWatchlist(list);
  render();
  showToast("Added to watchlist");
}

// when the visitor leaves, today's rates become the new "last seen"
function rememberLastSeen() {
  if (!state.rates || state.rates.offlineOnly) return;
  const updated = getWatchlist().map((item) => {
    const rate = convert(1, item.from, item.to, state.rates.rates);
    return rate === null ? item : { ...item, lastSeenRate: rate, lastSeenAt: Date.now() };
  });
  saveWatchlist(updated);
}

function init() {
  fromPicker = createPicker(document.getElementById("from-picker"), "From currency", CURRENCIES, (code) => { state.from = code; });
  toPicker = createPicker(document.getElementById("to-picker"), "To currency", CURRENCIES, (code) => { state.to = code; });
  fromPicker.setValue(state.from);
  toPicker.setValue(state.to);

  document.getElementById("swap-btn").addEventListener("click", () => {
    [state.from, state.to] = [state.to, state.from];
    fromPicker.setValue(state.from);
    toPicker.setValue(state.to);
    swapRotation += 180;
    document.getElementById("swap-btn").style.transform = `rotate(${swapRotation}deg)`;
  });
  document.getElementById("add-btn").addEventListener("click", addPair);
  document.getElementById("refresh-btn").addEventListener("click", () => loadRates(true));

  listEl.addEventListener("click", (event) => {
    const remove = event.target.closest("[data-remove]");
    if (!remove) return;
    const list = getWatchlist();
    list.splice(Number(remove.dataset.remove), 1);
    saveWatchlist(list);
    render();
    showToast("Removed from watchlist");
  });

  window.addEventListener("pagehide", rememberLastSeen);

  render();           // first paint without rates ("—")
  loadRates();        // then fill in the live numbers
  setInterval(() => paintStatus(describeRateStatus(state.rates)), 60 * 1000);
}

init();
