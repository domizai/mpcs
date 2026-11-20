# MPCS: learning perceptual geometry from open data, and a picker space with adjustable priorities (E01–M5)

Report, 17 November 2026, revised the same day after a correction (section 10) and extended with Milestones 4 and 5.

- **Part I** (sections 1–5): Milestone 3 (experiments E01–E03), the joint final test on Brown 1957 and the suprathreshold gate (E04). It explains why [brief v2](../BRIEF-v2.md) builds MPCS on CAM16.
- **Part II** (sections 6–8): the perceptual layer (Milestone 4), the picker with its three weights, and its evaluation against HSL, HSLuv, Okhsl and HCT (Milestone 5).

 Details, tables and reproduction commands are in the result documents in [experiments/](experiments/). Every protocol was fixed before its run; deviations and post hoc analyses are marked as such.

## 1. Question

Brief version 1 asked whether a colour space can be built whose geometry comes from human measurements, not from existing colour spaces. Its first step was a local metric G(u), learnt from discrimination data. G describes which small colour differences people can just tell apart, as an ellipse or ellipsoid at every point of colour space.

The experiments tested this in three stages:
- **Does learning G work** where the data are best? (E01)
- **Does it carry over to 3D,** with the sparse, older data that exist, and does it beat established colour spaces on new data? (E02, E03, final test)
- **Do distances built from G predict larger differences and equal-step scales,** the scale a colour picker works at? (E04)

## 2. Summary

1. **Learning G works.** On Hong et al. (2026), dense modern data in one plane, a smooth field with 63 parameters reproduces the authors' threshold ellipses within their own uncertainty. On held-out trials, its gap to the authors' model is a third of CIEDE2000's, a fifth of CAM16-UCS's, and a tenth of CIELAB's and OKLab's. (E01, E01b)
2. **In 3D it beats a constant metric. Against CAM16-UCS the result is mixed.**
   - **Against a constant metric:** fitted to the three open colour-matching studies and tested on a held-out study, the learnt field A2 is better by 3.1 standard errors. It closes 12–23 % of the gap to what disagreement between observers allows.
   - **Against CAM16-UCS, held-out studies:** CAM16-UCS is slightly better pooled (1.32 vs 1.40 in median affine-invariant distance, not significant).
   - **Against CAM16-UCS, Brown 1957** (an average of 12 observers, used as the final test): A2 is clearly better (1.39 vs 1.96, 4.3 SE).
   - **The difference is the luminance direction.** In the plane of constant luminance, the two are equally good. CAM16-UCS gets the balance between luminance and chromatic thresholds wrong; A2 learnt it from the matching data. (E02, final test)
3. **Corrections learnt on top of CAM16-UCS don't transfer significantly better.** The chosen correction is level with CAM16-UCS on held-out studies. Simple corrections help on one study and hurt on another. The more flexible the correction, the better within the same observers and the worse on a new study. (E03)
4. **At larger differences, CAM16-UCS comes close to the formula fitted to those data.**
   - **COMBVD:** STRESS 31.8 against 29.2 for CIEDE2000, which was fitted to these pairs. A2 reaches 36.7, CIELAB 42.9, OKLab 47.4.
   - **Equal steps:** CAM16-UCS is second best on OSA-UCS and on Munsell value.
   - **No compression of distance is needed** at this scale.
   - **Threshold data give the wrong lightness scale** for equal steps. (E04)
5. **The revised CAM16 (Hellwig & Fairchild 2022) is not accepted as the base.** With the uniform-space formulas of CAM16-UCS, it is worse than the original on the ellipsoids and on COMBVD. (M4-1)

6. **The perceptual layer (M4), named aLCh26.**
   - **Lightness** is CAM16's plus the published Helmholtz–Kohlrausch correction, which removes most of a 4–6 unit underestimate of chromatic colours' lightness. Below CAM16 J 30 the correction fades out, because below its data (J 21) it made dark saturated colours far too dark. It is also scaled by 0.87, the mean of its best fits to the three classic sets (M5-7).
   - **Colourfulness** is CAM16's.
   - **Hue** is OKLab's (user's decision, after a fitted correction of CAM16 hue failed to transfer between data sets).
   - **Inverse:** exact to 10⁻⁶.
7. **The picker (M5), named mHSL.** H, S, L in [0, 1] and three weights, which name the quantities you work with (M5-8):
   - the hue weight keeps S comparable as H moves
   - the lightness weight keeps S comparable as L moves
   - the chroma weight keeps the range of S; at (0, 1, 0) all of sRGB is reachable

   Both controls are calibrated to act gradually across the triangle of weights.
8. **The evaluation (M5-4, M5-5).**
   - **Helmholtz–Kohlrausch:** MPCS is the only picker space tested in which colours that look equally light get about the same L. HSL, HSLuv, Okhsl and HCT make saturated colours 5–9 units too dark.
   - **Hue constancy:** that of OKLab, with no advantage on the one independent data set.
   - **Lightness slider:** after re-spacing to L*, it steps about as evenly as in L*-based spaces.
   - **Mathematics:** round trips, grey axis, black and white are exact.

**Conclusion:**
- **CAM16 is the best available basis for what a picker needs:**
  - chromatic geometry
  - lightness scale
  - larger differences
  - viewing conditions
- **Its one clear weakness is the balance between luminance and chromatic sensitivity at threshold.** A learnt model gets this right from the matching data. That bears on small steps along the lightness slider, not on the lightness scale itself, and it is a candidate for a correction in Milestone 4.
- **Learning the whole geometry from scratch is limited by the data,** not by the method. The open 3D data come from few observers in a few studies, and what a flexible model learns from them carries over poorly to a new study.

## 3. Data

| Data | Content | Use |
|---|---|---|
| Hong et al. 2026 (OSF k27js) | 8 observers, oddity task in one isoluminant display plane; about 48,000 fit and 48,000 validation trials | E01, E01b |
| MacAdam 1942 | 25 matching ellipses, one observer, 48 cd/m² | E02, E03 training |
| Brown & MacAdam 1949 | 75 ellipsoids, two observers, 1.1–37 cd/m², dark surround | E02, E03 training |
| Wyszecki & Fielder 1971 | 84 ellipsoids, three observers, 12 cd/m² | E02, E03 training |
| Brown 1957 | 22 ellipsoids, average of 12 observers, 10° field | Final test |
| COMBVD | 3,813 colour pairs with visual differences, four sub-studies | E04 |
| OSA-UCS, Munsell renotation | Equal-step colour scales | E04 |

Data provenance, viewing conditions and licences are documented in the [register](datasets/register.md) and the [pipeline](datasets/pipeline.md).

## 4. Experiments

### E01: learning G in Hong's plane

**Method:**
- G = exp(S) as a smooth field over the plane, fitted to raw trials with an oddity psychometric function (d = 1 at 66.7 % correct).
- Model families: constant, polynomials, thin-plate spline, small networks.
- Tested on the trials the authors held out, and with one observer left out.

**Results** (negative log-likelihood per held-out trial, relative to the authors' model):

| Model | Gap to the authors' model |
|---|---|
| Polynomial, degree 5 (best) | +0.0050 ± 0.0015 |
| CIEDE2000 | +0.016 |
| CAM16-UCS | +0.026 |
| OKLab, CIELAB | +0.052, +0.053 |
| Constant metric | +0.044 |

- **Agreement with the authors' ellipses:** orientation error 3.5° against their bootstrap scatter of 4.9°, size error 5.1 %.
- **Transfer:** a shape shared by seven observers carries over to the eighth with little loss.
- **Criterion C1 (within 2 SE of the authors' model) is missed narrowly.** The exploratory follow-up E01b found that region-blocked cross-validation had over-smoothed, and that the psychometric function is not the cause. A remaining gap of about 0.002–0.004 is recorded as a known limitation.

**Verdict:** the method works where the data are dense and come from one protocol. On such data, a learnt G beats every established space.

### E02: learning G in 3D from colour-matching data

**Method:**
- G over (x, y, log₁₀ Y), with a luminance term; one free scale per observer.
- Likelihood: lognormal with one shared noise level (amendment 2, after a recovery check on simulated data).
- Validation:
  - leave one study out
  - leave a chromaticity region out
  - μ chosen by random cross-validation (amendment 1)

**Noise floor:** two observers of the same study differ by a median affine-invariant distance of 1.12 (Brown & MacAdam) and 1.30 (Wyszecki & Fielder). For a prediction against one observer, that corresponds to about 0.8 and 0.9.

**Results** (median affine-invariant distance on the held-out study):

| Model | B&M | MacAdam | W&F | Pooled |
|---|---|---|---|---|
| Constant metric (A0) | 1.55 | 1.41 | 1.58 | 1.56 |
| Spline with luminance term (A2, chosen) | 1.38 | **0.97** | 1.50 | 1.40 |
| CAM16-UCS | **1.26** | 1.11 | **1.45** | **1.32** |
| Floor ÷ √2 | 0.79 | – | 0.92 | |

- **C1 met:** A2 beats the constant metric by 0.164 ± 0.052, which is 3.1 SE.
- **A2 against CAM16-UCS:** behind by 0.08 ± 0.06, not significant.
- **Networks:** clearly worse on held-out studies, so not kept.
- **Flexible models transfer worst.** Random cross-validation prefers them, but they do worst across studies. A full-3D field breaks down when Brown & MacAdam, the only study that varies luminance, is held out.
- **Leaving a region out,** within the same observers, the learnt fields help much more: 1.11–1.28 against 1.59 for the constant metric.

**Baselines:**
- CAM16-UCS is the strongest established space on MacAdam and Brown & MacAdam, with orientation errors of 9–11°, close to the spread between observers. CIEDE2000 is slightly better on Wyszecki & Fielder.
- CAM16-UCS's ellipsoids are too upright against the luminance axis: 10–11° against 16–21° in the data.

### E03: a learnt correction on top of CAM16-UCS

**Method:** S(u) = log G_CAM16(u) + C(u). C = 0 gives exactly CAM16-UCS. Corrections from constant to spline, chosen by a one-standard-error rule.

**Results:**
- **Criterion E03-1 is not met.** The chosen correction (a spline) is level with CAM16-UCS on held-out studies (−0.035 ± 0.056), and ahead of A2 by 0.044 ± 0.046.
- **Post hoc, the simplest corrections are slightly ahead of CAM16-UCS pooled** (+0.04 to +0.06, about 1 SE). They help on Wyszecki & Fielder (+0.13 to +0.17, 3–4 SE) and hurt slightly on Brown & MacAdam.
- **Leaving a region out,** every correction improves on CAM16-UCS (1.22–1.30 against 1.33).

**Verdict:** what the matching data add beyond CAM16-UCS improves predictions within the same observers, but does not reliably carry over to a new study.

### Joint final test on Brown 1957

Fixed beforehand (E02 amendment 3). After the correction of section 7 it was rerun for CAM16-UCS and the corrections; A2's result is unaffected.

| Model | Median AID | Orientation | \|log size\| |
|---|---|---|---|
| CAM16-UCS | 1.96 | **17.6°** | **0.13** |
| A2 (E02) | **1.39** | 20.1° | 0.14 |
| Correction K3 (E03) | 1.47 | 21.9° | 0.16 |
| Correction K0 (post hoc) | 1.56 | 18.3° | 0.14 |

- **A2 is better than CAM16-UCS** by 0.56 ± 0.13 (4.3 SE).
- **Diagnosis, after the test:** in the constant-luminance cross-section the two are equally good (1.08 and 1.11). The gap lies entirely in the luminance direction. Relative to chromatic differences, CAM16-UCS predicts luminance sensitivity about 1.65 times too high, while A2 is off by 1.2 times.
- **Viewing conditions explain part of it.** Brown 1957's stimuli are brighter than the surround taken as the white; with a white at five times the adapting luminance, CAM16-UCS improves to 1.75.
- **Criterion C2** (orientation within 7.8°, size within 0.11) **is met by no model.** Part of this is the 10° field of Brown 1957 against the 2° coordinates of all models.

### E04: the suprathreshold gate

**Method:**
- Distances as path lengths under each candidate G, compared with COMBVD's visual differences (STRESS, with the F-test of García et al. 2007) and with the equal steps of OSA-UCS and Munsell.
- **Home advantage:** CIEDE2000 was developed on COMBVD. CAM02-UCS, on which CAM16-UCS's uniform space builds, was fitted to it together with large-difference sets that include OSA data.

**Results:**

| Candidate | COMBVD STRESS | OSA CV | Munsell value CV | Munsell chroma CV |
|---|---|---|---|---|
| CIEDE2000 (fitted to COMBVD) | **29.2** | 0.18 | 0.15 | 0.47 |
| CAM16-UCS | 31.8 | 0.14 | 0.07 | 0.39 |
| Corrections K0, K3 on CAM16-UCS | 31.2, 32.3 | 0.22, 0.18 | 0.07, 0.13 | 0.44, 0.38 |
| A2 (learnt from ellipsoids only) | 36.7 | 0.19 | 0.37 | 0.41 |
| CIELAB | 42.9 | **0.09** | 0.10 | **0.20** |
| OKLab | 47.4 | 0.25 | **0.03** | 0.28 |

CV is the coefficient of variation of steps defined as equal; lower is more even.

- **Gate rule:** only CIEDE2000's own metric passes (not significantly worse than CIEDE2000 on COMBVD). CAM16-UCS misses (F = 1.19 against a critical 1.066).
- **No compression layer:** compressing distance does not improve held-out predictions significantly for CAM16-UCS, and makes A2 worse.
- **Riemannian at this scale:** integrating CIEDE2000's local metric reproduces the formula, and the shortest path equals the straight line. Larger differences remain untested.
- **Equal steps:**
  - CIELAB is the most even on OSA-UCS and Munsell chroma and hue, with a home advantage through its descent from the Adams–Nickerson space.
  - OKLab is the most even on Munsell value. CAM16-UCS is second on OSA-UCS and Munsell value.
- **Threshold data give the wrong lightness scale.** A2's Munsell value steps are very uneven (0.37). Thresholds follow Weber's law in log Y, while equal lightness steps follow a compressive scale close to a cube root.

### M4-1: the revised CAM16 as base

The revised CAM16 of Hellwig & Fairchild (2022), with the CAM16-UCS formulas applied to its correlates, against the original CAM16-UCS:
- **Ellipsoids:** worse by 0.137 ± 0.048 (2.8 SE).
- **COMBVD:** worse, 40.3 against 31.8.
- **Equal steps:** more even in Munsell chroma, less even in hue.
- **Not accepted as the base, by the pre-specified criterion.** The CAM16-UCS formulas were fitted to the original model's colourfulness, which may handicap the revised one.

## 5. Why CAM16

| Test | Best | CAM16-UCS | Learnt G (A2) |
|---|---|---|---|
| E01: held-out trials, dense data in one plane | learnt G | behind CIEDE2000 | **best** |
| E02: held-out study, 3D | CAM16-UCS (n.s.) | **1.32** | 1.40 |
| E03: correction on CAM16-UCS, held-out study | level | **1.32** | 1.35 (correction) |
| Final test, Brown 1957 | **A2** | 1.96 | **1.39** |
| Brown 1957, constant-luminance cross-section | level | 1.08 | 1.11 |
| E04: COMBVD | CIEDE2000 (home advantage) | 31.8 | 36.7 |
| E04: Munsell value and OSA-UCS equal steps | OKLab, CIELAB | 2nd on both | poor on value |

The reasons:
1. **Chromatic geometry:** on held-out studies and on Brown 1957's cross-section, CAM16-UCS is as good as or better than anything learnt from the open data.
2. **Lightness scale:** its lightness gives even Munsell value steps (second only to OKLab). The learnt G, built from thresholds, does not.
3. **Larger differences:** it is close to the best formula, the scale of a picker.
4. **Viewing conditions and appearance:** it models adaptation, and it provides the appearance correlates (lightness, colourfulness, hue) a picker needs.
5. **Learnt refinements don't carry over reliably** with the data that are openly available (E03).

**Limits of this choice:**
- **Luminance balance at threshold:** CAM16-UCS gets the balance between luminance and chromatic thresholds wrong. On Brown 1957 this makes it clearly worse than A2, and its ellipsoids are too upright against luminance. For the picker, this affects small steps along the lightness slider, and a correction learnt from the matching data is a candidate for Milestone 4.
- **Dense single-protocol data:** there a learnt G is clearly better (E01).
- **Home advantage:** CAM16-UCS benefits from having been fitted to some of the test data (COMBVD, OSA).
- **C2:** not met on Brown 1957, by any model.

## 6. The perceptual layer (Milestone 4)

**Lightness, colourfulness and hue** of any colour, at one reference viewing condition: D65, white 100 cd/m², adapting luminance 20 cd/m², average surround, full adaptation to the white.

| Correlate | Definition | Evidence |
|---|---|---|
| Lightness ℓ | CAM16 J + 0.87 · g(J/30) · f(h) · C^0.587 (Helmholtz–Kohlrausch, Hellwig, Stolitzka & Fairchild 2022, scaled by 0.87; g fades it out below J 30, M5-7) | M4-3: on three classic lightness-match sets, CAM16 alone rates chromatic colours 4.4–5.8 units too dark; with the published correction the bias is −0.3 to +1.5; as used now, −1.0 to +0.7 (RMS 1.56–4.30) |
| Colourfulness c | CAM16 M | E02–E04 |
| Hue θ | OKLab hue angle | M4-2 |

**Hue (M4-2).**
- **The data:** constant-hue data (Hung & Berns 1995, Ebner & Fairchild 1998, Xiao et al. 2011) show CAM16 hue drifting within one perceived hue by 3–5° on average. The largest drift is in the blues and along lightness: up to 16°, and 25° for unique yellow.
- **The fitted correction did not transfer:** a smooth correction of CAM16 hue, fitted on two data sets and tested on the third, improved by only 0.7 ± 0.7°. That is the same pattern as E02 and E03.
- **The decision:** by the user's decision, hue is taken from OKLab, which is better than CAM16's on all three sets. On two of them it has a home advantage, because its hue derives from IPT, which was fitted to them.

**Full adaptation (M4-4).** With CAM16's default partial adaptation, sRGB greys have a small colourfulness, and OKLab hue is not monotone near grey. With full adaptation (D = 1), greys have colourfulness 0, and OKLab hue rises monotonically with CAM16 hue everywhere, so the inverse is unique. The H–K result is unchanged.

**Gamut (M4-4).** A table of the largest colourfulness inside sRGB, per hue and lightness.
- **The grazing rays:** along rays of constant OKLab hue, the gamut is not always star-shaped at the edges of the RGB cube. The ray grazes the cube's surface, and pure blue sits on a thin sliver beyond the first exit.
- **The fix:** the table counts colours within a relative tolerance of 10⁻³ as inside, and the output is clipped. Clipping changes colours by at most ΔE′ 0.08 there, a twentieth of a just-noticeable difference.

## 7. The picker (Milestone 5)

**Coordinates:**
- **H** maps to OKLab hue, spaced like the Munsell hue circle (equal-appearing hue steps, H = 0 at 5R; M5-6).
- **L** is the CIELAB L* of the grey with the same lightness ℓ, so the slider steps like L* (M5-5).
- **S** scales colourfulness from the grey axis (S = 0) to a surface c₁(θ, ℓ) at S = 1.
- **S is clamped to [0, 1]:** a colour a weight setting can't reach gets S = 1.

**Weights:** inputs in [0, 1], normalised to sum 1, as barycentric coordinates on a triangle (hue, chroma, lightness). Each weight names a quantity you work with, and each evenness is traded against the chroma weight (M5-8): s_θ = w_H / max(w_H + w_C, w_L) and s_ℓ = w_L / max(w_L + w_C, w_H). They shape c₁:
1. **Evenness around the hue circle,** strength s_θ: c₁ is the most colourful surface whose log colourfulness changes around the circle by at most k = K (1 − s) / s per degree, computed directly as a lower envelope. K = 0.004 per degree, calibrated so that the circle's evenness rises log-linearly with the strength (M5-2).
2. **Consistency across lightness,** strength s_ℓ: for each hue, a plateau whose level moves log-linearly from no effect to that hue's least colourful level over lightness 25–75 (M5-3, per hue since M5-8). It needs no constant.

**What the weights are for:**

| Task | Weights | Result |
|---|---|---|
| Fixed hue, change saturation | (0, 1, 0) | full range: every hue reaches its gamut edge at every lightness, like HSLuv and Okhsl |
| Rotate hue at fixed S and L | (1, 0, 0) | an evenly colourful hue circle at every lightness |
| Lightness ramp of one hue | (0, 0, 1) | S means the same colourfulness along L for that hue; hues keep their own levels |
| Hue and lightness move (multi-hue scales) | (1, 0, 1) | the same S means the same colourfulness everywhere, as far as the gamut allows |
| Disc at fixed L | (1, 1, 0) | half-way between an even circle and full range |

**Construction details:**
- a gamut table in 0.25° steps, with interpolation that keeps sRGB's narrow peaks at its primaries
- colourfulness at S = 1 tapering to zero just below white, so that L = 1 is white
- output clipped to sRGB

## 8. Evaluation of the picker (M5-4, M5-5)

Seven weight settings against HSL, HSLuv, Okhsl and HCT (via ColorAide), on the same grid. Rerun 20 November 2026 after M5-6 and M5-7. Details: [M5-4](experiments/M5-4-evaluation.md).

| | HSL | HSLuv | Okhsl | HCT | MPCS |
|---|---|---|---|---|---|
| H–K: L(test) − L(grey), RMS, Fairchild & Pirrotta / Wyszecki 1967 / Sanders & Wyszecki | 11.7 / 13.0 / 12.7 | 7.2 / 5.5 / 6.0 | 7.1 / 5.6 / 5.2 | 7.2 / 5.5 / 6.0 | **4.2 / 1.7 / 1.4** |
| Constant hue, Xiao (independent), median drift ° | **2.8** | 2.9 | 3.5 | 3.5 | 3.6 |
| Munsell value steps, CV | 0.31 | **0.03** | 0.04 | **0.03** | 0.12 |
| OSA-UCS lightness steps, CV | 0.16 | 0.14 | 0.14 | 0.14 | 0.16 |
| Hue circle at S = 1, colourfulness ratio min/max | 0.49 | 0.35 | 0.50 | 0.35 | 0.37 (chroma corner) – 1.00 (hue corner) |
| sRGB reachable | 1.00* | 1.00 | 1.00 | 0.99 | 1.00 (chroma corner) – 0.09 (hue + lightness) |

\* By construction; measured 0.97 because of small differences between colour libraries.

**Reading:**
- **The weights produce distinct, intended trade-offs:** evenness of the circle and consistency across lightness, bought with reach.
- **Supported by human data:** MPCS's L gives colours that look equally light the same value. No other picker space tested does.
- **Not supported:**
  - an advantage in hue constancy (MPCS shares OKLab's hue with Okhsl)
- **Also found:** the lightness corner (0, 0, 1) has the most even Munsell chroma steps of all spaces tested (CV 0.49; HSLuv 0.66, HCT 0.60), an observation on a measure fixed beforehand, not a design target (M5-8).
  - more even lightness steps than L*-based spaces, which have a home advantage on Munsell
- **Costs:**
  - The dark fade of the H–K correction (M5-7) makes the L slider's steps for dark chromatic colours about 30 % larger than in the mid range (Munsell value CV 0.067 → 0.120). Munsell value is defined from luminance and so favours a correction that doesn't change with lightness; it is still the only data with dark chromatic colours.
  - With Munsell hue spacing (M5-6), equal H steps at the hue corner differ in colour difference by a CV of 0.40.
  - At full reach, the hue strip follows sRGB's narrow peaks at the primaries: the largest step between hues 1° apart is ΔE′ 10.8, against 4.9 for HSLuv.
  - Right at black (L < 0.11), 0.03 % of the box is clipped visibly.

## 9. Limitations

- **Data:**
  - The open colour-matching data come from three studies (1942–1971) with six individual observers, five of them in 3D, plus an average of 12.
  - Only one study varies luminance.
  - Hong et al. cover one plane.
  - No experiments of our own are possible.
- **Observer:** all models work in CIE 1931 2° coordinates. Most suprathreshold data and Brown 1957 are 10°.
- **Viewing conditions:** the studies differ in surround and adaptation. CAM16-UCS models this, the learnt fields do not. How the white is set matters for CAM16-UCS: by 0.05–0.09 on the training studies, by 0.2 on Brown 1957.
- **Large differences:** COMBVD contains mostly small to medium differences, so whether colour space is Riemannian at large scales is untested.
- **Picker:**
  - one fixed viewing condition
  - lightness-dependent hue drift remains (yellow, green, blue)
  - sharp steps at the primaries at full reach
  - rare visible clipping at black
  - sRGB is the only target gamut
- **Statistics:** several comparisons are not significant. Where criteria were missed or post hoc analyses added, this is stated in the result documents.

## 10. Correction of 17 November 2026

**The error.** Until 17 November, every CAM16-UCS result was computed with the tristimulus values 100 times too large. colour-science's `XYZ_to_CAM16UCS` takes values on a 0–1 scale and multiplies by 100 itself; our wrapper passed values already on a 0–100 scale. Ratios to the white were right, but CAM16's cone compression depends on absolute level.

**How it was found and fixed.** M4-1 called CAM16 directly, and its numbers didn't match. The error is fixed, with a regression test against CAM16's published reference example.

**What was rerun:** E01 in full, the CAM16-UCS parts of E02, E03 in full, the final test for CAM16-UCS and the corrections, and E04. The learnt models without CAM16 (A0, A2) reproduced exactly. Earlier outputs are kept in folders marked `cam16_scale_error`.

**What changed:**
- **Brown 1957:** CAM16-UCS went from best (1.27) to worst (1.96).
- **E03:** the earlier reading that the 1940s studies "share something CAM16-UCS lacks" was an artefact and is withdrawn.
- **E04:** CAM16-UCS's equal steps are much better than first reported.
- **Still holds:** CAM16 as the base of brief v2, with a revised rationale (section 5).

## 11. Decisions along the way

All recorded in the protocols before the runs they affected:

| Date | Decision | Where |
|---|---|---|
| 14 Nov 2026 | E01 protocol, success criteria fixed | [E01-E02-metric-prototype.md](experiments/E01-E02-metric-prototype.md) |
| 14 Nov 2026 | E01b exploratory, run 2 declared post hoc | [E01b-gap-exploration.md](experiments/E01b-gap-exploration.md) |
| 15 Nov 2026 | E02 amendment 1: random folds for μ, luminance term, defaults | E02 protocol |
| 15 Nov 2026 | E02 amendment 2: lognormal likelihood, one shared σ | E02 protocol |
| 15 Nov 2026 | E02 amendment 3: final test deferred and run jointly with E03 | E02 protocol |
| 15 Nov 2026 | E03 protocol; amendment 1 adds K0 as post hoc | [E03-cam16-correction.md](experiments/E03-cam16-correction.md) |
| 15 Nov 2026 | E04 protocol (gate) | [E04-suprathreshold-gate.md](experiments/E04-suprathreshold-gate.md) |
| 16 Nov 2026 | Brief v2 approved | [BRIEF-v2.md](../BRIEF-v2.md) |
| 17 Nov 2026 | M4-1 protocol; scale error found and corrected | [M4-1-base-check.md](experiments/M4-1-base-check.md) |
| 17 Nov 2026 | M4-2: hue correction not adopted; hue from OKLab (user) | [M4-2-hue-correction.md](experiments/M4-2-hue-correction.md) |
| 17 Nov 2026 | M4-3: published H–K lightness adopted unchanged (user) | [M4-3-hk-lightness.md](experiments/M4-3-hk-lightness.md) |
| 17 Nov 2026 | M4-4: full adaptation; OKLab hue with the outer gamut boundary and clipping (user) | [M4-4-layer-and-gamut.md](experiments/M4-4-layer-and-gamut.md) |
| 17 Nov 2026 | M5: calibration of K and the plateau; evaluation protocol; ColorAide as research dependency | [M5-1](experiments/M5-1-picker-prototype.md), [M5-4](experiments/M5-4-evaluation.md) |
| 17 Nov 2026 | M5-5: L spaced like L*, white at L = 1, full reach at the primaries (user) | [M5-4](experiments/M5-4-evaluation.md) |
| 17 Nov 2026 | sRGB only; S clamped to [0, 1] (user) | [BRIEF-v2.md](../BRIEF-v2.md) |
| 17 Nov 2026 | M5-6: Munsell hue spacing (user); lightness weight's meaning "lightness first" | [M5-6-hue-spacing.md](experiments/M5-6-hue-spacing.md) |
| 20 Nov 2026 | M5-7: H–K correction fades out below CAM16 J 30 and is scaled by 0.87 (user) | [M5-7-hk-dark-fade.md](experiments/M5-7-hk-dark-fade.md) |
| 20 Nov 2026 | M5-8: weights name the quantities you work with; per-hue plateau (user) | [M5-8-weight-mapping.md](experiments/M5-8-weight-mapping.md) |
| 20 Nov 2026 | Names: aLCh26 for the base space, mHSL for the picker (user) | [colour-space.md](colour-space.md) |

## 12. Result documents

[E01](experiments/E01-results.md) · [E01b](experiments/E01b-results.md) · [E02](experiments/E02-results.md) · [E03 and final test](experiments/E03-results.md) · [E04](experiments/E04-results.md) · [M4-1](experiments/M4-1-base-check.md) · [M4-2](experiments/M4-2-hue-correction.md) · [M4-3](experiments/M4-3-hk-lightness.md) · [M4-4](experiments/M4-4-layer-and-gamut.md) · [M5-1 to M5-3](experiments/M5-1-picker-prototype.md) · [M5-4 and M5-5](experiments/M5-4-evaluation.md) · [M5-6](experiments/M5-6-hue-spacing.md) · [M5-7](experiments/M5-7-hk-dark-fade.md) · [M5-8](experiments/M5-8-weight-mapping.md)

Each has a section "Corrected results (17 November 2026)" where the correction changed it.

## 13. References

- **E01 data:** Hong et al. (2026). Data on OSF, project k27js.
- **Colour-matching studies:**
  - MacAdam, D. L. (1942). *JOSA* 32(5), 247–274.
  - Brown, W. R. J. & MacAdam, D. L. (1949). *JOSA* 39(10), 808–834.
  - Brown, W. R. J. (1957). *JOSA* 47(2), 137–143.
  - Wyszecki, G. & Fielder, G. H. (1971). *JOSA* 61(9), 1135–1152.
- **CIEDE2000 and COMBVD:** Melgosa, M. et al. (2016). *JOSA A* 33(12), 2289. [Open copy](https://viplab.webs.upv.es/DESCARGAS%20VIPLAB/ART%C3%8DCULOS/JOSAA2016/josaa-33-12-2289.pdf).
- **CAM02-UCS:** Luo, M. R., Cui, G. & Li, C. (2006). *Color Res. Appl.* 31(4), 320–330.
- **STRESS and its F-test:** García, P. A., Huertas, R., Melgosa, M. & Cui, G. (2007). *JOSA A* 24(7), 1823–1829.
- **Revised CAM16 and the Helmholtz–Kohlrausch extension:** Hellwig, L. & Fairchild, M. D. (2022); Hellwig, L., Stolitzka, D. & Fairchild, M. D. (2022). *Color Res. Appl.* Implementation: [colour-science](https://colour.readthedocs.io/en/latest/_modules/colour/appearance/hellwig2022.html).
- **colour-science domain-range scale** (the source of the error): [CAM16-UCS module](https://colour.readthedocs.io/en/latest/_modules/colour/models/cam16_ucs.html).
- **Constant hue and unique hues:**
  - Hung, P.-C. & Berns, R. S. (1995). *Color Res. Appl.* 20(5), 285–295.
  - Ebner, F. & Fairchild, M. D. (1998). Finding constant hue surfaces in color space. *Proc. SPIE* 3300, 107–117.
  - Xiao, K., Wuerger, S., Fu, C. & Karatzas, D. (2011). *Color Res. Appl.* 36(5), 316–323.
- **Helmholtz–Kohlrausch matches:**
  - Fairchild, M. D. & Pirrotta, E. (1991). *Color Res. Appl.* 16(6), 385–393.
  - Wyszecki, G. (1967) and Sanders, C. L. & Wyszecki, G. (1964), as tabulated in Wyszecki & Stiles (1982), *Color Science*, 2nd ed.
  - Zhang, S. et al. (2023). *Micromachines* 14(10), 1850.
- **OKLab and IPT:** [Ottosson, A perceptual color space for image processing](https://dcmpx.remotevs.com/io/github/bottosson/SL/posts/oklab); [Ebner & Fairchild, IPT (CIC 1998)](https://library.imaging.org/cic/articles/6/1/art00003).
- **Comparison spaces** (HSLuv, Okhsl, HCT): implementations from [ColorAide](https://www.github.com/facelessuser/coloraide); [Ottosson, Okhsv and Okhsl](https://bottosson.github.io/posts/colorpicker/).
- **Non-Riemannian colour space:** Bujack, R. et al. (2022). *PNAS* 119, e2119753119.
- **Lineage of CIELAB:** [Springer Encyclopedia of Color Science and Technology](https://link.springer.com/referenceworkentry/10.1007/978-1-4419-8071-7_11).
