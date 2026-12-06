"""Write reference-values.md: reference values of aLCh26 and mHSL from the Python package (py/), the reference
implementation, for checking other implementations against.

Every output is computed from its input as printed, so each row can be reproduced exactly. h and l of mHSL don't
depend on the weights, so they are printed once, and s once per weight setting. The inputs of mHSL to sRGB avoid
lightness next to black and white: next to white, implementations stop the search for the hue at different points
and differ by up to 2 × 10⁻⁴ in sRGB.

Usage (from the repository root):
    uv run --project py python py/tools/make-reference-values.py          # rewrite the file
    uv run --project py python py/tools/make-reference-values.py --check  # exit 1 if it is out of date
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

import mhsl
from mhsl import _surface as sf
from mhsl import alch26, gamuts
from mhsl import array as mx

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "reference-values.md"

# The default first, then the other named settings, then one in between.
WEIGHTS = [(0, 1, 0), (1, 0, 0), (0, 0, 1), (1, 1, 0), (1, 0, 1), (0, 1, 1), (1, 1, 1), (0.3, 0.5, 0.2)]

# sRGB colours, 8-bit: the six corners, black, white, a grey, and colours around the hue circle, dark to light.
# #1b3981 lies where rays of constant hue leave sRGB and come back in (OKLab hue 263.5–264.5°, lightness up to 31),
# as does the blue corner.
COLOURS = [
    ("ff0000", "red corner"), ("ffff00", "yellow corner"), ("00ff00", "green corner"),
    ("00ffff", "cyan corner"), ("0000ff", "blue corner"), ("ff00ff", "magenta corner"),
    ("000000", "black"), ("ffffff", "white"), ("808080", "grey"),
    ("8b2f1e", "dark red"), ("d6a57e", "light orange"), ("5a7440", "green"), ("9eb8aa", "light sea green"),
    ("2e6b73", "teal"), ("1b3981", "dark blue, next to the blue primary"), ("c6a3cd", "light violet"),
]

# mHSL coordinates (h in degrees, s, l from 0 to 100), the same for every weight setting. (257, 1, 30) lies where rays
# leave sRGB and come back in.
HSL = [(30, 1, 60), (140, 1, 80), (200, 1, 50), (257, 1, 30), (320, 0.5, 50), (90, 0.5, 30)]

# aLCh26 coordinates (ℓ, c, θ): real colours inside sRGB, and a grey.
ALCH = [(50, 30, 30), (70, 20, 140), (20, 40, 264), (85, 10, 90), (40, 50, 330), (60, 0, 0)]

D65 = (0.95047, 1.0, 1.08883)


def num(x: float) -> str:
    s = f"{x:.6f}"
    return "0.000000" if s == "-0.000000" else s


def weights_label(w) -> str:
    return "(" + ", ".join(f"{x:g}" for x in w) + ")"


def anchor(w) -> str:
    """GitHub's link to the heading 'Weights (…)'."""
    return "weights-" + "-".join(f"{x:g}".replace(".", "") for x in w)


def table(head: list[str], rows: list[list[str]], right: int = 1) -> list[str]:
    out = ["| " + " | ".join(head) + " |", "|" + "|".join("---" if i < right else "---:" for i in range(len(head))) + "|"]
    out += ["| " + " | ".join(r) + " |" for r in rows]
    return out


def render() -> str:
    M = np.asarray(gamuts.srgb.rgb_to_xyz, float)
    rgb8 = np.array([[int(h[i:i + 2], 16) for i in (0, 2, 4)] for h, _ in COLOURS])
    srgb = rgb8 / 255
    xyz = np.round(mx.decode(srgb) @ M.T, 6)                  # printed to six decimals, and used as printed

    # the reverse coordinates next to the blue primary really lie there
    h, s, l = HSL[3]
    theta, ell = sf.theta_of_H(h / 360), sf.ell_of_L(l / 100)
    assert 263.5 <= theta <= 264.5 and ell <= 31, (theta, ell)

    L = [f"# Reference values of aLCh26 and mHSL",
         "",
         f"Values to check an implementation of [aLCh26 and mHSL](colour-space.md) against, for version {mhsl.__version__} "
         "of the definition. They come from the Python package in [py/](py/README.md), the reference implementation, "
         "and are written by [make-reference-values.py](py/tools/make-reference-values.py).",
         "",
         "- All values are rounded to six decimals. Each output is computed from its input as printed.",
         "- XYZ is relative to the white, with Y = 1 for white (D65). sRGB is gamma-encoded, from 0 to 1, unless it is "
         "given as hex or 8-bit values (0–255). Its matrix to XYZ is the one of IEC 61966-2-1 (0.4124, 0.3576, 0.1805, …).",
         "- mHSL coordinates are as in the libraries: h in degrees, s from 0 to 1 and l from 0 to 100. colour-space.md "
         "writes them as H, S and L from 0 to 1.",
         "- Weights are (hue, chroma, lightness). (0, 1, 0) is the default. The weights change only s: h and l are the "
         "same at every setting.",
         "",
         "- [aLCh26: XYZ to aLCh26](#alch26-xyz-to-alch26)",
         "- [aLCh26: aLCh26 to XYZ](#alch26-alch26-to-xyz)",
         "- [mHSL: sRGB to h and l](#mhsl-srgb-to-h-and-l)",
         "- [mHSL: sRGB to s](#mhsl-srgb-to-s)",
         "- [mHSL: mHSL to sRGB](#mhsl-mhsl-to-srgb)",
         ""]

    # --- aLCh26 forward
    rows_x = np.vstack([xyz, D65])
    ell, c, th = alch26.from_xyz(rows_x)
    names = [f"`#{h}`, {n}" for h, n in COLOURS] + ["the D65 white"]
    rows = []
    for i, n in enumerate(names):
        rows.append([n, *map(num, rows_x[i]), num(ell[i]), num(c[i]), num(th[i]) if c[i] > 1e-9 else "—"])
    L += ["## aLCh26: XYZ to aLCh26",
          "",
          "The XYZ of the sRGB colours in the mHSL tables below, and in the last row the D65 white. θ is the OKLab hue "
          "angle in degrees, "
          "undefined (—) where c is 0. sRGB's white and grey, with the rounded matrix of IEC 61966-2-1, lie slightly off "
          "D65, so they have a small colourfulness and a hue.",
          "",
          *table(["Colour", "X", "Y", "Z", "ℓ", "c", "θ"], rows),
          ""]

    # --- aLCh26 inverse
    a = np.array(ALCH, float)
    back = alch26.to_xyz(a[:, 0], a[:, 1], a[:, 2])
    rows = [[num(r[0]), num(r[1]), num(r[2]), *map(num, x)] for r, x in zip(a, back)]
    L += ["## aLCh26: aLCh26 to XYZ",
          "",
          "CAM16's own hue is solved for so that the colour has OKLab hue θ (see [the inverse](colour-space.md#the-inverse)), "
          "here to 10⁻¹⁰°. All six are real colours inside sRGB. The last is a grey, whose θ doesn't matter.",
          "",
          *table(["ℓ", "c", "θ", "X", "Y", "Z"], rows, right=0),
          ""]

    # --- mHSL forward: h and l once, s per weight setting
    out = {w: mx.from_srgb(srgb, w, clamp=False) for w in WEIGHTS}
    H0, _, L0 = out[WEIGHTS[0]]
    grey = np.array([all(out[w][1][i] == 0 for w in WEIGHTS) for i in range(len(COLOURS))])
    rows = [[f"`#{h}`", *map(str, rgb8[i]), "—" if grey[i] else num(H0[i]), num(L0[i])] for i, (h, _) in enumerate(COLOURS)]
    L += ["## mHSL: sRGB to h and l",
          "",
          "The same at every weight setting. A grey has no hue (—). The libraries return h = 0 for it.",
          "",
          *table(["Colour", "R", "G", "B", "h", "l"], rows),
          ""]
    rows = [[f"`#{h}`"] + [num(out[w][1][i]) for w in WEIGHTS] for i, (h, _) in enumerate(COLOURS)]
    L += ["## mHSL: sRGB to s",
          "",
          "s per weight setting, unclamped. Above 1, the colour lies beyond what the weights reach (see "
          "[Reach](colour-space.md#reach)). The conversions clamp s to 1 by default. At (0, 1, 0), s = 1 is the edge of "
          "sRGB, so its six corners have s = 1 exactly.",
          "",
          *table(["Colour"] + [weights_label(w) for w in WEIGHTS], rows),
          ""]

    # --- mHSL inverse, per weight setting
    hsl = np.array(HSL, float)
    L += ["## mHSL: mHSL to sRGB",
          "",
          "The same coordinates at every weight setting, gamma-encoded sRGB from 0 to 1, and as hex. s = 1 lies on the "
          "S = 1 surface of each setting. (257, 1, 30) lies where rays of constant hue leave sRGB and come back in. None "
          "lies next to black or white: next to white, implementations differ by up to 2 × 10⁻⁴, since no colour that weak "
          "has exactly the hue asked for and each stops looking for it somewhere else.",
          ""]
    for w in WEIGHTS:
        rgb = mx.to_srgb(hsl[:, 0], hsl[:, 1], hsl[:, 2], w)
        rows = [[f"{r[0]:g}", f"{r[1]:g}", f"{r[2]:g}", *map(num, x),
                 "`#" + "".join(f"{int(round(v * 255)):02x}" for v in x) + "`"] for r, x in zip(hsl, rgb)]
        L += [f"### Weights {weights_label(w)}",
              "",
              *table(["h", "s", "l", "R", "G", "B", "Hex"], rows, right=0),
              ""]
    return "\n".join(L).rstrip() + "\n"


def main() -> None:
    text = render()
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_text() != text:
            print("reference-values.md is out of date: run py/tools/make-reference-values.py", file=sys.stderr)
            sys.exit(1)
        print("reference-values.md is up to date")
        return
    OUT.write_text(text)
    print(f"wrote {OUT.name}: {len(text.splitlines())} lines")


if __name__ == "__main__":
    main()
