// trends.js  –  the Trends page: pick any pair and see its chart

const state = { from: "USD", to: "INR" };
const trend = createTrendWidget();
let fromPicker;
let toPicker;
let swapRotation = 0;

// A few popular pairs to try with one click
const POPULAR_PAIRS = [["USD", "INR"], ["EUR", "USD"], ["GBP", "INR"], ["USD", "JPY"], ["EUR", "INR"], ["AUD", "USD"]];

function showPair() {
  savePrefs({ ...getPrefs(), from: state.from, to: state.to });  // the converter page remembers it too
  fromPicker.setValue(state.from);
  toPicker.setValue(state.to);
  trend.load(state.from, state.to);
}

function init() {
  const prefs = getPrefs();
  if (byCode(prefs.from)) state.from = prefs.from;
  if (byCode(prefs.to)) state.to = prefs.to;

  fromPicker = createPicker(document.getElementById("from-picker"), "From currency", CURRENCIES, (code) => {
    state.from = code;
    showPair();
  });
  toPicker = createPicker(document.getElementById("to-picker"), "To currency", CURRENCIES, (code) => {
    state.to = code;
    showPair();
  });

  document.getElementById("swap-btn").addEventListener("click", () => {
    [state.from, state.to] = [state.to, state.from];
    swapRotation += 180;
    document.getElementById("swap-btn").style.transform = `rotate(${swapRotation}deg)`;
    showPair();
  });

  // popular pair buttons
  const popular = document.getElementById("popular");
  popular.innerHTML = POPULAR_PAIRS.map(
    ([from, to]) => `<button type="button" class="chip" data-from="${from}" data-to="${to}">${from} → ${to}</button>`
  ).join("");
  popular.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    state.from = chip.dataset.from;
    state.to = chip.dataset.to;
    showPair();
  });

  showPair();
}

init();
