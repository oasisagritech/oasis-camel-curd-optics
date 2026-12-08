/* Virtual pendulum-cradle bench test for Camel Curd Optics.
 *
 * Renders 320 x 180 analysis frames of a cup whose surface edge rocks after the level stop
 * (a damped oscillation) beside a fixed marker, adds pixel noise, and runs every frame through the
 * lab's own Optics.edge (same tracking boxes as lab.js) and Optics.evaluate. Five drops per
 * standard, as in docs/PENDULUM_CRADLE_SPEC_AND_TEST_PROTOCOL.md, then the protocol's
 * repeatability check (CV of peak below 5 percent).
 *
 *   node sim/bench_sim.cjs            prints the sweep and writes sim/results/bench_sim.json
 *
 * Wobble frequency, damping, amplitude and noise are assumptions; nothing here is measured.
 */
const fs = require('node:fs');
const path = require('node:path');
const Optics = require('../website/products/camel-curd-optics/optics.js');

const W = 320, H = 180;
const SURFACE = {x: 0.74, y: 0.48, w: 7, h: 21};   // lab.js tracking boxes and protocol positions
const MARKER = {x: 0.12, y: 0.44, w: 6, h: 20};

function rng(seed) {                                 // mulberry32 + Box-Muller, same on every OS
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {u, normal: () => Math.sqrt(-2 * Math.log(u() + 1e-12)) * Math.cos(2 * Math.PI * u())};
}

/* One frame: dark above a horizontal edge, light below, edge at a sub-pixel height (blended). */
function frame(surfaceY, markerY, noise, r) {
  const data = new Uint8ClampedArray(W * H * 4).fill(50);       // dark, noise-free background
  // Only the strips the tracker reads are rendered with noise; the rest of the frame is never read.
  const fill = (x0, x1, edgeY, centreY) => {
    if (centreY === undefined) return;
    for (let y = Math.max(0, centreY - 26); y < Math.min(H, centreY + 27); y++) {
      const cover = Math.min(1, Math.max(0, y + 1 - edgeY));   // share of this pixel row below the edge
      const level = 50 + (225 - 50) * cover;
      for (let x = x0; x < x1; x++) {
        const v = level + noise * r.normal(), i = 4 * (y * W + x);
        data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
      }
    }
  };
  fill(Math.round(MARKER.x * W) - 12, Math.round(MARKER.x * W) + 13, markerY, Math.round(MARKER.y * H));
  fill(Math.round(SURFACE.x * W) - 14, Math.round(SURFACE.x * W) + 15, surfaceY, Math.round(SURFACE.y * H));
  return {data, width: W, height: H};
}

/* Candidate, not in the lab: the same search as Optics.edge, then the contrast-weighted centre of
 * the best row and its neighbours, so a position can fall between pixel rows. */
function edgeSubpixel(f, cx, cy, halfWidth, halfHeight) {
  const best = Optics.edge(f, cx, cy, halfWidth, halfHeight);
  if (best == null) return null;
  const left = Math.round(cx * f.width) - halfWidth;
  const row = y => { let s = 0; for (let x = left; x <= left + 2 * halfWidth; x++) { const i = 4 * (y * f.width + x);
    s += f.data[i] * .21 + f.data[i + 1] * .72 + f.data[i + 2] * .07; } return s / (2 * halfWidth + 1); };
  let num = 0, den = 0;
  for (let y = best - 1; y <= best + 1; y++) { const c = Math.max(0, row(y) - row(y - 1)); num += c * y; den += c; }
  return den > 0 ? num / den : best;
}

/* One drop: baseline, release at `release` s, damped wobble peaking at `ampPx`, at `freqHz`. */
function drop({ampPx, freqHz, fps, noise = 3, damping = 1.5, release = 0.55, seconds = 3.0, phaseJitter = 0.02,
               subpixel = false}, r) {
  const track = subpixel ? edgeSubpixel : Optics.edge;
  // the surface lags the cup and peaks a quarter period after the stop, as in tools/generate_examples.py;
  // ampPx is the true peak, so divide by the height of the first crest of sin(wt)exp(-dt)
  const tPeak = Math.atan(2 * Math.PI * freqHz / damping) / (2 * Math.PI * freqHz);
  const peakFactor = Math.sin(2 * Math.PI * freqHz * tPeak) * Math.exp(-damping * tPeak);
  const samples = [];
  const y0 = SURFACE.y * H + r.u(), m0 = MARKER.y * H + r.u();     // edges sit anywhere within a pixel
  const lag = phaseJitter * r.normal();                            // frame clock versus the stop
  for (let k = 0; k * (1 / fps) <= seconds + 1e-9; k++) {
    const t = k / fps, e = Math.max(0, t - release - lag);
    const wobble = t < release + lag ? 0 : ampPx * Math.sin(2 * Math.PI * freqHz * e) * Math.exp(-damping * e) / peakFactor;
    const img = frame(y0 + wobble, m0, noise, r);
    samples.push({t, signature: Optics.signature(img.data),
      surface: track(img, SURFACE.x, SURFACE.y, SURFACE.w, SURFACE.h),
      marker: track(img, MARKER.x, MARKER.y, MARKER.w, MARKER.h)});
  }
  return Optics.evaluate(samples, 2.5, release, 2);
}

/* Five drops of one standard: the protocol's repeatability statistic. */
function standard(params, seed, ampCv = 0.02) {
  const r = rng(seed), peaks = [], states = [];
  for (let i = 0; i < 5; i++) {
    const a = drop({...params, ampPx: params.ampPx * (1 + ampCv * r.normal())}, r);
    peaks.push(a.peak_px); states.push(a.state);
  }
  const mean = peaks.reduce((s, v) => s + v, 0) / peaks.length;
  const sd = Math.sqrt(peaks.reduce((s, v) => s + (v - mean) ** 2, 0) / (peaks.length - 1));
  return {peaks, mean_px: mean, cv: sd / mean, usable: states.every(s => s === 'Optical feature available')};
}

/* Share of 5-drop sets that meet the 5 percent CV target, and mean peak versus true amplitude. */
function sweep(params, sets = 40, seed = 1) {
  let pass = 0, ratio = 0, usable = 0;
  for (let s = 0; s < sets; s++) {
    const res = standard(params, seed * 1000 + s);
    pass += res.cv < 0.05; ratio += res.mean_px / params.ampPx; usable += res.usable;
  }
  return {pass_5pct_cv: pass / sets, mean_peak_over_true: ratio / sets, all_drops_usable: usable / sets};
}

const CASES = [
  {name: 'gel, 3 px wobble, 1.5 Hz, 30 fps', ampPx: 3, freqHz: 1.5, fps: 30},
  {name: 'gel, 6 px wobble, 1.5 Hz, 30 fps', ampPx: 6, freqHz: 1.5, fps: 30},
  {name: 'water, 12 px wobble, 1.5 Hz, 30 fps', ampPx: 12, freqHz: 1.5, fps: 30},
  {name: 'gel, 6 px wobble, 8 Hz, 30 fps', ampPx: 6, freqHz: 8, fps: 30},
  {name: 'gel, 6 px wobble, 8 Hz, 60 fps', ampPx: 6, freqHz: 8, fps: 60},
  {name: 'gel, 12 px wobble, 8 Hz, 30 fps', ampPx: 12, freqHz: 8, fps: 30},
  {name: 'gel, 6 px, 1.5 Hz, 30 fps, sub-pixel tracking', ampPx: 6, freqHz: 1.5, fps: 30, subpixel: true},
  {name: 'gel, 3 px, 1.5 Hz, 30 fps, sub-pixel tracking', ampPx: 3, freqHz: 1.5, fps: 30, subpixel: true},
];

if (require.main === module) {
  const report = {note: 'Predicted from an assumed wobble, noise and 2 percent jig variation; not measured.',
    true_amplitude_cv: 0.02, cases: {}};
  for (const c of CASES) {
    const r = sweep(c);
    report.cases[c.name] = {...c, ...r};
    console.log(`${c.name.padEnd(46)} 5-drop sets passing CV<5%: ${(100 * r.pass_5pct_cv).toFixed(0).padStart(3)}%` +
      `   mean peak / true: ${r.mean_peak_over_true.toFixed(2)}   all drops usable: ${(100 * r.all_drops_usable).toFixed(0)}%`);
  }
  const out = path.join(__dirname, 'results', 'bench_sim.json');
  fs.mkdirSync(path.dirname(out), {recursive: true});
  fs.writeFileSync(out, JSON.stringify(report, null, 2) + '\n');
  console.log('wrote ' + out);
}

module.exports = {drop, standard, sweep, CASES, rng, edgeSubpixel};
