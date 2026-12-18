"""Checks the printable cradle parts: function unchanged, lighter, flat on the bed, clean render.

Run from this folder: python -m pytest -q test_parts.py
Coordinates are the ones each part= option renders in (see pendulum_cradle.scad).
"""
import json
from pathlib import Path

import pytest

import math

from check_parts import render, volume, bbox, bed_area, inside, shells, overhang_area

HERE = Path(__file__).parent
BASE = json.loads((HERE / "baseline.json").read_text())
PARTS = ["cradle", "arm", "stanchion", "stop_post", "marker_post"]
AXLE_Z = 122.0          # arm_len 100 + washer 24/2 + clearance 10
PRINT_AXIS = {"arm": 1}  # the arm prints lying on its back face (min y); the rest on min z

# points that must stay empty (holes, bores, pockets)
OPEN = {
    "stanchion": [(0, 1, AXLE_Z), (0, 11, AXLE_Z), (0, 21, AXLE_Z),            # axle bore
                  (10, 3, AXLE_Z), (10, 19, AXLE_Z),                           # bearing pockets
                  (-3.534, 11, AXLE_Z + 16.629), (-6.729, 11, AXLE_Z + 25.114),  # cocking pins 12 and 15 deg
                  (32, -2, 3), (-32, -2, 3), (32, 24, 3), (-32, 24, 3)],       # M5 foot holes
    "cradle": [(0, -8, 0), (0, -8, 17), (0, -8, 26),                            # axle, pin holes
               (0, -41, -19.5), (15, -41, -19.5),                               # inside the cup seat
               (29, -41, -19.5), (-29, -41, -19.5)],                            # M3 thumbscrew holes
    "arm": [(0, 32, 0), (0, 32, -100), (0, 36, -100)],                          # M8 axle, M12 weight bolt
    "stop_post": [(-13, 32, 22), (-34, 24, 3), (-34, 40, 3)],                   # pad pocket, M5 holes
    "marker_post": [(-55, -41, 121.4)],                                         # marker pin
}
# points that must stay solid (load paths and contact faces)
SOLID = {
    "cradle": [(24, -41, -24.5), (-24, -41, -24.5), (0, -17, -24.5), (0, -65, -24.5)],  # cup rests on these
    "arm": [(4.75, 32, -50), (-4.75, 32, -50)],                                 # both rails beside the slot
    "stop_post": [(-13, 32, 34), (-13, 32, 10)],                                 # +x face around the pad
    "marker_post": [(-55, -41, 125)],
}


@pytest.fixture(scope="module", params=PARTS)
def part(request):
    tris, log = render(request.param)
    return request.param, tris, log


def test_renders_clean(part):
    name, tris, log = part
    assert len(tris) > 0
    assert "WARNING" not in log, log


def test_lighter_by_15_percent(part):
    name, tris, _ = part
    assert volume(tris) <= 0.85 * BASE[name]["volume"], f"{name}: {volume(tris):.0f} vs {BASE[name]['volume']:.0f} mm3"


def test_still_flat_on_the_bed(part):
    name, tris, _ = part
    ax = PRINT_AXIS.get(name, 2)
    assert bed_area(tris, ax) >= 0.6 * BASE[name]["bed_area"]


def test_key_heights_unchanged(part):
    name, tris, _ = part
    if name in ("stanchion", "marker_post"):
        lo, hi = bbox(tris)
        assert abs((hi[2] - lo[2]) - BASE[name]["size"][2]) < 0.05


def test_holes_still_open(part):
    name, tris, _ = part
    for p in OPEN.get(name, []):
        assert not inside(tris, p), f"{name}: {p} is blocked"


def test_load_paths_still_solid(part):
    name, tris, _ = part
    for p in SOLID.get(name, []):
        assert inside(tris, p), f"{name}: {p} is empty"


def test_one_connected_piece(part):
    """One closed shell: a loose piece or an internal void would add a shell."""
    name, tris, _ = part
    assert shells(tris) == 1, f"{name}: {shells(tris)} shells"


# holes as (centre, axis, diameter): a ring of points just inside each bore must stay empty,
# so a rib that half-blocks a hole, or a bore that narrows, fails
HOLES = {
    "stanchion": [((0, 11, AXLE_Z), "y", 9.0), ((0, 3, AXLE_Z), "y", 22.15), ((0, 19, AXLE_Z), "y", 22.15),
                  ((-3.534, 11, AXLE_Z + 16.629), "y", 4.3), ((-6.729, 11, AXLE_Z + 25.114), "y", 4.3),
                  ((32, -2, 3), "z", 5.4), ((-32, -2, 3), "z", 5.4), ((32, 24, 3), "z", 5.4), ((-32, 24, 3), "z", 5.4)],
    "cradle": [((0, -8, 0), "y", 8.4), ((0, -8, 17), "y", 4.3), ((0, -8, 26), "y", 4.3), ((29, -41, -19.5), "x", 3.2)],
    "arm": [((0, 32, 0), "y", 8.4), ((0, 32, -100), "y", 12.5)],
    "stop_post": [((-34, 24, 3), "z", 5.4), ((-34, 40, 3), "z", 5.4)],
    "marker_post": [((-55, -41, 121.4), "x", 2.5)],
}


def _ring(c, axis, d, n=8):
    r = d / 2 - 0.3
    for k in range(n):
        a = 2 * math.pi * k / n
        u, v = r * math.cos(a), r * math.sin(a)
        x, y, z = c
        yield {"x": (x, y + u, z + v), "y": (x + u, y, z + v), "z": (x + u, y + v, z)}[axis]


def test_holes_full_diameter(part):
    name, tris, _ = part
    for c, axis, d in HOLES.get(name, []):
        for p in _ring(c, axis, d):
            assert not inside(tris, p), f"{name}: hole d{d} at {c} blocked at {p}"


def test_no_new_overhangs(part):
    """Downward faces steeper than 45 deg (need support or bridging) must not grow."""
    name, tris, _ = part
    ax = PRINT_AXIS.get(name, 2)
    assert overhang_area(tris, ax) <= BASE[name]["overhang"] + 15, f"{name}: {overhang_area(tris, ax):.0f} vs {BASE[name]['overhang']:.0f} mm2"


def test_print_height_unchanged(part):
    name, tris, _ = part
    lo, hi = bbox(tris)
    assert abs((hi[2] - lo[2]) - BASE[name]["size"][2]) < 0.05


def test_cup_floor_height_unchanged():
    """The cup floor (tray top) stays 22.5 mm below the axle: it sets the centre of mass."""
    tris, _ = render("cradle")
    assert inside(tris, (24, -41, -22.7)) and not inside(tris, (24, -41, -22.3))
