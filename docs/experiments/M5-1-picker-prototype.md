# M5-1: first picker prototype

17 November 2026. Code: `research/src/mpcs_research/picker.py` (tests in `research/tests/test_picker.py`, 142 tests in total pass). Script: `research/experiments/m5/hue_strips.py`; figure `research/results/m5/figures/m5_hue_strips.png`.

## The map

Brief v2, section 5, with the perceptual layer of M4.
- **Coordinates:**
  - ℓ = 100 L
  - θ = θ_red + 360 H, so H = 0 is the hue of sRGB red. Hue steps are equal OKLab angle steps for now; hue spacing is still open.
  - c = S · c₁(θ, ℓ)
- **Weights:** inputs in [0, 1], normalised plainly; all zero gives equal weights.
- **c₁, the colourfulness at S = 1,** from the gamut table:
  1. **Below ℓ = 20,** the smallest value of each cell and its neighbours (the conservative handling of the dark range required by M4-4).
  2. **Evenness across hue,** with strength s_θ = w_H + w_C: a soft lower envelope of log c_max with slope bound k_θ = K (1 − s_θ) / s_θ, K = 0.02 per degree.
  3. **Consistency across lightness,** with strength s_ℓ = w_C: a plateau P = P* · exp(K_P (1 − s_ℓ) / s_ℓ), K_P = 0.5, where P* is the smallest c_θ for ℓ in [25, 75].
- **Output** is clipped to sRGB. **Inverse:** S = c / c₁; S > 1 means the colour is not reachable with these weights.
- **K and K_P are first guesses,** to be calibrated by eye.

**Tests:**
- normalisation of the weights, and rejection of values outside [0, 1]
- c₁ ≤ c_max everywhere
- the hue corner gives an evenly colourful circle above ℓ = 20, and the lightness corner the full gamut there
- round trips (H, S, L) → sRGB → (H, S, L), measuring hue as a colour difference because hue is ill-defined near grey
- pure blue is reachable at the lightness corner (S ≤ 1.02), and far beyond S = 1 at the hue corner

## Hue strips at S = 1

| Weights | c at S = 1, L = 0.4 (ratio weakest/strongest) | L = 0.9 | Change from clipping, max ΔE′ |
|---|---|---|---|
| lightness (0, 0, 1) | 28.1–77.1 (0.36) | 11.4–82.3 (0.14) | 0.20 |
| hue + lightness (1, 0, 1) | 28.0–73.6 (0.38) | 11.4–66.2 (0.17) | 0.03 |
| balanced (1, 1, 1) | 27.9–56.0 (0.50) | 11.3–39.7 (0.29) | 0.00 |
| hue (1, 0, 0) | 27.3 (1.00) | 11.1 (1.00) | 0.00 |
| chroma (0, 1, 0) | 20.2 (1.00) | 11.1 (1.00) | 0.00 |

**Reading:**
- **The corners behave as intended.**
  - The lightness corner reaches the full gamut, like HSLuv and Okhsl in the earlier comparison.
  - The hue corner gives an evenly colourful circle at every lightness, more muted at L = 0.9, where the weakest hues limit it.
  - The chroma corner adds the plateau: at L = 0.4 its circle is less colourful (20.2 against 27.3), because the same S has to mean the same colourfulness across lightness.
- **Clipping is invisible** in every row (ΔE′ ≤ 0.2).
- **The calibration is too weak in the middle of the triangle.**
  - With K = 0.02 per degree, the hue + lightness setting (s_θ = 0.5) barely differs from the lightness corner: ratios 0.38 against 0.36.
  - The balanced setting evens the circle only partly: 0.50 and 0.29.
  - The gamut's own variation across hue is about 0.005–0.02 per degree, so a bound of K = 0.02 is rarely active at s_θ = 0.5. K has to be smaller for intermediate weights to matter.
- **Thin peaks at the primaries are visible at full reach.** sRGB's reach in colourfulness peaks narrowly at the hues of its primaries, for example red at L = 0.4: c 77 at H = 0, 72 one degree further. At the lightness corner this shows as a thin deeper line at red, and as a sharp step at blue. HSLuv and Okhsl show the same. Any weight with s_θ > 0 smooths it.

## Next

- Calibrate K and K_P by eye, with the hue strips across a finer grid of weights.
- The formal evaluation of brief v2, section 7.

## M5-2: calibrating K (17 November 2026)

Script: `research/experiments/m5/calibrate_k.py`; output in `research/results/m5/calibrate_k.txt`.

**Target:** the evenness of the hue circle should rise smoothly with the strength s_θ = w_H + w_C, from the gamut's own unevenness at s_θ = 0 to a perfectly even circle at s_θ = 1, log-linearly:

    log r(s_θ, L) = (1 − s_θ) · log r(0, L)

where r is the ratio of the weakest to the strongest colourfulness at S = 1 around the circle. K minimises the squared error in log r over s_θ ∈ {0.25, 0.5, 0.75} and L ∈ {0.2, …, 0.9}. The scan covered 12 values of K from 0.0005 to 0.02 per degree.

| K (per degree) | RMS error in log r | mean r at s_θ = 0.25 / 0.5 / 0.75 |
|---|---|---|
| 0.002 | 0.246 | 0.49 / 0.73 / 0.90 |
| **0.004 (chosen)** | **0.126** | 0.40 / 0.59 / 0.81 |
| 0.005 | 0.143 | 0.38 / 0.54 / 0.77 |
| 0.02 (first guess) | 0.448 | 0.35 / 0.36 / 0.47 |
| target | | 0.45 / 0.58 / 0.76 |

**K = 0.004 per degree** is now the default.

| Weights | r at L = 0.4 | r at L = 0.9 |
|---|---|---|
| lightness (0, 0, 1) | 0.36 | 0.14 |
| (0.25, 0, 0.75) | 0.41 | 0.24 |
| hue + lightness (0.5, 0, 0.5) | 0.57 | 0.52 |
| (0.75, 0, 0.25) | 0.80 | 0.80 |
| hue (1, 0, 0) | 1.00 | 1.00 |
| balanced (1, 1, 1) | 0.71 | 0.71 |

- Clipping stays invisible in every row (ΔE′ ≤ 0.2).
- At s_θ = 0.25 the evenness is still a little below target (0.41 against 0.45 at L = 0.4).
- Sharp gamut features, such as the step between red and magenta, soften only gradually with rising weight.
- **K_P,** the plateau's constant for the chroma weight, is still a first guess (0.5) and is not calibrated yet.

## M5-3: calibrating the plateau of the chroma weight (17 November 2026)

Scripts: `research/experiments/m5/calibrate_kp.py`, `lightness_strips.py`; output and figure `m5_lightness_strips.png` in `research/results/m5/`.

**Measure:** consistency across lightness, r_ℓ = the smallest / largest colourfulness at S = 1 over ℓ ∈ [25, 75] at each hue (mean of log r_ℓ over hues).
- To isolate the plateau, each setting (0, s, 1 − s) is compared with (s, 0, 1 − s), which has the same evenness across hue but no plateau.
- **Target,** as for K: log r_ℓ = (1 − s) · log r_ℓ(without plateau).

**First form,** P = P* · exp(K_P (1 − s) / s), scanned over 10 values of K_P from 0.05 to 3:
- The best is K_P = 0.5 (RMS error 0.112), but the shape is wrong.
- At s = 0.25 the plateau has no effect (r_ℓ 0.53 against a target of 0.62); at s = 0.75 it overshoots (0.94 against 0.86).
- The form acts like a switch, not a dial, and no single K_P fixes that.

**Adopted form, parameter-free:** log P = (1 − s) · log P_top + s · log P*.
- P_top and P* are the largest and smallest colourfulness of the hue-evened surface over ℓ ∈ [25, 75].
- The plateau moves from no effect (s = 0) to full effect (s = 1).
- Result: r_ℓ = 0.58 / 0.75 / 0.91 against a target of 0.62 / 0.74 / 0.86, RMS error 0.052.
- K_P is no longer needed. The earlier form remains available as `plateau="exp"`.

**Lightness strips at S = 1** (colourfulness over L 0.25–0.75, ratio smallest/largest):

| Weights | blue | orange |
|---|---|---|
| hue + lightness (0.5, 0, 0.5) | 25.0–45.3 (0.55) | 29.4–49.4 (0.59) |
| chroma + lightness (0, 0.5, 0.5) | 25.0–35.8 (0.70) | 29.4–35.8 (0.82) |
| hue (1, 0, 0) | 20.2–38.0 (0.53) | 20.2–38.0 (0.53) |
| chroma (0, 1, 0) | 20.1–20.2 (0.99) | 20.1–20.2 (0.99) |

**Reading:**
- **With chroma weight, the colourfulness at S = 1 no longer peaks in the middle of the lightness range,** where the gamut is widest; it stays level.
- At the chroma corner, S = 1 means the same colourfulness from L = 0.25 to 0.75 for every hue: an absolute colourfulness scale, at the price of a muted maximum.
- Both calibrations are now done. The picker has no free constant left except K, which is calibrated.
