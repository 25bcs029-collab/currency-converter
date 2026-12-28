// history.js  –  the History page

const listEl = document.getElementById("history-list");
const emptyEl = document.getElementById("history-empty");
const clearBtn = document.getElementById("clear-history-btn");

// How we describe where the rate came from
const SOURCE_LABELS = {
  live: "live rate", saved: "saved rate", offline: "sample rate", manual: "custom rate",
};

function render() {
  const entries = getConversions();
  emptyEl.hidden = entries.length > 0;
  clearBtn.hidden = entries.length === 0;

  listEl.innerHTML = entries.map((entry) => {
    const from = byCode(entry.from);
    const to = byCode(entry.to);
    if (!from || !to) return "";
    // "Use again" opens the converter with this conversion filled in
    const link = `../index.html?from=${from.code}&to=${to.code}&amount=${encodeURIComponent(Number(entry.amount))}#converter`;
    return `
      <li class="history-item">
        <div class="history-main">
          <strong>${formatNumber(entry.amount)} ${from.code} → ${formatMoney(Number(entry.result), to)}</strong>
          <span class="history-meta">Rate ${formatRate(Number(entry.rate))} · ${SOURCE_LABELS[entry.source] || "saved rate"} · ${timeAgo(entry.at)}</span>
        </div>
        <a class="btn ghost small" href="${link}">Use again</a>
      </li>`;
  }).join("");
}

clearBtn.addEventListener("click", () => {
  clearConversions();
  render();
  showToast("History cleared");
});

render();
