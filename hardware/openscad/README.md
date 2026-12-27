# Camel Curd Optics: 3D-printable parts

Single-axis pendulum cradle with stanchion, arm and marker posts.

**Status:** CAD available: drafted in OpenSCAD and rendered to STL. Not sliced, printed or fit-checked. Research prototype.

Source: `pendulum_cradle.scad` (OpenSCAD 2021.01 or later). Board and sensor sizes are nominal: measure yours and edit the source before printing.

| File | Size X × Y × Z (mm) | Solid volume, rev 2 (cm³) | Rev 3a (cm³) | Saved |
|---|---|---|---|---|
| `stl/arm.stl` | 24 × 12 × 124 | 19.9 | 16.2 | 19% |
| `stl/cradle.stl` | 61 × 67.5 × 58.5 | 40.4 | 33.6 | 17% |
| `stl/marker_post.stl` | 28 × 18 × 127.4 | 15.7 | 12.0 | 23% |
| `stl/stanchion.stl` | 80 × 33 × 156 | 145.5 | 79.4 | 45% |
| `stl/stop_post.stl` | 30 × 22 × 36 | 7.4 | 6.1 | 18% |
| **All five** | | 228.9 | 147.3 | 36% |

**Revision 3 (2026-12-18):** rounded outlines, ribs and lightening cut-outs: an arched cradle plate, a spoked tray under the cup, an A-frame stanchion with a stepped 16 mm column, a slotted arm, a wedge stop post and a ribbed marker post. Every hole, pocket, the axle height and the marker height are unchanged, and each part still prints flat without supports. Volumes are solid volumes; actual filament depends on infill. The lighter arm shifts the pendulum period slightly; the bench calibration measures the period, so nothing else changes.

**Revision 3a:** the revision 3 stop post and stanchion feet occupied the same space. The stanchion foot is now shorter at the back, its rear holes moved from y = 24 to 20, the stop post foot moved to y = 26–48 and its holes to y = 31 and 43. **This changes the base drilling pattern.**

Checks: `python -m pytest -q test_parts.py` renders every part and checks every hole at full diameter, the cup-floor height, bed contact, overhangs (no more than before), one connected piece and the saving.

## Printing

- Stage 1, bench and demo: PLA+, indoors only. It softens at about 55–60 °C: never outdoors or in a barn, and never left in a parked vehicle or closed trunk in a warm climate.
- Stage 2, field trial, once the geometry is settled: ASA for sun and barns, or PETG for shade. Set `material_profile` to `ASA_FIELD` or `PETG_FIELD` and export again; the STL files are `PLA_BENCH`.
- Guide: https://oasisagritech.org/designs/print-guide/

3D view: https://oasisagritech.org/designs/camel-curd-optics/

Licence: CERN-OHL-P-2.0 (hardware).
