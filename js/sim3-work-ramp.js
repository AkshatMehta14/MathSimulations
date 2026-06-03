import {
  resizeCanvas,
  drawArrow,
  showFeedback,
  hideFeedback,
  showTryAgain,
  approxEqual,
} from "./shared.js";

// --- Problem data (SI units, g = 9.8 m/s²) ---
const RAMP_ANGLE = 20; // φ degrees
const MASS = 50; // kg
const G = 9.8; // m/s²
const MU_K = 0.25;
const FORCE = 200; // N, parallel to ramp (up)
const DIST = 4; // m along ramp
const ANGLE_F_D = 0;

const WEIGHT = MASS * G; // |W| = mg = 490 N
const rampRad = (RAMP_ANGLE * Math.PI) / 180;
const NORMAL = WEIGHT * Math.cos(rampRad); // N = mg cos φ
const FRICTION = MU_K * NORMAL; // fk = μk N
const WEIGHT_PARALLEL = WEIGHT * Math.sin(rampRad); // mg sin φ down ramp
const CORRECT_WORK = FORCE * DIST * Math.cos((ANGLE_F_D * Math.PI) / 180);
const CORRECT_WORK_FRICTION = -FRICTION * DIST;
const CORRECT_WORK_GRAVITY = -WEIGHT_PARALLEL * DIST;

// Arrow scale: pixels per newton (fit ~490 N weight on screen)
const PX_PER_N = 0.16;

let animProgress = 0;
let animating = false;
let solved = false;

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const feedback = document.getElementById("feedback");
const solvedBadge = document.getElementById("solved-badge");
const feedbackFriction = document.getElementById("feedback-friction");
const feedbackGravity = document.getElementById("feedback-gravity");
const solvedBadgeFriction = document.getElementById("solved-badge-friction");
const solvedBadgeGravity = document.getElementById("solved-badge-gravity");

/** Ramp tangent (up the slope) in screen coords */
function tangentUp() {
  return { x: Math.cos(rampRad), y: -Math.sin(rampRad) };
}

/** Outward normal from ramp surface (away from ramp, into air) */
function normalOut() {
  const t = tangentUp();
  return { x: t.y, y: -t.x };
}

function drawForceFrom(ctx, ox, oy, dirX, dirY, magnitude, color, label, opts = {}) {
  const len = magnitude * PX_PER_N;
  const mag = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / mag;
  const uy = dirY / mag;
  drawArrow(ctx, ox, oy, ox + ux * len, oy + uy * len, color, label, opts);
}

function draw() {
  const { w, h } = resizeCanvas(canvas, ctx);
  const rampLen = w * 0.55;
  const rampBaseX = w * 0.12;
  const rampBaseY = h * 0.78;
  const rampTopX = rampBaseX + rampLen * Math.cos(rampRad);
  const rampTopY = rampBaseY - rampLen * Math.sin(rampRad);

  ctx.fillStyle = "#0f1419";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#1a2838";
  ctx.fillRect(0, 0, w, rampBaseY);
  ctx.fillStyle = "#2d3a4f";
  ctx.beginPath();
  ctx.moveTo(0, rampBaseY);
  ctx.lineTo(w, rampBaseY);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#3d4f66";
  ctx.beginPath();
  ctx.moveTo(rampBaseX, rampBaseY);
  ctx.lineTo(rampTopX, rampTopY);
  ctx.lineTo(rampTopX, rampBaseY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#5a7090";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "#7c9ab8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(rampBaseX, rampBaseY);
  ctx.lineTo(rampTopX, rampTopY);
  ctx.stroke();

  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rampBaseX, rampBaseY, 50, 0, -rampRad, true);
  ctx.stroke();
  ctx.fillStyle = "#fbbf24";
  ctx.font = "14px sans-serif";
  ctx.fillText(`φ = ${RAMP_ANGLE}°`, rampBaseX + 58, rampBaseY - 12);

  const travel = solved ? animProgress * DIST : 0;
  const boxScale = rampLen / 6;
  const tAlong = 1.8 + travel;
  const bx = rampBaseX + tAlong * boxScale * Math.cos(rampRad);
  const by = rampBaseY - tAlong * boxScale * Math.sin(rampRad);
  const boxW = 56;
  const boxH = 40;

  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(-rampRad);
  ctx.fillStyle = "#c4a574";
  ctx.fillRect(-boxW / 2, -boxH, boxW, boxH);
  ctx.strokeStyle = "#8b7355";
  ctx.lineWidth = 2;
  ctx.strokeRect(-boxW / 2, -boxH, boxW, boxH);
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("📦", 0, -boxH / 2 + 4);
  ctx.restore();

  const t = tangentUp();
  const n = normalOut();

  // Displacement d (along ramp, up)
  const dPx = DIST * boxScale * 0.65;
  drawArrow(
    ctx,
    bx,
    by,
    bx + dPx * t.x,
    by + dPx * t.y,
    "#34d399",
    `d = ${DIST} m`,
    { fontSize: 12, lineWidth: 3 }
  );

  // Applied push F (up ramp)
  drawForceFrom(ctx, bx, by, t.x, t.y, FORCE, "#f87171", `F = ${FORCE} N`, {
    fontSize: 12,
    lineWidth: 4,
  });

  // Weight W = mg (straight down, +y screen)
  drawForceFrom(ctx, bx, by, 0, 1, WEIGHT, "#8b9cb3", `W = ${WEIGHT.toFixed(0)} N`, {
    fontSize: 11,
    lineWidth: 2,
  });

  // Normal N (perpendicular to ramp, outward)
  drawForceFrom(ctx, bx, by, n.x, n.y, NORMAL, "#60a5fa", `N = ${NORMAL.toFixed(0)} N`, {
    fontSize: 11,
    lineWidth: 3,
  });

  // Kinetic friction fk (down ramp, opposite motion)
  drawForceFrom(ctx, bx, by, -t.x, -t.y, FRICTION, "#fb923c", `fk = ${FRICTION.toFixed(0)} N`, {
    fontSize: 11,
    lineWidth: 3,
    dashed: true,
  });

  // Weight components (dashed, educational)
  drawForceFrom(ctx, bx, by, -t.x, -t.y, WEIGHT_PARALLEL, "rgba(139,156,179,0.45)", "W∥", {
    fontSize: 10,
    dashed: true,
    lineWidth: 2,
  });
  drawForceFrom(ctx, bx, by, -n.x, -n.y, NORMAL, "rgba(139,156,179,0.35)", "W⊥", {
    fontSize: 10,
    dashed: true,
    lineWidth: 2,
  });

  if (solved) {
    ctx.strokeStyle = "#fbbf24";
    ctx.font = "12px sans-serif";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText("θ = 0° (F ∥ d)", bx + 55, by - 35);
  }

  ctx.fillStyle = "#3b9eff";
  ctx.font = "600 14px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Work from push: W = F · d  (N does no work — ⊥ to d)", w / 2, 28);

  if (solved && animProgress > 0.4) {
    ctx.fillStyle = "rgba(59, 158, 255, 0.95)";
    ctx.font = "13px sans-serif";
    ctx.fillText(`W = ${CORRECT_WORK.toFixed(0)} J`, w / 2, h - 20);
  }
}

function animatePush() {
  if (animating) return;
  animating = true;
  animProgress = 0;
  const start = performance.now();
  function frame(now) {
    animProgress = Math.min(1, (now - start) / 2000);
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
    document.getElementById("work-unknown").classList.remove("unknown");
    document.getElementById("work-unknown").textContent = `${CORRECT_WORK.toFixed(0)} J`;
    showFeedback(
      feedback,
      "correct",
      `✓ Correct! W = |F||d|cos(0°) = ${FORCE} × ${DIST} = <strong>${CORRECT_WORK.toFixed(0)} J</strong>. ` +
        `(Normal ⊥ d → W_N = 0. Friction does negative work, but the problem asks for the <em>push</em>.)`
    );
    animatePush();
  } else {
    showTryAgain(feedback, "Use d along the ramp. Only F’s component along d counts.");
  }
});

document.getElementById("btn-reset").addEventListener("click", () => {
  solved = false;
  animProgress = 0;
  solvedBadge.classList.remove("show");
  document.getElementById("input-work").value = "";
  document.getElementById("work-unknown").classList.add("unknown");
  document.getElementById("work-unknown").textContent = "?";
  hideFeedback(feedback);
  draw();
});

window.addEventListener("resize", draw);
draw();

// --- DOM elements ---
const feedbackFriction = document.getElementById("feedback-friction");
const feedbackGravity = document.getElementById("feedback-gravity");
const solvedBadgeFriction = document.getElementById("solved-badge-friction");
const solvedBadgeGravity = document.getElementById("solved-badge-gravity");

function checkAnswer(val, correct, feedbackEl, solvedEl) {
  if (approxEqual(val, correct, 0.5)) {
    showFeedback(feedbackEl, "Correct!", "success");
    solvedEl.style.display = "block";
    return true;
  } else {
    const hint = val > correct ? "high" : "low";
    showFeedback(feedbackEl, `Your answer is too ${hint}. Try again.`, "error");
    return false;
  }
}

document.getElementById("btn-check-friction").addEventListener("click", () => {
  const input = document.getElementById("input-work-friction");
  const val = parseFloat(input.value);
  if (isNaN(val)) {
    showFeedback(feedbackFriction, "Please enter a number.", "error");
    return;
  }
  checkAnswer(val, CORRECT_WORK_FRICTION, feedbackFriction, solvedBadgeFriction);
});

document.getElementById("btn-check-gravity").addEventListener("click", () => {
  const input = document.getElementById("input-work-gravity");
  const val = parseFloat(input.value);
  if (isNaN(val)) {
    showFeedback(feedbackGravity, "Please enter a number.", "error");
    return;
  }
  checkAnswer(val, CORRECT_WORK_GRAVITY, feedbackGravity, solvedBadgeGravity);
});
