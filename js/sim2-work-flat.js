import {
  resizeCanvas,
  drawArrow,
  showFeedback,
  hideFeedback,
  showTryAgain,
  approxEqual,
} from "./shared.js";

const FORCE = 120;
const DIST = 5;
const ANGLE_DEG = 25;
const CORRECT_WORK = FORCE * DIST * Math.cos((ANGLE_DEG * Math.PI) / 180);

let animProgress = 0;
let animating = false;
let solved = false;

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const feedback = document.getElementById("feedback");
const solvedBadge = document.getElementById("solved-badge");

function draw() {
  const { w, h } = resizeCanvas(canvas, ctx);
  const groundY = h * 0.72;
  const boxStartX = w * 0.18;
  const boxW = 70;
  const boxH = 50;
  const scale = (w * 0.45) / DIST;
  const offset = solved ? animProgress * DIST * scale : 0;
  const boxX = boxStartX + offset;
  const boxY = groundY - boxH;

  const grad = ctx.createLinearGradient(0, 0, 0, groundY);
  grad.addColorStop(0, "#1a2838");
  grad.addColorStop(1, "#0f1419");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, groundY);

  ctx.fillStyle = "#2d3a4f";
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.strokeStyle = "#4a5f7a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w, groundY);
  ctx.stroke();

  ctx.fillStyle = "#c4a574";
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = "#8b7355";
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX, boxY, boxW, boxH);
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("📦", boxX + boxW / 2, boxY + boxH / 2 + 5);

  const applyX = boxX + boxW;
  const applyY = boxY + boxH * 0.35;
  const fRad = (ANGLE_DEG * Math.PI) / 180;
  const fLen = 100;

  const dLen = DIST * scale * 0.85;
  drawArrow(
    ctx,
    boxStartX + boxW / 2,
    groundY + 28,
    boxStartX + boxW / 2 + dLen,
    groundY + 28,
    "#34d399",
    `d = ${DIST} m`,
    { fontSize: 14 }
  );

  drawArrow(
    ctx,
    applyX,
    applyY,
    applyX + fLen * Math.cos(fRad),
    applyY + fLen * Math.sin(fRad),
    "#f87171",
    `F = ${FORCE} N`,
    { fontSize: 14, lineWidth: 4 }
  );

  // F_parallel only after solved
  if (solved) {
    const fParLen = fLen * Math.cos(fRad);
    drawArrow(ctx, applyX, applyY, applyX + fParLen, applyY, "rgba(52, 211, 153, 0.75)", "F∥", {
      fontSize: 12,
      dashed: true,
      lineWidth: 2,
    });
  }

  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(applyX, applyY, 36, 0, fRad);
  ctx.stroke();
  ctx.fillStyle = "#fbbf24";
  ctx.font = "13px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`θ = ${ANGLE_DEG}°`, applyX + 42, applyY + 22);

  ctx.fillStyle = "#3b9eff";
  ctx.font = "600 15px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("W = F · d = |F| |d| cos θ", w / 2, 36);

  if (solved && animProgress > 0) {
    ctx.fillStyle = "rgba(59, 158, 255, 0.85)";
    ctx.font = "13px sans-serif";
    ctx.fillText(`W = ${CORRECT_WORK.toFixed(1)} J`, w / 2, h - 20);
  }
}

function animatePush() {
  if (animating) return;
  animating = true;
  animProgress = 0;
  const start = performance.now();
  const duration = 1800;
  function frame(now) {
    animProgress = Math.min(1, (now - start) / duration);
    draw();
    if (animProgress < 1) requestAnimationFrame(frame);
    else animating = false;
  }
  requestAnimationFrame(frame);
}

document.getElementById("btn-check").addEventListener("click", () => {
  const wIn = parseFloat(document.getElementById("input-work").value);
  if (isNaN(wIn)) {
    showFeedback(feedback, "wrong", "Enter your work value in joules (J).");
    return;
  }
  if (approxEqual(wIn, CORRECT_WORK, 2)) {
    solved = true;
    solvedBadge.classList.add("show");
    const wEl = document.getElementById("work-unknown");
    wEl.classList.remove("unknown");
    wEl.textContent = `${CORRECT_WORK.toFixed(1)} J`;
    showFeedback(
      feedback,
      "correct",
      `✓ Correct! W = |F||d|cos θ = ${FORCE} × ${DIST} × cos(${ANGLE_DEG}°) = <strong>${CORRECT_WORK.toFixed(1)} J</strong>`
    );
    animatePush();
  } else {
    showTryAgain(feedback);
  }
});

document.getElementById("btn-reset").addEventListener("click", () => {
  solved = false;
  animProgress = 0;
  solvedBadge.classList.remove("show");
  document.getElementById("input-work").value = "";
  hideFeedback(feedback);
  const wEl = document.getElementById("work-unknown");
  wEl.classList.add("unknown");
  wEl.textContent = "?";
  draw();
});

window.addEventListener("resize", draw);
draw();
