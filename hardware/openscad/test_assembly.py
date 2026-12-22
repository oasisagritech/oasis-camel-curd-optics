"""Checks the assembled cradle: no two parts occupy the same space at rest or cocked.

test_parts.py looks at one part at a time, so it cannot see two parts clashing on the base
(revision 3: stop post and stanchion feet, 964 mm3).

Run from this folder: python -m pytest -q test_assembly.py
Set SCAD_UNDER_TEST to check another copy of pendulum_cradle.scad.
"""
import itertools
import os
import subprocess
from pathlib import Path

import numpy as np
import pytest

from check_parts import OPENSCAD, PARTS, SCAD, _read_stl, bbox, render, volume

SOURCE = Path(os.environ.get("SCAD_UNDER_TEST", SCAD)).resolve()
AXLE_Z = 122.0             # as in assembly(); test_parts.py uses the same value
MOVING = {"cradle", "arm"}  # rendered about the axle; they swing together by the cocking angle
ANGLES = [0, 6, 12, 15]
MAX_OVERLAP = 1.0           # mm3; faces that only touch have no volume


def placed_box(name, deg):
    """Bounding box of a part where assembly() puts it."""
    pts = render(name, SOURCE)[0].reshape(-1, 3)
    if name in MOVING:
        a = np.radians(deg)    # rotate([0, -deg, 0])
        x, y, z = pts.T
        pts = np.stack([x * np.cos(a) - z * np.sin(a), y, x * np.sin(a) + z * np.cos(a) + AXLE_Z], axis=1)
    return pts.min(0), pts.max(0)


def call(name, deg):
    if name in MOVING:
        return f"translate([0, 0, {AXLE_Z}]) rotate([0, {-deg}, 0]) {name}();"
    return f"{name}();"


def overlap(a, b, deg, tmp):
    """Volume shared by two placed parts, in mm3."""
    lo_a, hi_a = placed_box(a, deg)
    lo_b, hi_b = placed_box(b, deg)
    if np.any(np.minimum(hi_a, hi_b) <= np.maximum(lo_a, lo_b)):
        return 0.0             # boxes apart: no need to run OpenSCAD
    scad, out = tmp / "pair.scad", tmp / "pair.stl"
    # the 1 mm3 cube far away means a clean render always writes a file, even with no overlap
    scad.write_text(f'include <{SOURCE.as_posix()}>\npart = "none";\n'
                    f"intersection() {{ {call(a, deg)} {call(b, deg)} }}\n"
                    "translate([1000, 1000, 1000]) cube(1);\n")
    r = subprocess.run([OPENSCAD, "--hardwarnings", "-o", str(out), str(scad)], capture_output=True, text=True)
    assert r.returncode == 0 and out.exists(), f"{a}/{b}: OpenSCAD failed: {r.stderr}"
    return volume(_read_stl(out)) - 1.0


def pairs():
    """Every pair once per angle that changes where the two sit relative to each other."""
    for a, b in itertools.combinations(PARTS, 2):
        for deg in ANGLES if (a in MOVING) != (b in MOVING) else [0]:
            yield a, b, deg


@pytest.mark.parametrize("a,b,deg", list(pairs()))
def test_parts_do_not_overlap(a, b, deg, tmp_path):
    v = overlap(a, b, deg, tmp_path)
    assert v <= MAX_OVERLAP, f"{a} and {b} share {v:.0f} mm3 at {deg} degrees"
