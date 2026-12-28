// chart.js  –  draws the trend line on a <canvas>, by hand
// A canvas is like a blank sheet of paper. We draw on it with commands:
// moveTo / lineTo (lines), fillRect (boxes), fillText (words).
// No chart library is used – this is all our own code.

// Empty space around the drawing area (room for the labels)
const CHART_PAD = { top: 20, right: 16, bottom: 30, left: 62 };

// Read a colour from the CSS variables so the palette lives in ONE place.
function cssColour(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// A rectangle with rounded corners (used for the hover tooltip)
function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

// points = [{ date, rate }, ...]    hoverIndex = which point to highlight
function drawChart(canvas, points, hoverIndex = null) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width === 0 || points.length < 2) return;

  // Make the drawing sharp on high-resolution (phone) screens
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const primary = cssColour("--primary");
  const lilac = cssColour("--lilac");
  const soft = cssColour("--lilac-soft");
  const surface = cssColour("--surface");
  const inkSoft = cssColour("--ink-soft");
  const ink = cssColour("--ink");
  const font = getComputedStyle(document.body).fontFamily;

  // 1. Find the lowest and highest rate so we know how to scale the line
  const rates = points.map((point) => point.rate);
  let min = Math.min(...rates);
  let max = Math.max(...rates);
  if (min === max) { min *= 0.99; max *= 1.01; }   // flat line: give it some height
  const margin = (max - min) * 0.1;
  min -= margin;
  max += margin;

  // 2. Two small helpers turn data into pixel positions
  const plotWidth = width - CHART_PAD.left - CHART_PAD.right;
  const plotHeight = height - CHART_PAD.top - CHART_PAD.bottom;
  const xAt = (index) => CHART_PAD.left + (index / (points.length - 1)) * plotWidth;
  const yAt = (rate) => CHART_PAD.top + (1 - (rate - min) / (max - min)) * plotHeight;

  // 3. Grid lines with rate labels on the left
  ctx.font = `12px ${font}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const value = max - (i / 3) * (max - min);
    const y = yAt(value);
    ctx.strokeStyle = soft;
    ctx.beginPath();
    ctx.moveTo(CHART_PAD.left, y);
    ctx.lineTo(width - CHART_PAD.right, y);
    ctx.stroke();
    ctx.fillStyle = inkSoft;
    ctx.fillText(formatRate(value), CHART_PAD.left - 8, y);
  }

  // 4. Date labels at the bottom (first and last day)
  const spanDays = (new Date(points[points.length - 1].date) - new Date(points[0].date)) / 86400000;
  const dateStyle = spanDays > 200 ? "month" : "short";
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillText(formatDate(points[0].date, dateStyle), CHART_PAD.left, height - CHART_PAD.bottom + 8);
  ctx.textAlign = "right";
  ctx.fillText(formatDate(points[points.length - 1].date, dateStyle), width - CHART_PAD.right, height - CHART_PAD.bottom + 8);

  // 5. Soft purple area under the line
  const gradient = ctx.createLinearGradient(0, CHART_PAD.top, 0, height - CHART_PAD.bottom);
  gradient.addColorStop(0, lilac);
  gradient.addColorStop(1, surface);
  ctx.globalAlpha = 0.65;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(xAt(0), height - CHART_PAD.bottom);
  points.forEach((point, index) => ctx.lineTo(xAt(index), yAt(point.rate)));
  ctx.lineTo(xAt(points.length - 1), height - CHART_PAD.bottom);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // 6. The line itself
  ctx.strokeStyle = primary;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.beginPath();
  points.forEach((point, index) => {
    if (index === 0) ctx.moveTo(xAt(index), yAt(point.rate));
    else ctx.lineTo(xAt(index), yAt(point.rate));
  });
  ctx.stroke();

  // 7. Hover: vertical guide, a dot, and a small box with date + rate
  if (hoverIndex !== null && points[hoverIndex]) {
    const point = points[hoverIndex];
    const x = xAt(hoverIndex);
    const y = yAt(point.rate);

    ctx.strokeStyle = lilac;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, CHART_PAD.top);
    ctx.lineTo(x, height - CHART_PAD.bottom);
    ctx.stroke();

    ctx.fillStyle = primary;
    ctx.strokeStyle = surface;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const line1 = formatDate(point.date, "long");
    const line2 = formatRate(point.rate);
    ctx.font = `600 13px ${font}`;
    const boxWidth = Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width) + 24;
    const boxHeight = 46;
    const boxX = Math.min(Math.max(x - boxWidth / 2, CHART_PAD.left), width - CHART_PAD.right - boxWidth);
    const boxY = y < CHART_PAD.top + boxHeight + 16 ? y + 16 : y - boxHeight - 12; // stay inside the chart

    ctx.fillStyle = ink;
    roundedRect(ctx, boxX, boxY, boxWidth, boxHeight, 10);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(line1, boxX + 12, boxY + 7);
    ctx.font = `700 14px ${font}`;
    ctx.fillText(line2, boxX + 12, boxY + 25);
  }
}

// Which data point is closest to the mouse / finger?
function pointIndexAt(canvas, points, clientX) {
  const rect = canvas.getBoundingClientRect();
  const fraction = (clientX - rect.left - CHART_PAD.left) / (rect.width - CHART_PAD.left - CHART_PAD.right);
  const clamped = Math.min(Math.max(fraction, 0), 1);
  return Math.round(clamped * (points.length - 1));
}
