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

## Decision needed

Brief v2 promises full sRGB reach at the lightness corner, and the M4-2 decision takes hue from OKLab. The two conflict on the cube's edges. Options:

1. **OKLab hue, accept the shortfall.** The edges are reachable only to about 88–92 % of their colourfulness. Pure blue and its ramp are slightly less saturated than sRGB allows.
2. **CAM16 hue.** Full reach, but the hue drift of M4-2: median 4.2–5.7° against OKLab's 2.9–3.8°, worst in the blues.
3. **OKLab hue with the outer boundary.** S = 1 reaches the edge colours. The thin wedges between first exit and edge are outside sRGB and are mapped back by gamut mapping (M6). Full reach and OKLab hue, but the picker box is no longer entirely inside sRGB.
