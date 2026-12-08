/* Checks on the virtual bench test.   node --test sim/test_bench_sim.cjs */
const test = require('node:test');
const assert = require('node:assert/strict');
const b = require('./bench_sim.cjs');

const SETS = 10;

test('slow wobble at 30 fps is tracked and every drop is usable', () => {
  const r = b.sweep({ampPx: 12, freqHz: 1.5, fps: 30}, SETS);
  assert.equal(r.all_drops_usable, 1);
  assert.ok(Math.abs(r.mean_peak_over_true - 1) < 0.03);
});

test('the lab sub-pixel edges pass a truly repeatable 6 px gel; whole pixels failed it often', () => {
  const whole = b.sweep({ampPx: 6, freqHz: 1.5, fps: 30, wholePixel: true}, SETS);
  const lab = b.sweep({ampPx: 6, freqHz: 1.5, fps: 30}, SETS);
  assert.ok(whole.pass_5pct_cv <= 0.8);
  assert.equal(lab.pass_5pct_cv, 1);
  assert.ok(Math.abs(lab.mean_peak_over_true - 1) < 0.02);
});

test('an 8 Hz wobble at 30 fps reads about 10 percent low and fails repeatability; 60 fps fixes it', () => {
  const slow = b.sweep({ampPx: 6, freqHz: 8, fps: 30}, SETS);
  const fast = b.sweep({ampPx: 6, freqHz: 8, fps: 60}, SETS);
  assert.ok(slow.mean_peak_over_true < 0.95 && slow.pass_5pct_cv < 0.3);
  assert.ok(fast.mean_peak_over_true > 0.95 && fast.pass_5pct_cv > slow.pass_5pct_cv);
});
