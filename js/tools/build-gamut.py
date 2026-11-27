"""Build the gamut edge of an RGB gamut for mHSL and write it for mhsl.js (a gamut module) and for the Python package
(a data file, read by mhsl.gamuts).

For each OKLab hue θ (0.25° steps) and aLCh26 lightness ℓ (the grid of the sRGB table), c_max(θ, ℓ) is the largest
colourfulness whose colour still lies inside the gamut, found by bisection with the Python package's aLCh26, and
judged with the same relative tolerance as sRGB: every linear channel at least −0.001 times the brightest and at
most 1.001. It also finds SPLIT, where rays of constant hue and lightness leave the gamut and come back in.

The gamut's linear RGB to XYZ matrix is worked out from its primaries and the white of the sRGB matrix
(0.9505, 1, 1.089), so that equal channels are the same grey in every gamut and the greys keep c = 0.

Usage (from the repository root):
    uv run --project py python js/tools/build-gamut.py display-p3        # js/mhsl-p3.js, py/.../gamut_display-p3.npz
    uv run --project py python js/tools/build-gamut.py srgb --check      # compares with the shipped sRGB table
"""
from __future__ import annotations

import argparse
import base64
import json
import sys
import time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "py" / "src"))
from mhsl import alch26 as a26  # noqa: E402

SRGB_DATA = ROOT / "py" / "src" / "mhsl" / "data" / "gamut_srgb.npz"
TOL = 1e-3
WHITE = a26.RGB_TO_XYZ.sum(1)          # the white of the sRGB matrix, shared by every gamut

# x, y chromaticities of the red, green and blue primaries
PRIMARIES = {
    "srgb": [(0.64, 0.33), (0.30, 0.60), (0.15, 0.06)],
    "display-p3": [(0.680, 0.320), (0.265, 0.690), (0.150, 0.060)],
}
MODULES = {"display-p3": "mhsl-p3.js"}
# Lightness from which the grid steps by 0.05 (90 in the sRGB table). In P3 the ridge between yellow and green
# crosses the 0.5 steps at ℓ 84–90 at too steep an angle for the interpolation; with 0.05 from 80, every colour
# on the edges of the cube below l 99 is reachable.
FINE_FROM = {"display-p3": 80.0}
# The shipped sRGB table was made with the inverse matrix as rounded in the sRGB standard (IEC 61966-2-1).
SRGB_XYZ_TO_RGB_ROUNDED = np.array([[3.2406, -1.5372, -0.4986],
                                    [-0.9689, 1.8758, 0.0415],
                                    [0.0557, -0.2040, 1.0570]])


def rgb_to_xyz(name: str) -> np.ndarray:
    """Linear RGB to XYZ (white Y = 1) from the primaries, scaled so that RGB (1, 1, 1) is WHITE."""
    if name == "srgb":
        return a26.RGB_TO_XYZ.copy()
    xyz = np.array([[x / y, 1.0, (1 - x - y) / y] for x, y in PRIMARIES[name]]).T
    m = xyz * np.linalg.solve(xyz, WHITE)
    return np.where(np.abs(m) < 1e-12, 0.0, m)


def margin(lin):
    """How far linear-light colours lie inside the gamut within the tolerance; negative outside."""
    top, bottom = lin.max(-1), lin.min(-1)
    m = np.minimum(bottom + TOL * np.maximum(top, 0), 1 + TOL - top)
    return np.where(np.isfinite(m), m, -1.0)


def build(xyz_to_rgb: np.ndarray, theta: np.ndarray, ell: np.ndarray, top: float = 200.0) -> np.ndarray:
    cmax = np.zeros((len(theta), len(ell)))
    t0 = time.time()
    for j0 in range(0, len(ell), 60):
        js = slice(j0, min(j0 + 60, len(ell)))
        T, E = np.meshgrid(theta, ell[js], indexing="ij")
        lo, hi = np.zeros(T.shape), np.full(T.shape, top)
        for _ in range(28):
            mid = 0.5 * (lo + hi)
            ok = margin(a26.to_xyz(E, mid, T) @ xyz_to_rgb.T) >= 0
            lo, hi = np.where(ok, mid, lo), np.where(ok, hi, mid)
        cmax[:, js] = lo
    cmax[:, 0] = 0.0
    assert cmax.max() < top - 1, "raise the upper bound of the bisection"
    print(f"  c_max table {len(theta)} × {len(ell)} in {time.time() - t0:.0f} s, largest c_max {cmax.max():.1f}")
    return cmax


def split_rays(xyz_to_rgb, theta, ell, cmax):
    """Hue and lightness of the rays that leave the gamut below their table value and come back in, checked at
    every hue, every 6th lightness and 60 points below the table value (as glsl/tools/build-tables.py)."""
    T, E = np.meshgrid(np.arange(len(theta)), np.arange(6, len(ell), 6), indexing="ij")
    th, el, top = theta[T.ravel()], ell[E.ravel()], cmax[T.ravel(), E.ravel()]
    keep = top > 1
    th, el, top = th[keep], el[keep], top[keep]
    split = np.zeros(len(th), bool)
    for f in np.linspace(0.8, 0.999, 60):
        split |= margin(a26.to_xyz(el, f * top, th) @ xyz_to_rgb.T) < 0
    return th[split], el[split]


def split_region(th, el):
    """One hue range and the top lightness around the split rays, widened by half a degree and 3 lightness units."""
    if not len(th):
        return [0.0, -1.0, -1.0]
    hues = np.unwrap(np.radians(th)) * 180 / np.pi
    if np.ptp(hues) > 10:
        raise SystemExit(f"split rays at more than one place: hues {np.unique(np.round(th))}")
    return [float(hues.min() % 360 - 0.5), float(hues.min() % 360 + np.ptp(hues) + 0.5), float(el.max() + 3.0)]


def encode(cmax):
    """16-bit log values, residuals of left + above − diagonal, zigzag varints, base64 (as js/tools/build-table.py)."""
    pos = cmax > 0
    lo, hi = float(np.log(cmax[pos].min())), float(np.log(cmax[pos].max()))
    q = np.zeros(cmax.shape, np.uint16)
    q[pos] = np.round((np.log(cmax[pos]) - lo) / (hi - lo) * 65534).astype(np.uint16) + 1
    qi = q.astype(np.int64)
    left = np.pad(qi, ((0, 0), (1, 0)))[:, :-1]
    above = np.pad(qi, ((1, 0), (0, 0)))[:-1]
    diag = np.pad(qi, ((1, 0), (1, 0)))[:-1, :-1]
    r = (qi - (left + above - diag)).ravel()
    z = np.where(r >= 0, 2 * r, -2 * r - 1)
    buf = bytearray()
    for x in z.tolist():
        while x >= 128:
            buf.append((x & 127) | 128)
            x >>= 7
        buf.append(x)
    return lo, hi, base64.b64encode(bytes(buf)).decode()


def main():
    p = argparse.ArgumentParser()
    p.add_argument("gamut", choices=sorted(PRIMARIES))
    p.add_argument("--check", action="store_true", help="compare with the shipped sRGB table, write nothing")
    p.add_argument("--fine-from", type=float, help="lightness from which the grid steps by 0.05 (default: FINE_FROM, else 90)")
    args = p.parse_args()

    ref = np.load(SRGB_DATA)
    theta, ell = ref["theta"].astype(float), ref["ell"].astype(float)
    fine_from = args.fine_from if args.fine_from is not None else FINE_FROM.get(args.gamut)
    if fine_from is not None:
        # the 0.05 steps of the top start lower, where the ridge between yellow and green crosses the 0.5 steps
        ell = np.unique(np.round(np.r_[ell[ell < fine_from], np.arange(fine_from, 100.0001, 0.05)], 4))
    m = rgb_to_xyz(args.gamut)
    inv = SRGB_XYZ_TO_RGB_ROUNDED if args.gamut == "srgb" else np.linalg.inv(m)
    print(f"{args.gamut}: RGB to XYZ\n{np.array2string(m, precision=10)}")
    cmax = build(inv, theta, ell)
    th, el = split_rays(inv, theta, ell, cmax)
    if len(th):
        print(f"  split rays: {len(th)}, at hues {np.unique(np.round(th))}, lightness up to {el.max():.1f}")
    else:
        print("  no split rays")

    if args.check and fine_from is None:
        old = ref["cmax"].astype(float)
        both = (old > 0) & (cmax > 0)
        rel = np.abs(cmax[both] - old[both]) / old[both]
        print(f"  against the shipped table: relative difference median {np.median(rel):.1e}, "
              f"99.9 % {np.quantile(rel, 0.999):.1e}, max {rel.max():.1e}; "
              f"zero in one only: {int(((old > 0) != (cmax > 0)).sum())}")
        return

    split = split_region(th, el)
    # both implementations get the same values: stored as float32 for Python, and encoded from those for JS
    cmax32 = cmax.astype(np.float32)
    data = ROOT / "py" / "src" / "mhsl" / "data" / f"gamut_{args.gamut}.npz"
    np.savez_compressed(data, theta=theta, ell=ell, cmax=cmax32, rgb_to_xyz=m, split=np.array(split))
    print(f"wrote {data.relative_to(ROOT)}: {data.stat().st_size / 1e6:.2f} MB")
    lo, hi, b64 = encode(cmax32.astype(np.float64))
    name = args.gamut
    out = ROOT / "js" / MODULES[name]
    out.write_text(
        "// Generated by js/tools/build-gamut.py. Do not edit.\n"
        f"// {name} as a gamut for mHSL: pass it in the options, e.g. mhsl({{ h: 30, s: 1, l: 60 }}, [0, 1, 0], {{ gamut: p3 }}),\n"
        "// so that s = 1 lies on its edge. Its gamut edge c_max(θ, ℓ) is stored as in mhsl-table.js.\n"
        "export default Object.freeze({\n"
        f"  name: {json.dumps(name)},\n"
        f"  rgbToXyz: {json.dumps(m.tolist())},\n"
        f"  thetaCount: {len(theta)},\n"
        f"  thetaStep: {float(theta[1] - theta[0])!r},\n"
        f"  ell: [{', '.join(repr(float(x)) for x in ell)}],\n"
        f"  logMin: {lo!r},\n"
        f"  logMax: {hi!r},\n"
        f"  split: {json.dumps(split)},  // OKLab hue from, to, and lightness up to\n"
        f'  residuals: "{b64}",\n'
        "});\n")
    print(f"wrote {out.relative_to(ROOT)}: {out.stat().st_size / 1e6:.2f} MB, split {split}")


if __name__ == "__main__":
    main()
