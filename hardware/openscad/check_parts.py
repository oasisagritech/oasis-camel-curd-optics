"""Render pendulum_cradle.scad parts with the OpenSCAD CLI and measure them.

python check_parts.py baseline   writes baseline.json from the current scad
python check_parts.py table      prints volume before/after per part
"""
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent
SCAD = HERE / "pendulum_cradle.scad"
OPENSCAD = os.environ.get("OPENSCAD", r"C:\Program Files\OpenSCAD\openscad.com")
PARTS = ["cradle", "arm", "stanchion", "stop_post", "marker_post"]
_cache = {}


def _read_stl(path):
    data = Path(path).read_bytes()
    if data[:5] == b"solid" and b"facet" in data[:400]:
        v = [list(map(float, l.split()[1:4])) for l in data.decode().splitlines() if l.strip().startswith("vertex")]
        return np.array(v, dtype=float).reshape(-1, 3, 3)
    n = int.from_bytes(data[80:84], "little")
    rec = np.frombuffer(data[84:84 + 50 * n], dtype=np.dtype([("n", "<f4", 3), ("v", "<f4", (3, 3)), ("a", "<u2")]))
    return rec["v"].astype(float)


def render(part, scad=SCAD):
    """Return (triangles N x 3 x 3, OpenSCAD log) for one part."""
    key = (part, str(scad), Path(scad).stat().st_mtime)
    if key not in _cache:
        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / f"{part}.stl"
            r = subprocess.run([OPENSCAD, "-o", str(out), "-D", f'part="{part}"', str(scad)],
                               capture_output=True, text=True)
            if r.returncode or not out.exists():
                raise RuntimeError(r.stderr)
            _cache[key] = (_read_stl(out), r.stderr)
    return _cache[key]


def volume(tris):
    a, b, c = tris[:, 0], tris[:, 1], tris[:, 2]
    return abs(np.einsum("ij,ij->i", a, np.cross(b, c)).sum() / 6.0)


def bbox(tris):
    pts = tris.reshape(-1, 3)
    return pts.min(0), pts.max(0)


def bed_area(tris, axis=2):
    """Area of facets lying on the part's lowest plane along axis and facing down it."""
    lo = tris[:, :, axis].min()
    on = np.all(np.abs(tris[:, :, axis] - lo) < 1e-3, axis=1)
    n = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    down = n[:, axis] < 0
    return float(np.linalg.norm(n[on & down], axis=1).sum() / 2)


def inside(tris, point):
    """Ray-parity test (Moller-Trumbore) along a slightly skewed direction."""
    o = np.asarray(point, float)
    d = np.array([1.0, 0.0123, 0.0071]); d /= np.linalg.norm(d)
    v0, e1, e2 = tris[:, 0], tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0]
    p = np.cross(d, e2)
    det = np.einsum("ij,ij->i", e1, p)
    ok = np.abs(det) > 1e-12
    inv = np.where(ok, 1.0 / np.where(ok, det, 1), 0)
    t = o - v0
    u = np.einsum("ij,ij->i", t, p) * inv
    q = np.cross(t, e1)
    v = (q @ d) * inv
    w = np.einsum("ij,ij->i", e2, q) * inv
    hit = ok & (u >= 0) & (v >= 0) & (u + v <= 1) & (w > 1e-9)
    return bool(hit.sum() % 2)


def overhang_area(tris, axis=2, limit_deg=45.0, skip=0.7):
    """Area of downward faces steeper than limit_deg from vertical, ignoring the bed plane and the
    first `skip` mm above it (the 0.6 mm bed chamfer). These faces would need support or bridging."""
    lo = tris[:, :, axis].min()
    n = np.cross(tris[:, 1] - tris[:, 0], tris[:, 2] - tris[:, 0])
    area = np.linalg.norm(n, axis=1) / 2
    unit = n[:, axis] / np.maximum(2 * area, 1e-12)
    steep = unit < -np.cos(np.radians(limit_deg)) - 1e-6
    above = tris[:, :, axis].max(axis=1) > lo + skip
    return float(area[steep & above].sum())


def shells(tris):
    """Number of separate closed shells (triangles joined through shared vertices)."""
    v = np.round(tris.reshape(-1, 3), 4)
    _, idx = np.unique(v, axis=0, return_inverse=True)
    idx = idx.reshape(-1, 3)
    parent = list(range(idx.max() + 1))
    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for a, b, c in idx:
        ra, rb, rc = find(a), find(b), find(c)
        parent[rb] = ra; parent[find(rc)] = ra
    return len({find(i) for i in np.unique(idx)})


def measure(part, scad=SCAD):
    tris, _ = render(part, scad)
    lo, hi = bbox(tris)
    ax = 1 if part == "arm" else 2
    return {"volume": round(volume(tris), 1), "bed_area": round(bed_area(tris, ax), 1),
            "overhang": round(overhang_area(tris, ax), 1),
            "size": [round(float(x), 2) for x in (hi - lo)]}


if __name__ == "__main__":
    base_path = HERE / "baseline.json"
    if sys.argv[1:] == ["baseline"]:
        base_path.write_text(json.dumps({p: measure(p) for p in PARTS}, indent=2) + "\n")
        print(base_path.read_text())
    else:
        base = json.loads(base_path.read_text())
        print("| Part | Before (cm3) | After (cm3) | Saved |\n|---|---|---|---|")
        for p in PARTS:
            b, a = base[p]["volume"], measure(p)["volume"]
            print(f"| {p} | {b/1000:.1f} | {a/1000:.1f} | {100*(1-a/b):.0f}% |")
