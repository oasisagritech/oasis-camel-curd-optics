# Release notes

## v0.1.3 (2026-12-24)

Also in this release: printable cradle parts revision 3 and 3a (rounded, ribbed, 36% less plastic; stop post and stanchion feet no longer overlap), with OpenSCAD source, STLs and a part checker. Licences: MIT for software, CERN-OHL-P-2.0 for hardware, CC BY 4.0 for documentation.

Adds a proposed **single-axis pendulum cradle** option for the bench, and a 10-minute water-and-gel repeatability test.

- New: `docs/PENDULUM_CRADLE_SPEC_AND_TEST_PROTOCOL.md` (geometry, drop-time check, parts, bench test with pass targets).
- New: `hardware/openscad/pendulum_cradle.scad` (cradle, weight arm, stanchion, stop post, marker post). **CAD drafted only**: not rendered to STL, sliced or printed.
- Changed: `kit/BOM.csv`, `kit/README.md` and `kit/index.html` list the extra parts and link the spec; `bench-kit-v1.zip` rebuilt.
- Changed: the lab tracks edges to a fraction of an analysis pixel (`Optics.edgeSubpixel`, the contrast-weighted centre of the best row and its neighbours); positions and peaks are no longer whole pixels. In the virtual bench test (`sim/`) a steady jig with a 6 px gel peak passed the 5 % repeatability check in 65 % of 5-drop sets with whole pixels and in 100 % with sub-pixel edges. Optics version 0.1.3.
- Unchanged: the three modeled example videos, and revision 1 (hand-lifted stop), which stays as the fallback.

Status: research prototype. The cradle has not been built or measured, and the acceptance targets in the spec are goals, not results. Readings have still not been compared with a rheometer.
