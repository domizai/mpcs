# M5-4: evaluating the MPCS prototype

Protocol, draft for review, 17 November 2026. Brief v2, section 7. Nothing has been run.

## What is evaluated

- **MPCS** at seven weight settings: the three corners, the three edge midpoints and the centre of the triangle. These are the settings the brief names.
- **Comparisons:** HSL, HSLuv, Okhsl and HCT.
  - All at "full saturation means the gamut edge" (HCT: chroma relative to the maximum at that hue and tone).
  - HSLuv, Okhsl and HCT come from ColorAide (MIT licence), which would be added as a research dependency; HSL from Python's standard library.

All spaces are mapped onto the same box (H, S, L in [0, 1]) and sampled on the same grid:
- H: 360 steps
- S: 0.05–1 in steps of 0.05
- L: 0.05–0.95 in steps of 0.05

## Measures

### A. Slider purity and evenness, in the perceptual correlates

Measured in MPCS's correlates: lightness ℓ with Helmholtz–Kohlrausch, colourfulness c, OKLab hue θ.

**Caveat:** MPCS is built on these correlates, so on the purity terms it is pure by construction. These numbers show what each space trades, not an independent test. The independent tests are in B.

| Slider | Should change only | Measured |
|---|---|---|
| H, at fixed S and L | hue | change in ℓ and in c around the circle (range); unevenness of hue steps (coefficient of variation of the step size in CAM16-UCS) |
| S, at fixed H and L | colourfulness | hue drift along S (degrees); change in ℓ along S |
| L, at fixed H and S | lightness | hue drift along L; unevenness of lightness steps (CV) |
| S across the box | the same S = the same colourfulness | ratio smallest/largest c at S = 1 around the circle (per L), and across L in [0.25, 0.75] (per H) |

### B. Against human data not used to build MPCS

- **Constant hue:** drift of each space's H within the constant-hue families of Hung & Berns, Ebner & Fairchild and Xiao (median RMS, degrees, as in M4-2).
  - MPCS's hue is OKLab's, as is Okhsl's, so both have a home advantage on Hung & Berns and Ebner & Fairchild.
  - Only Xiao is independent for every space.
- **Helmholtz–Kohlrausch:** for the lightness-match sets of M4-3 (Fairchild & Pirrotta, Wyszecki 1967, Sanders & Wyszecki), the difference in each space's L between a chromatic sample and its matching grey (0 = equal L for equal perceived lightness).
  - MPCS uses the published H–K model without refitting, but the model's authors may have used some of these sets, so this is not fully independent.
- **Equal steps:** for Munsell value and chroma steps and OSA-UCS neighbours, the coefficient of variation of the step in each space's own L (value steps) and S (chroma steps).
  - S is relative to the gamut in the comparison spaces, and in MPCS depends on the weights. So the chroma-step measure says how well S works as a scale of colourfulness.
  - CIELAB-derived spaces (HSLuv) have a home advantage on Munsell.

### C. Reach

- **Reachable share:** the share of sRGB colours reachable with S ≤ 1, from 20,000 random colours plus 2,000 on the cube's edges. It is 100 % for the comparison spaces by construction.
- **Mean colourfulness at S = 1 over the box,** relative to the gamut's: what each setting gives up.

### D. Mathematical quality

- round trip box → sRGB → box (largest error)
- continuity: the largest colour jump (ΔE′ CAM16-UCS) between neighbouring grid points, and where
- clipping: share of points clipped and the largest change (ΔE′)
- grey axis: S = 0 gives greys (largest colourfulness)
- black and white: L = 0 and L = 1 give black and white

## Output and reading

- **Output:** one table per measure, plus a short summary with the trade-offs per weight setting, and figures of the hue strips for all spaces.
- **No pass/fail criteria.** The question is whether the weights produce meaningful, distinct trade-offs (brief v1, section 14.11) and how MPCS compares with existing pickers.
- **Claims of perceptual superiority** will only be made where section B supports them.
