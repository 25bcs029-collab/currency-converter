// trend-widget.js  –  the whole "rate trend" box in one place
// The Home page and the Trends page both show the same chart box, so the
// code lives here once. The box expects these ids in the HTML:
//   trend-subtitle, range-buttons, trend-message, trend-canvas,
//   trend-stats, stat-min, stat-max, stat-avg, stat-change
//
//   const trend = createTrendWidget();
//   trend.load("USD", "INR");     // draws the chart for that pair

function createTrendWidget() {
  const $ = (id) => document.getElementById(id);
  const els = {
    subtitle: $("trend-subtitle"), ranges: $("range-buttons"), message: $("trend-message"),
    canvas: $("trend-canvas"), stats: $("trend-stats"),
    min: $("stat-min"), max: $("stat-max"), avg: $("stat-avg"), change: $("stat-change"),
  };

  let days = 30;          // 30, 90 or 365
  let points = [];        // the data currently drawn
  let requestId = 0;      // counts requests so old answers can be ignored
  let pair = null;        // { from, to }

  function showMessage(text) {
    els.message.textContent = text;
    els.message.hidden = false;
    els.canvas.hidden = true;
    els.stats.hidden = true;
  }

  // The canvas must be visible BEFORE we draw on it (hidden = zero size).
  function showChartArea() {
    els.message.hidden = true;
    els.canvas.hidden = false;
    els.stats.hidden = false;
  }

  function paintStats(stats, from, to) {
    els.min.textContent = `${formatRate(stats.min)} ${to}`;
    els.max.textContent = `${formatRate(stats.max)} ${to}`;
    els.avg.textContent = `${formatRate(stats.average)} ${to}`;

    const change = Number(stats.changePercent.toFixed(2));
    els.change.textContent = `${change > 0 ? "+" : ""}${change.toFixed(2)}%`;
    els.change.className = change > 0 ? "up" : change < 0 ? "down" : "flat";

    els.canvas.setAttribute(
      "aria-label",
      `Line chart of ${from} to ${to}. Started at ${formatRate(stats.first)}, ended at ${formatRate(stats.last)}, ` +
      `lowest ${formatRate(stats.min)}, highest ${formatRate(stats.max)}.`
    );
  }

  async function load(from, to) {
    pair = { from, to };
    const myRequest = ++requestId;
    const rangeText = days === 365 ? "last year" : `last ${days} days`;
    els.subtitle.textContent = `${from} → ${to} · ${rangeText}`;

    if (from === to) {
      points = [];
      showMessage("Pick two different currencies to see a trend.");
      return;
    }
    showMessage("Loading chart…");

    try {
      const data = await getTrend(from, to, days);
      if (myRequest !== requestId) return;           // a newer request took over
      if (data.length < 2) throw new Error("not-enough-data");

      points = data;
      showChartArea();                                // show the canvas first ...
      drawChart(els.canvas, points);                  // ... then draw on it
      paintStats(summarise(points), from, to);
    } catch (error) {
      if (myRequest !== requestId) return;
      points = [];
      showMessage(
        `The trend for ${from} → ${to} isn’t available right now. ` +
        "Check your connection, or try another pair (history is limited to major currencies)."
      );
    }
  }

  // 30 / 90 / 365 buttons
  els.ranges.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    days = Number(button.dataset.days);
    els.ranges.querySelectorAll("button").forEach((b) => {
      b.setAttribute("aria-pressed", String(b === button));
    });
    if (pair) load(pair.from, pair.to);
  });

  // hover / touch on the chart shows the tooltip
  els.canvas.addEventListener("pointermove", (event) => {
    if (points.length < 2) return;
    drawChart(els.canvas, points, pointIndexAt(els.canvas, points, event.clientX));
  });
  els.canvas.addEventListener("pointerleave", () => {
    if (points.length >= 2) drawChart(els.canvas, points);
  });

  // redraw when the window size changes
  let resizeQueued = false;
  window.addEventListener("resize", () => {
    if (resizeQueued || points.length < 2) return;
    resizeQueued = true;
    requestAnimationFrame(() => {
      resizeQueued = false;
      drawChart(els.canvas, points);
    });
  });

  return { load };
}
