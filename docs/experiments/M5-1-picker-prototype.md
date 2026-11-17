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
