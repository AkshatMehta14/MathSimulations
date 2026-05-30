/** Shared canvas + UI helpers for dot product simulations */

export function resizeCanvas(canvas, ctx) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement.getBoundingClientRect();
  const w = Math.floor(rect.width);
  const h = Math.floor(Math.max(rect.height, 400));
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  canvas.style.width = w + "px";
  canvas.style.height = h + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

export function drawArrow(ctx, x1, y1, x2, y2, color, label, opts = {}) {
  const { lineWidth = 3, headSize = 10, fontSize = 14, dashed = false } = opts;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;

  const ux = dx / len;
  const uy = dy / len;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  if (dashed) ctx.setLineDash([8, 6]);

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  const hx = x2 - ux * headSize;
  const hy = y2 - uy * headSize;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(hx - uy * headSize * 0.45, hy + ux * headSize * 0.45);
  ctx.lineTo(hx + uy * headSize * 0.45, hy - ux * headSize * 0.45);
  ctx.closePath();
  ctx.fill();

  if (label) {
    const mx = (x1 + x2) / 2 + (-uy) * 18;
    const my = (y1 + y2) / 2 + ux * 18;
    ctx.font = `600 ${fontSize}px ${getComputedStyle(document.body).fontFamily}`;
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, mx, my);
  }
  ctx.restore();
}

export function showFeedback(el, type, html) {
  el.className = "feedback show " + type;
  el.innerHTML = html;
}

/** Wrong answer without revealing the solution (for class board work). */
export function showTryAgain(el, extra = "") {
  showFeedback(
    el,
    "wrong",
    "Not quite — try again." + (extra ? " " + extra : "") + " Work it out on the board, then re-enter."
  );
}

export function hideFeedback(el) {
  el.className = "feedback";
  el.innerHTML = "";
}

export function approxEqual(a, b, tol = 0.5) {
  return Math.abs(a - b) <= tol;
}

export function deg(rad) {
  return (rad * 180) / Math.PI;
}

export function rad(deg) {
  return (deg * Math.PI) / 180;
}
