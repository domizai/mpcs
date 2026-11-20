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

## Results (17 November 2026)

Protocol approved and ColorAide 8.16 added as a research dependency. Code: `research/src/mpcs_research/picker_spaces.py` (adapters), `research/experiments/m5/evaluate.py`. Output in `research/results/m5/evaluation.txt` and `.json`, figure `figures/m5_eval_strips.png`.

**Two corrections while running:**
- **OSA-UCS:** its lattice has no neighbour pairs that differ only in lightness. Lightness steps are therefore taken between samples with the same j and g at consecutive lightness levels.
- **Reach:** colours exactly on the gamut boundary come out at S slightly above 1 (rounding between colour libraries, interpolation of tables). Reach is therefore reported at S ≤ 1.001 and at S ≤ 1.02.

### A. Slider purity and evenness (in MPCS's correlates)

| | HSL | HSLuv | Okhsl | HCT | MPCS L (0,0,1) | MPCS H (1,0,0) | MPCS C (0,1,0) | MPCS (1,1,1) |
|---|---|---|---|---|---|---|---|---|
| H slider: lightness range around the circle | 31.4 | 10.2 | 8.6 | 9.8 | 0.0 | 0.0 | 0.0 | 0.0 |
| H slider: colourfulness ratio min/max | 0.49 | 0.35 | 0.50 | 0.35 | 0.37 | 1.00 | 1.00 | 0.76 |
| H slider: CV of step size | 0.36 | 0.49 | 0.17 | 0.31 | 0.34 | 0.06 | 0.06 | 0.08 |
| S slider: hue drift (°) | 4.5 | 2.4 | 0.06 | 5.8 | 0.04 | 0.01 | 0.01 | 0.01 |
| S slider: lightness range | 11.3 | 4.7 | 4.5 | 5.4 | 0.0 | 0.0 | 0.0 | 0.0 |
| L slider: hue drift (°) | 5.5 | 0.5 | 0.02 | 1.4 | 0.00 | 0.00 | 0.00 | 0.00 |
| L slider: CV of step size | 0.28 | 0.04 | 0.05 | 0.04 | 0.17 | 0.14 | 0.18 | 0.15 |
| S = 1: c ratio across L 0.25–0.75 | 0.64 | 0.51 | 0.51 | 0.51 | 0.53 | 0.53 | 0.99 | 0.64 |

All seven settings are in `evaluation.txt`.
- **By construction, MPCS keeps perceived lightness constant along H and S, and hue constant along S and L.** This is the caveat stated in the protocol, not an independent result.
- **The weights do what they are meant to:** the hue and chroma weights even the circle; the chroma weight evens S across lightness.
- **Unexpected: the L slider's steps are less even in MPCS** (CV 0.14–0.18) than in HSLuv, HCT and Okhsl (0.04–0.05). See B3.

### B. Human data not used to build MPCS

**B1. Constant hue** (median RMS drift of each space's hue within a family, degrees):

| | HSL | HSLuv | Okhsl | HCT | MPCS (all weights) |
|---|---|---|---|---|---|
| Hung & Berns | 8.1 | 6.1 | 3.8 | 5.9 | 3.8 |
| Ebner & Fairchild | 3.7 | 3.6 | 2.9 | 4.3 | 2.9 |
| Xiao (independent for all) | **2.8** | **2.9** | 3.5 | 3.5 | 3.6 |

MPCS and Okhsl share OKLab's hue. They are best on the two sets OKLab's hue was derived from, and worse than HSL and HSLuv on the one independent set. **No advantage in hue constancy can be claimed.**

**B2. Helmholtz–Kohlrausch** (L of a chromatic sample minus L of its matching grey, ×100; bias / RMS):

| | HSL | HSLuv | Okhsl | HCT | MPCS |
|---|---|---|---|---|---|
| Fairchild & Pirrotta | −8.2 / 11.7 | −4.8 / 7.2 | −4.7 / 7.1 | −4.8 / 7.2 | **+1.1 / 4.2** |
| Wyszecki 1967 | −9.3 / 13.0 | −5.2 / 5.5 | −5.2 / 5.6 | −5.2 / 5.5 | **−0.8 / 1.6** |
| Sanders & Wyszecki | −9.5 / 12.7 | −4.9 / 6.0 | −4.5 / 5.2 | −4.9 / 6.0 | **+1.5 / 2.2** |

**MPCS is the only space in which colours that look equally light get about the same L.** All the others make saturated colours too dark by about 5 units of L (HSL by 9). Caveat: the published H–K model may have been developed using some of these sets.

**B3. Equal steps** (coefficient of variation):

| | HSL | HSLuv | Okhsl | HCT | MPCS |
|---|---|---|---|---|---|
| Munsell value, steps in L | 0.31 | **0.03** | 0.04 | **0.03** | 0.20 |
| OSA-UCS lightness, steps in L | 0.16 | 0.14 | 0.14 | 0.14 | 0.16 |

- **MPCS's L is spaced like CAM16 lightness, which compresses the dark end relative to Munsell value.** A grey at L* 10 has J 8.4; at L* 50, J 39.6.
- HSLuv and HCT use L*, which descends from Munsell (home advantage), and Okhsl uses a lightness toe designed to approximate L*.
- **A remap fixes most of it.** If L is the L* of the grey with the same lightness ℓ, the Munsell value CV falls from 0.20 to 0.07 (checked, not yet adopted). The H–K correction is unaffected, because only the spacing of the slider changes.
- Munsell chroma steps in S are not comparable between spaces whose S is relative to the gamut: Okhsl's CV is 6.4, through values far beyond S = 1. They are not used for conclusions.

### C. Reach

| | HSL | HSLuv | Okhsl | HCT | (0,0,1) | (1,0,1) | (0,1,1) | (1,1,1) | (1,0,0) | (1,1,0) | (0,1,0) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| sRGB reachable (S ≤ 1.02) | 0.97* | 1.00 | 1.00 | 0.99 | 0.98 | 0.35 | 0.25 | 0.24 | 0.18 | 0.13 | 0.08 |
| mean c at S = 1 / gamut | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 0.81 | 0.74 | 0.71 | 0.63 | 0.58 | 0.48 |

\* HSL's 0.97 is an artefact of small differences between colour libraries.

- **Reach falls steeply away from the lightness corner.** At the centre (1, 1, 1), 24 % of sRGB is reachable, but the mean colourfulness at S = 1 is still 71 % of the gamut's. What is lost is mostly the most colourful part of the strongest hues, as intended.
- **The lightness corner misses part of the purest dark colours.** 22 % of the colours on the cube's edges need S above 1.02 (median 1.08, up to 1.28), mostly dark ones (median L 0.31). Two causes:
  - the conservative handling below ℓ = 20 (M4-4)
  - interpolation of the 1° table, which flattens the narrow peaks at the primaries

  M4-4's check found them reachable because it computed the boundary exactly at each colour.

### D. Mathematical quality

- **Round trips:** MPCS is the most exact of all spaces, with hue error ≤ 0.004 as a colour difference and L ≤ 3 · 10⁻⁵.
- **Continuity:** the largest steps between grid neighbours are smaller in MPCS than in the comparison spaces, except at the lightness corner (17.8 against about 20 along L).
- **Grey axis:** exact in MPCS (c = 0). HCT's greys have colourfulness 1.0 in MPCS's correlates (partial adaptation in HCT).
- **White: L = 1 is not white in MPCS.** At the lightness corner, S = 1 at L = 1 gives (0.94, 1.0, 0.92). Near-white tints keep some colourfulness up to ℓ = 100 (the H–K tip of M4-4). At the other settings it is (0.996, 0.998, 0.995), close but not exact.

## Reading

1. **The weights produce meaningful, distinct trade-offs.** Hue and chroma weight buy evenness with reach, as designed, and the edges of the triangle lie between their corners.
2. **Where MPCS is clearly better, supported by human data:** colours that look equally light get the same L (Helmholtz–Kohlrausch). No other picker space does this.
3. **Where it isn't:**
   - Hue constancy is OKLab's, so no better than Okhsl, and worse than HSL and HSLuv on the only independent set.
   - The L slider is spaced less evenly than in L*-based spaces.
4. **Three fixes are proposed** (not adopted):
   - **(a) L spacing:** L = the L* of the grey with the same lightness ℓ. The Munsell value CV falls from 0.20 to 0.07.
   - **(b) White at L = 1:** colourfulness at S = 1 goes to 0 at ℓ = 100. Near-white tints with ℓ ≥ 99.5 become reachable only slightly below L = 1.
   - **(c) Full reach at the primaries:** a finer table near the narrow peaks, or an interpolation that keeps them, and a less conservative dark range. Otherwise the purest dark colours stay up to 28 % short at the lightness corner.

## M5-5: the three fixes (17 November 2026)

Adopted at the user's request, all as defaults of `Picker`. Scripts: `research/experiments/m5/gamut_fine.py` (finer table), `fix_check.py` (checks before and after). The evaluation was rerun; the earlier results are kept as `evaluation_before_fixes.txt` and `.json`. 143 tests pass.

**(a) L spacing.** L is the CIELAB L* of the grey that has the same lightness ℓ: ℓ = f_L(L), with f_L the lightness of a grey at L* = 100 L. Brief v2 had planned such a monotone f_L; until now it was the identity. The Helmholtz–Kohlrausch correction is unaffected, because only the slider's spacing changes.

**(b) White at L = 1.** The colourfulness at S = 1 goes to zero over the last 0.5 units of ℓ below white (smoothstep). Near-white tints with ℓ ≥ 99.5 then lie slightly below L = 1; colours lighter than white were already outside the box.

**(c) Full reach at the primaries:**
- A finer gamut table: θ in 0.25° steps; ℓ in steps of 0.1 below 20, 0.5 up to 90, 0.05 above. That is 1,440 × 541 cells, built in 40 s.
- **Peak-keeping interpolation:** each hue cell takes the larger of itself and its neighbour before linear interpolation. sRGB's narrow peaks at its primaries are no longer flattened, and c₁ stays continuous. A first version, taking the maximum during interpolation, made c₁ jump at cell boundaries and was discarded.
- **No conservative dark range any more.** For the rare points near black with no real colour, the picker halves the colourfulness until there is one, instead of showing black.

**Checks** (lightness corner (0, 0, 1); `fix_check.txt`):

| | before | after |
|---|---|---|
| sRGB reachable (S ≤ 1.02) | 97.6 % | 99.3 % |
| cube-edge colours reachable, below L = 0.99 | 78.9 % | 100.0 % |
| largest change from clipping, ℓ ≥ 20 | ΔE′ 0.16 | 0.21 |
| visible clipping (ΔE′ > 2) | – | 0.03 % of the box, all at L < 0.11 |
| L = 1 with S = 1 | (0.94, 1.0, 0.92) | white |

**Evaluation after the fixes** (MPCS columns; comparison spaces unchanged):

| Measure | before | after | HSLuv / HCT |
|---|---|---|---|
| Munsell value: CV of L step | 0.20 | **0.067** | 0.026 |
| OSA-UCS lightness: CV of L step | 0.16 | **0.142** | 0.143 |
| L slider: CV of step size | 0.14–0.18 | 0.045–0.13 | 0.04 |
| H–K, Fairchild & Pirrotta (bias / RMS) | +1.1 / 4.2 | +0.7 / 3.8 | −4.8 / 7.2 |
| Reach, lightness corner (S ≤ 1.02) | 0.98 | 0.998 | 1.00 |
| Mean c at S = 1 relative to the gamut, centre (1, 1, 1) | 0.71 | 0.71 | 1.00 |
| Largest step between hue neighbours, lightness corner | 5.2 | **10.8** | 4.9 (HSLuv) |

The reach measure itself was corrected along the way: "mean c at S = 1 relative to the gamut" now divides by the raw gamut table, not by a picker's S = 1 surface. The latter goes to zero at white and gave HSL a meaningless value.

**Reading:**
- **(a) brings MPCS's lightness slider close to the L*-based spaces:** level on OSA-UCS, and 0.067 against 0.026 on Munsell value, where L* has a home advantage. The H–K advantage stays.
- **(b) and (c) work as intended:** white at the top, full reach of sRGB at the lightness corner except near-white tints, and clipping invisible above ℓ = 20.
- **A cost of (c):** at the lightness corner, the hue strip follows sRGB's narrow peaks at the primaries. The largest change between neighbouring hues (1° apart) doubles to ΔE′ 10.8, a sharp step at the primaries. Any weight on hue or chroma smooths it away.

## Rerun (20 November 2026)

Same script and protocol (`evaluate.py`; outputs `evaluation.txt`, `evaluation.json`). The previous results are superseded. Since 17 November the following changed:
- Munsell hue spacing (M5-6)
- HCT's chroma limit interpolated bilinearly (adapter fix)
- out-of-gamut colours reduced in colourfulness at constant hue and lightness instead of clipped per channel
- the H–K correction faded below J₀ = 30 and scaled by 0.87 (M5-7)

Section A measures every space in MPCS's own correlates. The changed lightness ℓ therefore also moves the other spaces' numbers in A.

**Changes, with their cause** (MPCS lightness corner unless stated; causes checked by switching the fade and the strength separately, `L` measures only):

| Measure | before | now | Cause |
|---|---|---|---|
| H–K, RMS: Fairchild & Pirrotta / Wyszecki 1967 / Sanders & Wyszecki | 3.8 / 1.4 / 2.1 | 4.2 / 1.7 / 1.4 | strength and fade (M5-7); HSLuv, Okhsl, HCT unchanged at 5.2–7.2 |
| Munsell value: CV of L step (all corners) | 0.067 | **0.120** | the fade: 0.135 with the fade alone, 0.060 with the strength alone |
| OSA-UCS lightness: CV of L step | 0.142 | 0.156 | the fade (0.159 alone) |
| L slider: CV of step size, CAM16-UCS | 0.045–0.126 | 0.084–0.157 | not attributed; the fade is the likely cause |
| Hue circle at S = 1: CV of hue step, hue and chroma corners | 0.057 | 0.40 | Munsell hue spacing (M5-6 predicted 0.39) |
| Munsell chroma: CV of S step, hue corner | 1.03 | 0.80 | not attributed |
| S = 1, colourfulness ratio across L 0.25–0.75, chroma corner | 0.79 | 0.86 | not attributed |
| Reach, mean c at S = 1 relative to the gamut, balanced | 0.71 | 0.74 | weaker H–K correction |
| Reach, cube edges, HCT | 0.85 | 0.78 | HCT adapter fix |
| Round trip, max \|ΔS\| where c > 5 | 0.0003 | 0.027 | 4 of 85'000 grid points, all at the blue primary (θ 264°, S = 0.9), where the peak-keeping hue interpolation sets S = 1 slightly beyond sRGB |
| Largest step between hue neighbours, hue corner | 0.5 | 1.2 | Munsell hue spacing (kinks at its knots) |

**Munsell value steps by value** (mean L step between adjacent values at fixed hue and chroma):

| Steps | 1→2 | 2→3 | 3→4 | 4→5 | 5→9 |
|---|---|---|---|---|---|
| published H–K | 0.078 | 0.089 | 0.092 | 0.094 | 0.094–0.095 |
| now | 0.120 | 0.124 | 0.106 | 0.095 | 0.094–0.096 |

**Munsell value CV by J₀** (strength 0.87): 0.060 with no fade, 0.054 at J₀ 10, 0.071 at 15, 0.106 at 21, 0.120 at 30.

**Reading:**
- **The H–K advantage remains.** RMS 1.4–4.2 against 5.2–7.2 for HSLuv, Okhsl and HCT.
- **The fade costs evenness of the L slider for dark chromatic colours.** As the increment fades in over J 0–30, it stretches the lightness steps of chromatic chips. Below Munsell value 4 they become about 30 % larger than in the mid range. The published formula erred the other way, by up to 17 %.
- **This yardstick is biased on this question.** Munsell value of chromatic chips is defined from their luminance, so it favours by construction an H–K increment that doesn't change with lightness. It is still the only data set in the pool with dark chromatic colours.
