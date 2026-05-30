import {
  resizeCanvas,
  drawArrow,
  showFeedback,
  hideFeedback,
  showTryAgain,
  approxEqual,
} from "./shared.js";

const FOV_HALF = 35;
const VIEW_RANGE = 12; // meters — max distance guard can see

const problems = {
  a: {
    id: "1A",
    color: "#f87171",
    fx: 1,
    fy: 0,
    vx: 7.52,
    vy: 2.74,
    story: `A museum security guard stands at a hallway corner. Their camera has:<br>
    • <em>Angular field of view:</em> 70° total (α/2 = <strong>35°</strong> on each side of center)<br>
    • <em>Sight range:</em> can see up to <strong>12 m</strong> in any direction within that cone<br><br>
    The guard’s facing vector is <strong>f</strong> = ⟨1, 0⟩ (unit vector along the hall).<br><br>
    An intruder (Player A) is at <strong>v</strong> = ⟨7.52, 2.74⟩ (meters from the guard).<br><br>
    <em>From the diagram you can see the intruder is inside the 12 m range circle — they are close enough to see.</em> Your task is to use the components to find the angle and decide if the intruder falls inside the camera’s angular field of view.`,
    find: "Find <strong>θ</strong> (angle between <strong>f</strong> and <strong>v</strong>), <strong>f · v</strong>, and whether the intruder is <strong>spotted</strong> (within the angular FOV). Distance is already OK.",
  },
  b: {
    id: "1B",
    color: "#f87171",
    fx: 1,
    fy: 0,
    vx: 5.34,
    vy: 5.94,
    story: `Same guard, same camera: α/2 = <strong>35°</strong>, sight range <strong>12 m</strong>, <strong>f</strong> = ⟨1, 0⟩.<br><br>
    A second intruder (Player B) is at <strong>v</strong> = ⟨5.34, 5.94⟩.<br><br>
    Again, |<strong>v</strong>| ≈ 8 m — <em>still inside the 12 m range</em> (same distance as Player A). Only the direction (components) changed. Find θ and decide if this angle is inside the camera cone.`,
    find: "Find <strong>θ</strong>, <strong>f · v</strong>, and whether the intruder is <strong>spotted</strong>. (Range is fine — focus on the angle.)",
  },
};

let current = "a";
let solved = false;

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const feedback = document.getElementById("feedback");
const solvedBadge = document.getElementById("solved-badge");

function getProblem() {
  return problems[current];
}

function compute() {
  const p = getProblem();
  const { fx, fy, vx, vy } = p;
  const magV = Math.hypot(vx, vy);
  const dot = fx * vx + fy * vy;
  const angleDeg = (Math.atan2(vy, vx) * 180) / Math.PI;
  const cosTheta = dot / (Math.hypot(fx, fy) * magV);
  const threshold = Math.cos((FOV_HALF * Math.PI) / 180);
  const inRange = magV <= VIEW_RANGE + 1e-9;
  const inAngle = cosTheta >= threshold - 1e-9;
  const inFov = inRange && inAngle;
  return { dot, magV, angleDeg, cosTheta, inRange, inAngle, inFov, vx, vy };
}

function formatVec(x, y) {
  return `⟨${x}, ${y}⟩`;
}

function updatePanel() {
  const p = getProblem();
  const { magV } = compute();
  document.getElementById("problem-text").innerHTML = `
    <span class="problem-label">Problem ${p.id}</span>
    <p class="problem-text">${p.story}</p>
  `;
  document.getElementById("find-prompt").innerHTML = `Find: ${p.find}`;
  document.getElementById("given-values").innerHTML = `
    <div class="row"><span class="label">f</span><span class="value">${formatVec(p.fx, p.fy)}</span></div>
    <div class="row"><span class="label">v</span><span class="value">${formatVec(p.vx, p.vy)}</span></div>
    <div class="row"><span class="label">Sight range R</span><span class="value">${VIEW_RANGE} m</span></div>
    <div class="row"><span class="label">Half-FOV (α/2)</span><span class="value">${FOV_HALF}°</span></div>
    <div class="row"><span class="label">|v| (verify)</span><span class="value">≈ ${magV.toFixed(2)} m &lt; R ✓</span></div>
    <div class="row"><span class="label">θ</span><span class="value unknown">?</span></div>
    <div class="row"><span class="label">f · v</span><span class="value unknown">?</span></div>
    <div class="row"><span class="label">Spotted?</span><span class="value unknown">?</span></div>
  `;
}

function drawComponentLines(ctx, cx, cy, vx, vy, scale) {
  const px = cx + vx * scale;
  const py = cy - vy * scale;

  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = "rgba(251, 191, 36, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + vx * scale, cy);
  ctx.stroke();

  ctx.strokeStyle = "rgba(167, 139, 250, 0.55)";
  ctx.beginPath();
  ctx.moveTo(cx + vx * scale, cy);
  ctx.lineTo(px, py);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${vx}`, cx + (vx * scale) / 2, cy + 14);
  ctx.fillStyle = "#a78bfa";
  ctx.fillText(`${vy}`, cx + vx * scale + 14, (cy + py) / 2);
}

function draw() {
  const { w, h } = resizeCanvas(canvas, ctx);
  const p = getProblem();
  const { vx, vy, inFov, angleDeg, magV, inRange } = compute();

  const cx = w * 0.28;
  const cy = h * 0.52;
  const scale = Math.min(w, h) / 22;
  const fovRad = (FOV_HALF * Math.PI) / 180;
  const rangePx = VIEW_RANGE * scale;

  ctx.strokeStyle = "rgba(255,255,255,0.04)";
  for (let i = 0; i < w; i += 40) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
  }
  for (let j = 0; j < h; j += 40) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(w, j);
    ctx.stroke();
  }

  // Sight range circle (distance limit)
  ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, rangePx, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(148, 163, 184, 0.06)";
  ctx.fill();

  ctx.fillStyle = "#94a3b8";
  ctx.font = "12px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`R = ${VIEW_RANGE} m`, cx, cy - rangePx - 6);

  // Angular FOV cone (to range limit)
  ctx.fillStyle = solved
    ? inFov
      ? "rgba(52, 211, 153, 0.15)"
      : "rgba(248, 113, 113, 0.12)"
    : "rgba(59, 158, 255, 0.1)";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, rangePx, -fovRad, fovRad);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(59, 158, 255, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = "rgba(59, 158, 255, 0.55)";
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + rangePx * Math.cos(-fovRad), cy + rangePx * Math.sin(-fovRad));
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + rangePx * Math.cos(fovRad), cy + rangePx * Math.sin(fovRad));
  ctx.stroke();
  ctx.setLineDash([]);

  if (solved) {
    ctx.fillStyle = "#3b9eff";
    ctx.font = "12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`α/2 = ${FOV_HALF}°`, cx + scale * 2.2, cy - scale * 0.8);
  }

  drawComponentLines(ctx, cx, cy, vx, vy, scale);

  drawArrow(ctx, cx, cy, cx + scale * 3.5, cy, "#3b9eff", "f", { fontSize: 16 });

  const px = cx + vx * scale;
  const py = cy - vy * scale;
  drawArrow(ctx, cx, cy, px, py, p.color, "v", { fontSize: 16, lineWidth: 4 });

  // Mark: inside range (always true for these problems)
  if (inRange) {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py, 18, 0, Math.PI * 2);
    ctx.stroke();
    if (!solved) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("in range", px, py + 28);
    }
  }

  ctx.fillStyle = "#3b9eff";
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("G", cx, cy);

  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.arc(px, py, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0f1419";
  ctx.fillText(current === "a" ? "A" : "B", px, py);

  if (solved) {
    const arcR = scale * 1.8;
    const angleRad = (angleDeg * Math.PI) / 180;
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, arcR, 0, -angleRad, true);
    ctx.stroke();
    ctx.fillStyle = "#fbbf24";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`θ = ${angleDeg.toFixed(1)}°`, cx + arcR + 18, cy - 8);

    ctx.textAlign = "center";
    ctx.font = "600 14px sans-serif";
    if (inFov) {
      ctx.fillStyle = "#34d399";
      ctx.fillText("✓ In range and in angular FOV — spotted", w / 2, h - 24);
    } else {
      ctx.fillStyle = "#f87171";
      ctx.fillText("✗ In range, but outside angular FOV", w / 2, h - 24);
    }
  }
}

function resetProblem() {
  solved = false;
  solvedBadge.classList.remove("show");
  document.getElementById("input-theta").value = "";
  document.getElementById("input-dot").value = "";
  document.getElementById("input-visible").value = "";
  hideFeedback(feedback);
  updatePanel();
  draw();
}

document.querySelectorAll(".problem-nav button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".problem-nav button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    current = btn.dataset.scenario;
    resetProblem();
  });
});

document.getElementById("btn-reset").addEventListener("click", resetProblem);

document.getElementById("btn-check").addEventListener("click", () => {
  const thetaIn = parseFloat(document.getElementById("input-theta").value);
  const dotIn = parseFloat(document.getElementById("input-dot").value);
  const visIn = document.getElementById("input-visible").value.trim().toLowerCase();
  const { dot, angleDeg, inFov, magV } = compute();

  const thetaOk = !isNaN(thetaIn) && approxEqual(thetaIn, angleDeg, 1.5);
  const dotOk = !isNaN(dotIn) && approxEqual(dotIn, dot, 0.2);
  const visOk =
    visIn === "yes" || visIn === "y"
      ? inFov
      : visIn === "no" || visIn === "n"
        ? !inFov
        : false;

  if (thetaOk && dotOk && visOk) {
    solved = true;
    solvedBadge.classList.add("show");
    document.getElementById("given-values").innerHTML = `
      <div class="row"><span class="label">f</span><span class="value">${formatVec(getProblem().fx, getProblem().fy)}</span></div>
      <div class="row"><span class="label">v</span><span class="value">${formatVec(getProblem().vx, getProblem().vy)}</span></div>
      <div class="row"><span class="label">|v|</span><span class="value">${magV.toFixed(2)} m (within R)</span></div>
      <div class="row"><span class="label">θ</span><span class="value">${angleDeg.toFixed(1)}°</span></div>
      <div class="row"><span class="label">f · v</span><span class="value">${dot.toFixed(2)}</span></div>
      <div class="row"><span class="label">Spotted?</span><span class="value">${inFov ? "Yes" : "No"}</span></div>
    `;
    showFeedback(
      feedback,
      "correct",
      `✓ Correct! θ ≈ <strong>${angleDeg.toFixed(1)}°</strong>, f · v = <strong>${dot.toFixed(2)}</strong>. ` +
        (inFov
          ? `|v| = ${magV.toFixed(1)} m is within R = ${VIEW_RANGE} m and θ ≤ ${FOV_HALF}° → <strong>spotted</strong>.`
          : `|v| is within range, but θ > ${FOV_HALF}° → <strong>not spotted</strong>.`)
    );
    draw();
  } else {
    showTryAgain(feedback, "Hint: |v| = √(vx² + vy²), cos θ = (f·v)/|v|, spotted when θ ≤ α/2.");
  }
});

window.addEventListener("resize", draw);
updatePanel();
draw();
