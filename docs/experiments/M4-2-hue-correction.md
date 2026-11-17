# M4-2: correcting CAM16 hue for constant perceived hue

Draft for review, 17 November 2026. Step 1 (descriptive) has been run; the correction has not been fitted. Brief v2, section 4: lines of constant H in the picker should be lines of constant perceived hue as colourfulness changes (Abney effect) and as lightness changes (on a display picker, the practical form of the Bezold–Brücke effect).

## Data

Loader: `research/src/mpcs_research/loaders/hue.py`. All sets are display experiments; "families" are colours that observers judged to share one hue.

| Set | Families | Colours | Content |
|---|---|---|---|
| Hung & Berns 1995 | 12 hues × 2 | 156 | constant-lightness loci (4 chroma levels) and variable-lightness loci (9 levels), each with a reference colour |
| Ebner & Fairchild 1998 | 15 hue centres | 321 | constant-hue surfaces, varying lightness and chroma, each with a reference colour |
| Xiao et al. 2011 | 4 unique hues | 19,980 | unique red, yellow, green and blue of 185 observers, 3 sessions × 9 settings of lightness and chroma |

Notes:
- **Hung & Berns' white:** the raw file gives illuminant C (0.9807, 1, 1.1822), while the pool's summary says D65. The raw value is used.
- **Xiao's white:** the adapting white is taken as the chromaticity of the observers' mean neutral grey, at the display's 114.6 cd/m².
- **Licences:** Hung & Berns and Ebner & Fairchild are CC BY 4.0 as canonical exports. Xiao's licence is unspecified, so it is used for research only.

## Step 1: how much CAM16 hue drifts (17 November 2026)

Script: `research/experiments/m4/hue_check.py`; output in `research/results/m4/hue_check.txt`. Nothing fitted.
- **Viewing:** each set's white at 100 cd/m² (Xiao 114.6), L_A = 20 % of it, Y_b = 20, average surround.
- **Measure:** the circular standard deviation of the hue angle within each family (degrees). For Xiao, the drift (the range of the 9 settings' mean hue, averaged over observers) and the spread between observers.

| Set | CAM16 | CIELAB | OKLab | Worst family in CAM16 |
|---|---|---|---|---|
| Hung & Berns, constant lightness (mean of 12) | 2.7 | 3.3 | 1.8 | blue 8.7 |
| Hung & Berns, variable lightness (mean of 12) | 7.2 | 7.5 | 6.8 | blue 15.9, cyan 11.1, blue-magenta 10.2 |
| Ebner & Fairchild (mean of 15) | 3.4 | 3.5 | 2.6 | 288° 6.4 |

| Unique hue (Xiao) | Drift over settings, CAM16 | CIELAB | OKLab | Mean CAM16 angle against CAM16's unique-hue anchor | SD between observers |
|---|---|---|---|---|---|
| red | 7.7° | 8.6° | 6.6° | 11.1° vs 20.1° (−9.0°) | 2.8° |
| yellow | 25.4° | 15.7° | 23.2° | 83.3° vs 90.0° (−6.7°) | 5.4° |
| green | 16.8° | 9.5° | 9.6° | 168.2° vs 164.3° (+4.0°) | 3.9° |
| blue | 9.8° | 10.1° | 11.9° | 242.9° vs 237.5° (+5.4°) | 3.6° |

**Reading:**
- **CAM16's hue is about as constant as CIELAB's,** and somewhat less so than OKLab's, which was optimised for hue linearity on Hung & Berns.
- **Along colourfulness at constant lightness (Abney), drift is small except in the blues** (8.7°).
- **Along lightness, drift is larger in every space,** up to 16° in the blues and 25° for unique yellow. This is the lightness-dependent hue shift a picker's L slider should avoid.
- **The drift exceeds the spread between observers** (3–5° for the unique hues), so it is a systematic effect the data can constrain, not noise.
- **CAM16's unique-hue angles are off by 4–9°,** which matches Xiao et al.'s finding for CIECAM02. This concerns hue spacing, an open question of brief v2, not the constancy of hue lines.

## Step 2: the correction (protocol, fixed before fitting)

**Model.** Perceived hue θ = h + Δ(h, J, M), where h, J and M are CAM16 hue angle, lightness and colourfulness:

    Δ(h, J, M) = Σ_{k=0..K} Σ_{b ∈ {1, m, j}} [ a_kb cos(k h) + c_kb sin(k h) ] · b,   m = M / 50,  j = (J − 50) / 50

- A smooth correction: Fourier terms in hue, each varying linearly with colourfulness (Abney) and lightness (Bezold–Brücke).
- Hue order 0 to K: 3 (2K + 1) parameters; K from {1, 2, 3, 4}.
- **Invertibility:** for constant J and M, θ must increase with h (∂Δ/∂h > −0.9 on a dense grid over the sRGB gamut), enforced by a penalty and checked after fitting.
- **Regularisation:** a ridge penalty λ on all coefficients, so that Δ = 0 (CAM16 unchanged) is the default.

**Objective.** For each member of a family, the residual is measured in CAM16's own hue angle, so that the correction can't make residuals smaller by squeezing the hue scale:
- The hue line through the family's reference colour, θ_ref = θ(reference), is followed to the member's J and M by inverting θ (Newton's method).
- The residual is the angle between that point and the member's actual h, in degrees.
- For Xiao, which has no reference colour, the line through the family's mean corrected hue is used; observers are averaged per setting first.

The loss is the mean squared residual, with each family weighted equally.

**Choosing K and λ:**
- Leave one family out within the training data.
- Grid: K ∈ {1, 2, 3, 4} × λ ∈ {10⁻⁴, 10⁻³, 10⁻², 10⁻¹, 1}.
- One-SE rule (as in E03): the simplest K and the largest λ within one standard error of the best score.

**Validation:**
- **Leave one data set out:** three folds (Hung & Berns, Ebner & Fairchild, Xiao). The correction is fitted on two sets and tested on the third.
- **Measure:** the residual drift per held-out family, as the circular SD of residuals and, for Xiao, the drift over settings.

**Criterion M4-2.** Pooled over the held-out families of all three folds, the corrected hue reduces the median residual drift compared with CAM16 by more than 2 SE. The SE comes from bootstrapping families within data sets. In addition, no held-out data set may get worse by more than 2 SE.
- **Also reported:**
  - the same comparison against OKLab
  - per data set and per hue family
  - the size of the correction (largest |Δ| within the sRGB gamut)
  - the observer floor (the spread between Xiao's observers)
- **If the criterion is met,** the final correction is fitted on all three sets with the chosen K and λ, and becomes part of the perceptual layer.
- **If not,** CAM16 hue is used unchanged, and the drift above is documented as a limitation.

**Not part of this step:**
- **Hue spacing:** where the unique hues sit, and whether equal H steps look equal. That is the open question in brief v2, section 5.
- **Viewing conditions:** the correction is fitted at the reference viewing condition. A sensitivity check with the white at 30 and 300 cd/m² is reported.
