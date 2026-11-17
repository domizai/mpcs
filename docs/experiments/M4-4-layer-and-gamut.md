# M4-4: the perceptual layer, its inverse, and the sRGB gamut table

17 November 2026. Code: `research/src/mpcs_research/perceptual.py` (tests in `research/tests/test_perceptual.py`). Scripts: `research/experiments/m4/gamut_table.py`, `reach_check.py`. Output in `research/results/m4/`.

## The layer

| Correlate | Definition |
|---|---|
| Lightness ℓ | CAM16 J + f(h) · C^0.587 (Helmholtz–Kohlrausch, M4-3) |
| Colourfulness c | CAM16 M |
| Hue θ | OKLab hue angle (M4-2 decision) |

**Viewing:** reference condition: D65, white 100 cd/m², L_A = 20 cd/m², Y_b = 20, average surround. CAM16 is used with **full adaptation to the white** (D = 1, "discount illuminant"). This is new in M4-4, and the reasons are:
- With CAM16's default partial adaptation, sRGB greys have colourfulness 1–2. The picker's grey axis (c = 0) would then not be sRGB's greys.
- With partial adaptation, OKLab hue runs backwards in places near the grey axis (M < 4). With full adaptation, it is monotone in CAM16 hue at every fixed lightness and colourfulness: smallest slope 0.81, down to M = 0.5. No blending near grey is needed, which supersedes the blend planned in M4-2.
- Full adaptation to the display white is the natural assumption for a display picker.
- The H–K result of M4-3 is unchanged by it (RMS 4.14, 1.54, 2.18 against 4.17, 1.58, 2.28).

With D = 1, white has C = 0, so ℓ(white) = 100 exactly.

**Inverse:** from (ℓ, c, θ), CAM16 hue h is found with θ(h) = θ by Newton's method; then J = ℓ − f(h) · (c / F_L^0.25)^0.587, and XYZ comes from CAM16's inverse.

**Tests** (4, all pass):
- greys have c = 0 and white has ℓ = 100
- round trips sRGB → correlates → sRGB, and correlates → XYZ → correlates, are exact to 10⁻⁶
- pure blue is lighter than its CAM16 J by more than 10

## The sRGB gamut table

c_max(θ, ℓ): the largest colourfulness at hue θ and lightness ℓ, along the ray from the grey axis, before the colour leaves sRGB.
- **Grid:** θ in 1° steps; ℓ in steps of 1 up to 90, then 0.1 up to 100. Light cyans and yellows keep high colourfulness almost up to white, so the gamut ends in a sharp tip there.
- **Values:** at ℓ = 40 the weakest hue reaches 36 % of the strongest; at ℓ = 90, 14 %. The largest c_max is 93.7.
- **Figure:** `research/results/m4/figures/m4_gamut_srgb.png`.

## A finding: OKLab hue costs reach on the cube's edges

Along a ray of constant OKLab hue and lightness, the sRGB gamut is not always star-shaped. At colours on the edges of the RGB cube (one channel free, the others at 0 or 1: the pure primaries and secondaries and their ramps), the ray can leave the gamut and touch it again only in a thin sliver at the edge colour itself.

For example, at the hue and lightness of pure blue sRGB (0, 0, 1):
- the ray is inside sRGB up to c = 63.9
- then outside
- then inside again only between 71.09 and 71.14, where pure blue sits (c = 71.15)

**Cause:** the OKLab hue. With CAM16's own hue, the same ray leaves the gamut exactly at pure blue, with or without the H–K lightness.

**How much is missed,** exactly, for 20,000 sRGB colours (2,000 on the cube's edges). The boundary is found by bisection at each colour's own θ and ℓ, with no grid:

| Hue | Missed, interior | Missed, edges | Colourfulness short of the colour |
|---|---|---|---|
| OKLab | 0.02 % | 19 % | median 8 %, max 12.5 % |
| CAM16 | 0.00 % | 8.5 % | median 0.4 %, max 1.6 % (numerical) |

So with OKLab hue, even at full reach (lightness corner) the purest colours along the cube's edges are reachable only up to about 88–92 % of their colourfulness. Pure blue gets 89 %. Interior colours are unaffected.

**A smaller effect:** a few very dark rays (ℓ 1–3, c < 6) re-enter the gamut, with either hue source. Negligible.

## Decision: OKLab hue with the outer boundary (17 November 2026)

**The user chose option 3:** OKLab hue, with S = 1 reaching the edge colours, and the output clipped to sRGB.

**First attempt, discarded.** Taking the largest colourfulness of any sRGB colour in each cell and its neighbours raised 82 % of the cells, by up to 29. That put 42 % of the box near full saturation outside sRGB. It is not used.

**What the gap actually is.** On the rays where the first exit falls short of an edge colour, the colours in between lie outside sRGB by at most 0.0007 in one linear RGB channel. Clipping changes them by at most ΔE′ 0.08 in CAM16-UCS, where a just-noticeable difference is about 2.

| Edge colour | Its c | First exit |
|---|---|---|
| pure blue | 71.2 | 64.0 |
| dark blue (0, 0, 0.4) | 40.2 | 36.5 |
| yellow | 61.9 | 54.1 |
| red, green, magenta, cyan | | at the colour itself |

So the ray of constant OKLab hue grazes the cube's surface near its edges; no colour is really missing.

**Construction:**
- The gamut table counts a colour as inside sRGB if every linear channel is ≥ −0.001 × its brightest channel and ≤ 1.001 (`in_srgb` in `perceptual.py`).
- The tolerance is relative, because an absolute one admitted far too much near black: c_max rose to 105 there.
- The grid is refined to steps of 0.1 below ℓ = 10 and above ℓ = 90.
- The picker's output is clipped to sRGB.

**Results** (`reach_check.txt`, `clip_check.txt`):
- **Reach:** all 19,890 sampled sRGB colours with ℓ ≤ 100 are reachable, including the 2,000 on the cube's edges, so pure blue is reachable. Only the 0.01 % of sRGB lighter than white (near-white cyans) lies outside the box.
- **Out of gamut at full reach** (200,000 random points of the box, S uniform):

  | Lightness | Share outside sRGB | Change from clipping, ΔE′ (99th percentile / max) |
  |---|---|---|
  | 0–5 | 1.0 % | 5.0 / 9.5 |
  | 5–20 | 0.3 % | 6.3 / 9.9 |
  | 20–90 | 0.2 % | 0.16 / 0.27 |
  | 90–100 | 0.9 % | 0.06 / 0.06 |

  Also, 142 points (0.07 %) near black have no real colour (J < 0), from interpolation overshoot. Near black, 23 of 398 sampled rays re-enter the gamut beyond c_max.

**Reading:**
- From ℓ = 20 upward, the construction works as intended: everything reachable, and clipping invisible.
- **Open, for M5:** below ℓ = 20, the gamut is too irregular for the table to capture fully. A small share of the box is clipped visibly, and a few points have no colour. The S = 1 surface in M5 must handle the dark range conservatively, for example by taking the smallest of the neighbouring cells instead of interpolating. That costs a little reach near black. This concerns mainly the lightness corner, since every other weight setting lowers and smooths the surface anyway.
