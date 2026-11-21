"""Writes the constants and tables of glsl/mhsl.glsl from the Python package (py/), between its
BEGIN GENERATED and END GENERATED lines.

The shader computes the sRGB gamut edge itself, so it needs no gamut table. The tables hold what can't be
computed per pixel, all derived from the package's gamut table:

  knots     the 40 Munsell hue knots of the H axis
  global    the soft lower envelope over all hues (hue strength 1), against lightness
  gamut max the gamut edge of the most colourful hue, against lightness, to bound the search of the edge
  hue       the envelope at hue strength ½, as a log difference from the global one, over hue and lightness
  band      per hue, the least and most colourful point of the lightness band 25–75 (log), at hue strength
            0 (band0, at every hue of the gamut table), ½ and 1, for the lightness weight
  split     where rays of constant hue and lightness leave sRGB and come back in, near the blue primary

Usage (from the repository root):
    uv run --project py python glsl/tools/build-tables.py          # rewrite glsl/mhsl.glsl
    uv run --project py python glsl/tools/build-tables.py --check  # exit 1 if it is out of date
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "py" / "src"))
from mhsl import _surface as sf  # noqa: E402
from mhsl import alch26 as a26  # noqa: E402

SHADER = ROOT / "glsl" / "mhsl.glsl"
BEGIN, END = "// BEGIN GENERATED", "// END GENERATED"

GLOBAL_L = 401           # lightness nodes of the global envelope, 0–100
HUE_T, HUE_L = 45, 101   # hue × lightness nodes of the envelope at hue strength ½
BAND_T = 360             # hue nodes of the band table at hue strength ½ and 1 (at 0, every hue of the gamut table)
PER_LINE = 6             # vec4 per line

# XYZ to linear sRGB as rounded in the sRGB standard (IEC 61966-2-1), with which the gamut table was made
XYZ_TO_RGB_ROUNDED = [[3.2406, -1.5372, -0.4986],
                      [-0.9689, 1.8758, 0.0415],
                      [0.0557, -0.2040, 1.0570]]


def f(x: float, digits: int = 9) -> str:
    """A GLSL float literal."""
    s = f"{float(x):.{digits}g}"
    if "e" in s:
        mant, exp = s.split("e")
        if "." not in mant:
            mant += ".0"
        return f"{mant}e{int(exp)}"
    return s if "." in s else s + ".0"


def vec3(v) -> str:
    return "vec3(" + ", ".join(f(x, 10) for x in v) + ")"


def mat3(m) -> str:
    """Row-major m as a GLSL mat3, which takes columns."""
    m = np.asarray(m, float)
    return "mat3(" + ", ".join(f(m[r, c], 10) for c in range(3) for r in range(3)) + ")"


def half_table(name: str, values, comment: str) -> str:
    """A table of 16-bit floats, two to a uint and eight to a uvec4, read through unpackHalf2x16."""
    v = np.asarray(values, float).ravel()
    v = np.concatenate([v, np.zeros(-len(v) % 8)])
    if np.abs(v).max() > 60000:
        raise SystemExit(f"{name} doesn't fit 16-bit floats")
    bits = v.astype(np.float16).view(np.uint16).astype(np.uint32)
    words = bits[0::2] | (bits[1::2] << 16)         # unpackHalf2x16 takes x from the low half
    quads = [f"uvec4({', '.join(f'0x{w:08x}u' for w in words[i:i + 4])})" for i in range(0, len(words), 4)]
    lines = [", ".join(quads[i:i + PER_LINE]) for i in range(0, len(quads), PER_LINE)]
    body = ",\n  ".join(lines)
    accessor = name.lower().replace("mhsl_", "")
    accessor = "mhsl" + "".join(w.capitalize() for w in accessor.split("_")) + "At"
    return (f"// {comment}\nconst uvec4 {name}[{len(quads)}] = uvec4[](\n  {body});\n"
            f"float {accessor}(int i) {{ return unpackHalf2x16({name}[i >> 3][(i >> 1) & 3])[i & 1]; }}\n")


def table(name: str, values, comment: str, digits: int) -> str:
    v = list(np.asarray(values, float).ravel())
    n = len(v)
    v += [0.0] * (-n % 4)
    quads = [f"vec4({', '.join(f(x, digits) for x in v[i:i + 4])})" for i in range(0, len(v), 4)]
    lines = [", ".join(quads[i:i + PER_LINE]) for i in range(0, len(quads), PER_LINE)]
    body = ",\n  ".join(lines)
    accessor = name.lower().replace("mhsl_", "")
    accessor = "mhsl" + "".join(w.capitalize() for w in accessor.split("_")) + "At"
    return (f"// {comment}\nconst vec4 {name}[{len(quads)}] = vec4[](\n  {body});\n"
            f"float {accessor}(int i) {{ return {name}[i >> 2][i & 3]; }}\n")


def envelope(logc: np.ndarray, s: float) -> np.ndarray:
    """The soft lower envelope over hue at hue strength s, before it is capped by the gamut (as sf._hue_envelope)."""
    n = logc.shape[0]
    h = n // 2
    kappa = sf.K * (1 - s) / s * sf.DTH / sf.TAU
    u = -logc / sf.TAU
    fwd = sf._window_lse(np.concatenate([u[n - h:], u]), kappa, h + 1)[h:]
    ur = u[(-np.arange(n)) % n]
    bwd = sf._window_lse(np.concatenate([ur[n - (h - 1):], ur]), kappa, h - 1)[h - 1:]
    bwd = bwd[(-np.arange(n) - 1) % n] - kappa
    return -sf.TAU * np.logaddexp(fwd, bwd)


def margin(lin, tol=1e-3):
    """How far linear-light colours lie inside sRGB within the libraries' tolerance; negative outside."""
    top, bottom = lin.max(-1), lin.min(-1)
    m = np.minimum(bottom + tol * np.maximum(top, 0), 1 + tol - top)
    return np.where(np.isfinite(m), m, -1.0)


def split_region():
    """Hue range and top lightness of the rays that leave sRGB below their gamut-table value and come back.

    Checked on every hue of the table and every 6th lightness, at 60 points below the table value; the
    region is widened by half a degree and 3 lightness units. Fails if the split rays aren't in one place."""
    T, E = np.meshgrid(np.arange(len(sf.THETA)), np.arange(6, len(sf.ELL), 6), indexing="ij")
    th, ell, top = sf.THETA[T.ravel()], sf.ELL[E.ravel()], sf.CMAX[T.ravel(), E.ravel()]
    keep = top > 1
    th, ell, top = th[keep], ell[keep], top[keep]
    split = np.zeros(len(th), bool)
    for f in np.linspace(0.8, 0.999, 60):
        split |= margin(a26.to_linear(ell, f * top, th)) < 0
    if not split.any():
        return (0.0, -1.0, -1.0)
    hues = np.unwrap(np.radians(th[split])) * 180 / np.pi
    if np.ptp(hues) > 10:
        raise SystemExit(f"split rays at more than one place: hues {np.unique(np.round(th[split]))}")
    return (hues.min() % 360 - 0.5, hues.min() % 360 + np.ptp(hues) + 0.5, ell[split].max() + 3.0)


def generate() -> str:
    cmax = sf.CMAX.copy()
    cmax[:, 0] = 0.0
    logc = np.log(np.maximum(cmax, 1e-6))
    ell, n = sf.ELL, logc.shape[0]
    env = {s: envelope(logc, s) for s in (0.5, 1.0)}

    # the global envelope doesn't depend on hue; stored as colourfulness, so it can be interpolated near black
    lg = np.linspace(0, 100, GLOBAL_L)
    glob = np.interp(lg, ell, np.exp(env[1.0][0]))
    # the most colourful hue's gamut edge, an upper bound for the shader's search of the edge
    gmax = np.interp(lg, ell, cmax.max(0))
    # the envelope at strength ½, as a log difference from the global one
    lh = np.linspace(0, 100, HUE_L)
    ih = np.round(np.arange(HUE_T) * (360 / HUE_T) / sf.DTH).astype(int) % n
    hue = np.array([np.interp(lh, ell, env[0.5][i] - env[1.0][i]) for i in ih])
    # band: per hue, least and most colourful point of ℓ 25–75 after the hue envelope. At strength 0 it
    # follows the sharp peaks of the gamut and is kept at every hue of the gamut table; at ½ and 1 it is smooth.
    band_mask = (ell >= sf.BAND[0]) & (ell <= sf.BAND[1])
    ib = np.round(np.arange(BAND_T) * (360 / BAND_T) / sf.DTH).astype(int) % n
    band = [logc[:, band_mask].min(1), logc[:, band_mask].max(1)]
    for s in (0.5, 1.0):
        log_ct = np.minimum(env[s], logc)
        band += [log_ct[ib][:, band_mask].min(1), log_ct[ib][:, band_mask].max(1)]
    # stored as the difference from a constant near their middle, where 16-bit floats are finest
    band = np.concatenate(band)
    band_offset = float(np.round((band.min() + band.max()) / 2, 2))
    split = split_region()
    if not np.allclose(split, sf.SPLIT):
        raise SystemExit(f"the split region is now {split}: update SPLIT in py/src/mhsl/_surface.py")

    # viewing-condition constants, as alch26.py computes them
    out = [BEGIN + " (glsl/tools/build-tables.py, don't edit)",
           "// Each table is packed four values to a vec4, or eight 16-bit values to a uvec4, and read value by",
           "// value through the function below it, since some mobile GPUs reject arrays of more than about",
           "// 4,096 elements. Small tables also compile faster on some phones.",
           "",
           f"const mat3 MHSL_RGB_TO_XYZ = {mat3(a26.RGB_TO_XYZ)};",
           f"const mat3 MHSL_XYZ_TO_RGB = {mat3(a26.XYZ_TO_RGB)};",
           "// The libraries' gamut table was made with the rounded inverse printed in the sRGB standard",
           "// (IEC 61966-2-1); the shader uses it where it works out the table's gamut edge.",
           f"const mat3 MHSL_XYZ_TO_RGB_GAMUT = {mat3(XYZ_TO_RGB_ROUNDED)};",
           f"const mat3 MHSL_M16 = {mat3(a26._M16)};",
           f"const mat3 MHSL_M16_INV = {mat3(a26._M16_INV)};",
           f"const mat3 MHSL_OK_M1 = {mat3(a26._OK_M1)};",
           f"const mat3 MHSL_OK_M2 = {mat3(a26._OK_M2)};",
           f"const vec3 MHSL_D_RGB = {vec3(a26._D_RGB)};",
           f"const float MHSL_F_L = {f(a26._F_L, 10)};",
           f"const float MHSL_F_L4 = {f(a26._F_L ** 0.25, 10)};   // F_L^0.25",
           f"const float MHSL_N_BB = {f(a26._N_BB, 10)};",
           f"const float MHSL_CZ = {f(a26._C * a26._Z, 10)};      // c · z",
           f"const float MHSL_A_W = {f(a26._A_W, 10)};",
           f"const float MHSL_T_FACTOR = {f((1.64 - 0.29 ** a26._N) ** 0.73, 10)};",
           "",
           f"const int MHSL_KNOTS = {len(sf.KNOT_THETA)};",
           table("MHSL_KNOT_THETA", sf.KNOT_THETA, "Munsell hue knots: OKLab hue angle, unwrapped, with one extra at each end.", 10),
           table("MHSL_KNOT_H", sf.KNOT_H, "Munsell hue knots: H (0–1), unwrapped like the angles.", 10),
           f"const int MHSL_GLOBAL_L = {GLOBAL_L};",
           table("MHSL_GLOBAL", glob, f"Envelope at hue strength 1: colourfulness at lightness 0, {100 / (GLOBAL_L - 1):g}, …, 100.", 7),
           table("MHSL_GAMUT_MAX", gmax, "Gamut edge of the most colourful hue, at the same lightnesses.", 7),
           f"const int MHSL_HUE_T = {HUE_T};",
           f"const int MHSL_HUE_L = {HUE_L};",
           half_table("MHSL_HUE", hue, f"Envelope at hue strength ½, as log colourfulness above the global envelope, at OKLab hues "
                      f"0, {360 / HUE_T:g}, …\n// and lightness 0, {100 / (HUE_L - 1):g}, …, 100; a run of {HUE_L} per hue."),
           f"const int MHSL_BAND0_T = {n};",
           f"const int MHSL_BAND_T = {BAND_T};",
           f"const float MHSL_BAND_OFFSET = {f(band_offset)};",
           half_table("MHSL_BAND", band - band_offset, f"Lightness band 25–75 at hue strength 0, ½, then 1: log colourfulness of its least, then most\n"
                      f"// colourful point, minus MHSL_BAND_OFFSET; at strength 0 at OKLab hues 0, {sf.DTH:g}, … (every hue of the\n"
                      f"// libraries' gamut table, since it follows the gamut's sharp peaks), at ½ and 1 at hues 0, {360 / BAND_T:g}, …"),
           "",
           "// Where rays of constant hue and lightness leave sRGB and come back in (OKLab hue from, to, and",
           "// lightness up to), found in the gamut table. There the shader finds the edge by bisection, as the table",
           "// was made, since bisection can land on the far stretch.",
           f"const vec3 MHSL_SPLIT = {vec3(split)};",
           END]
    return "\n".join(out)


def main():
    text = SHADER.read_text()
    a, b = text.index(BEGIN), text.index(END) + len(END)
    new = text[:a] + generate() + text[b:]
    if "--check" in sys.argv:
        if new != text:
            print("glsl/mhsl.glsl is out of date: run glsl/tools/build-tables.py", file=sys.stderr)
            sys.exit(1)
        print("glsl/mhsl.glsl is up to date")
        return
    SHADER.write_text(new)
    print(f"wrote the tables of {SHADER.relative_to(ROOT)} ({len(new) / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
