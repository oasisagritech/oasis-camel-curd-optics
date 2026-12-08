# Camel Curd Optics virtual bench test

Runs the pendulum-cradle bench test (docs/PENDULUM_CRADLE_SPEC_AND_TEST_PROTOCOL.md) on a computer
before the jig is built. `sim/bench_sim.cjs` renders 320 × 180 analysis frames of a cup whose
surface edge wobbles after the stop (a damped oscillation that peaks a quarter period after
contact, as in the modeled example videos) beside a fixed marker, with pixel noise. Every frame
goes through the lab's own `Optics.edgeSubpixel` with the same tracking boxes as `lab.js`, and each drop
through `Optics.evaluate`. Five drops per standard, then the protocol's repeatability check: the
coefficient of variation (CV) of the peak below 5%.

The simulated jig is repeatable to 2% (drop to drop). So a 5-drop set *should* pass; when it does
not, the measurement is to blame, not the jig.

Nothing here is measured. Wobble frequency, damping and noise are assumptions.

    node --test tools/test-optics.cjs sim/test_bench_sim.cjs
    node sim/bench_sim.cjs       # about a minute

## What it found (2026-12-08)

Share of 5-drop sets passing the 5% CV target, 40 sets per case (2.5 analysis px/mm):

| Case | Whole-pixel edges (before 0.1.3): passing, peak ÷ true | Sub-pixel edges (the lab since 0.1.3): passing, peak ÷ true |
| --- | --- | --- |
| Water, 12 px wobble, 1.5 Hz, 30 fps | 90%, 0.99 | 100%, 1.00 |
| Gel, 6 px, 1.5 Hz, 30 fps | **65%**, 0.99 | 100%, 1.00 |
| Gel, 3 px, 1.5 Hz, 30 fps | 78% (see 1), 0.99 | 100%, 1.00 |
| Gel, 6 px, 8 Hz, 30 fps | **5%**, **0.91** | **5%**, **0.89** |
| Gel, 6 px, 8 Hz, 60 fps | 60%, 0.99 | 93%, 0.97 |

1. **Whole-pixel edges limit the repeatability check.** `Optics.edge` returns whole analysis
   pixels, so each reading carries up to half a pixel of rounding at the baseline and at the
   peak. For a 6 px gel peak (2.4 mm) that alone puts the CV near 5%, and a jig that is truly
   repeatable to 2% failed the target in a third of sets. A small gel (3 px) often reads 3, 3, 3,
   3, 3 and "passes" because the rounding hides the variation, not because the jig is steady.
   A sub-pixel estimate, the contrast-weighted centre of the best row and its two neighbours,
   made every set pass and removed the bias. **Fixed:** it is now `Optics.edgeSubpixel` in
   `optics.js` and the lab uses it (optics 0.1.3, in the draft v0.1.3 release notes). Positions
   and peaks are no longer whole analysis pixels.
2. **Film at 60 fps if the gel rings quickly.** The modeled videos wobble at about 1.4 Hz, which
   30 fps samples well. A firm gel that rings at 8 Hz is caught at 30 fps only 3–4 times per
   cycle: the crest falls between frames, the peak reads about 10% low and varies from drop to
   drop (5% of sets passed). At 60 fps the peak was right again. Sub-pixel edges do not help
   here: the frames miss the crest. The protocol now asks for 60 fps; check the wobble
   frequency in the first clips.
3. Every drop in every case passed the lab's usability checks (marker steady, timing regular,
   edge found).

## Assumptions

| Item | Value | Basis |
| --- | --- | --- |
| Edges | dark (50) above, light (225) below, blended across the pixel the edge falls in; pixel noise 3 grey levels | assumed |
| Wobble | sin(2πft)·exp(−1.5 t) after the stop; f = 1.5 or 8 Hz; peak 3–12 px | 1.5 Hz from the example videos; 8 Hz assumed for a firm gel |
| Jig | 2% drop-to-drop variation in peak; release timing ±20 ms | assumed |
| Camera | 30 or 60 fps, fixed (no shake) | protocol |
