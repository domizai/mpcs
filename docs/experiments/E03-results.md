# E03 results: a learnt correction on top of CAM16-UCS

> **Correction, 17 November 2026.** Every CAM16-UCS result in this document was computed with a scale error (stimuli evaluated 100 times too bright) and is superseded by the section "Corrected results (17 November 2026)" at the end; see also [M4-1](M4-1-base-check.md). Results of the learnt models that don't use CAM16 (A0, A2) are not affected.

Protocol: [E03-cam16-correction.md](E03-cam16-correction.md), fixed before running. Results: `research/results/e03/main/` (`summary.txt`, `summary.json`; fitted corrections on all training data in `models/`). Run on 15 November 2026: 4.5 minutes on 16 processes, no failed or diverged fits. The pipeline was first checked with truncated settings (two μ values, 100 iterations); those numbers changed nothing. Brown 1957 has not been used.

## Cross-validation and selection

Random 5-fold cross-validation on all training data: mean squared AID on held-out ellipsoids ± SE over folds, at μ\* (one-SE rule).

| Correction | xy-only | with luminance term |
|---|---|---|
| K0 constant | 1.79 ± 0.08 | 1.78 ± 0.08 |
| K1 degree 1 | 1.70 ± 0.08 | 1.69 ± 0.08 |
| K2 degree 2 | 1.60 ± 0.07 | 1.59 ± 0.07 |
| K3 spline | **1.35 ± 0.05** (chosen) | 1.33 ± 0.05 |

The one-SE rule chose K3 xy-only (μ = 0.1) on all training data, and K3 in every leave-one-study-out fold (with the luminance term in the fold without Wyszecki & Fielder). The differences between families in cross-validation are far larger than 1 SE, so the rule did not move the choice towards simpler corrections.

## Leave one study out

Median AID on the held-out study, free scale per held-out observer:

| Model | B&M | MacAdam | W&F | Pooled |
|---|---|---|---|---|
| K0 xy-only | 1.33 | 0.95 | 1.32 | 1.28 |
| K0 luminance term | 1.33 | 0.94 | 1.31 | **1.28** |
| K1 xy-only | 1.34 | 0.95 | 1.32 | 1.29 |
| K2 xy-only | 1.36 | 0.97 | 1.39 | 1.33 |
| K3 (chosen per fold) | 1.41 | 0.95 | 1.51 | 1.41 |
| CAM16-UCS | 1.53 | 1.16 | **1.24** | 1.30 |
| A2 luminance term (E02-4) | 1.38 | 0.97 | 1.50 | 1.40 |
| Floor ÷ √2 | 0.79 | – | 0.92 | |

**E03-1 is not met.** The chosen correction is worse than CAM16-UCS, by 0.109 ± 0.057 in pooled median AID (−1.9 SE). It is level with A2 (−0.010 ± 0.048).
- **Brown & MacAdam:** it closes 16 % of the gap between CAM16-UCS and floor ÷ √2.
- **Wyszecki & Fielder:** the gap widens by 84 %.

The chosen correction moves G a long way from CAM16-UCS: the median AID between the two over the training centres is 0.87, against an observer-vs-observer floor of 1.1–1.3.

## Leave a region out

Same observers, unseen chromaticities:
- Every correction improves on CAM16-UCS: 1.23–1.25 pooled, against 1.32 for CAM16-UCS and 1.28 for A2.
- The differences between correction families are small.

## Post hoc: the simplest corrections

The following was not part of the protocol. It was looked at after the results above, and before any use of Brown 1957.

In leave-one-study-out validation, the simplest corrections do better than the chosen one. Same bootstrap as E03-1, against CAM16-UCS:

| Correction | Pooled | B&M | MacAdam | W&F |
|---|---|---|---|---|
| K0 xy-only | +0.015 ± 0.050 | +0.19 ± 0.07 | +0.21 ± 0.06 | −0.08 ± 0.07 |
| K0 luminance term | +0.022 ± 0.050 | +0.19 ± 0.07 | +0.23 ± 0.08 | −0.07 ± 0.07 |
| K1 xy-only | +0.012 ± 0.049 | +0.18 ± 0.07 | +0.21 ± 0.10 | −0.08 ± 0.07 |

Pooled, none improves on CAM16-UCS. The per-study pattern is consistent, though:
- A correction learnt partly from the other 1940s study helps on each 1940s study, by about 0.2.
- A correction learnt from the two 1940s studies hurts slightly on Wyszecki & Fielder.

## Reading

- **CAM16-UCS is as good as these data support for predicting a new study.** No correction beats it pooled.
  - Even six parameters, a single constant re-weighting of CAM16-UCS's axes, gain nothing on average.
  - Everything learnt beyond that makes transfer worse, while making cross-validation within the same observers better.
- **What the data add is largely specific to studies, observers or instruments, not universal.** Two things show this:
  - The more flexible the model, the better it predicts held-out ellipsoids of the same observers (cross-validation, leave a region out) and the worse it predicts a new study.
  - The same pattern appeared in E02-4.
- **The 1940s studies share something CAM16-UCS lacks, and Wyszecki & Fielder lack it too.** MacAdam (1942) and Brown & MacAdam (1949) share an author and the colour-matching method. Corrections learnt from either help on the other; corrections learnt from them hurt on Wyszecki & Fielder (1971). Possible reasons, which these data cannot separate:
  - observers
  - instruments and field conditions
  - how the ellipsoids were derived
- **Selection by random cross-validation, even with the one-SE rule, does not protect against this.** The rule acts on the noise between folds. The bias here comes from what random folds cannot see: differences between studies.

## Consequences for the joint final test on Brown 1957

- **As fixed in the protocol,** the test compares CAM16-UCS, A2 with luminance term, and the E03 choice K3 xy-only (μ = 0.1).
- **To be stated before the test:** Brown 1957 is close to the 1940s studies. Its author, W. R. J. Brown, is observer WRJB and co-author of Brown & MacAdam 1949. By the pattern above, A2 and K3 may well do better on Brown 1957 than CAM16-UCS. That would reflect the shared tradition at least as much as perceptual geometry in general, so a win for a learnt model on Brown 1957 does not by itself show that it transfers better than CAM16-UCS.
- **Open decision:** whether to add the constant correction K0 with luminance term to the final test, labelled post hoc. It was chosen after the leave-one-study-out results, but before Brown 1957 was used.

## Joint final test on Brown 1957 (15 November 2026)

Run once, after the models were reloaded and checked to reproduce their saved results on the training data exactly. Script: `research/experiments/e03/final_test.py`; output in `research/results/final_test/` (the script refuses a second run). 22 ellipsoids, weighted mean of 12 observers, 10° field; one free scale per model.

| Model | AID | Orientation | \|log axis ratio\| | \|log size\| | \|Δθ\| | C2 |
|---|---|---|---|---|---|---|
| CAM16-UCS | **1.27** | **16.5°** | 0.18 | **0.13** | 5.2° | not met |
| A2 with luminance term (E02-4) | 1.39 | 20.1° | 0.20 | 0.14 | **3.7°** | not met |
| K3 xy-only (E03 choice) | 1.46 | 21.7° | 0.17 | 0.16 | 4.1° | not met |
| K0 with luminance term (post hoc) | 1.47 | 17.5° | **0.13** | 0.14 | 4.9° | not met, exploratory |
| C2 limit (W&F observer spread) | | 7.8° | | 0.11 | | |

Medians. Orientation is taken over all 22 ellipsoids; every cross-section has an axis ratio above 1.15.

Paired differences in median AID (positive = first model better), SE by bootstrap over the 22 centres:

| Comparison | Difference |
|---|---|
| A2 vs CAM16-UCS | −0.12 ± 0.12 (−1.0 SE) |
| K3 vs CAM16-UCS | −0.19 ± 0.11 (−1.7 SE) |
| K3 vs A2 | −0.06 ± 0.09 (−0.8 SE) |
| K0 vs CAM16-UCS (post hoc) | −0.20 ± 0.10 (−2.1 SE) |

**Reading**
- **C2 is met by no model.** Orientation errors (16–22°) are about twice the spread between Wyszecki & Fielder's observers, and size errors are a little above it.
  - The test set differs from the training data in field size: 10°, while every model works in CIE 1931 2° coordinates (amendment 1).
  - C2 compares a mean of 12 observers with the spread between single observers.
  - Both make C2 strict for this test set. C2 was fixed in advance and is reported as not met.
- **CAM16-UCS predicts Brown 1957 best.** Every learnt model is worse, though not significantly so for the pre-specified ones (1.0 and 1.7 SE). The post hoc constant correction is worse by 2.1 SE.
- **The concern stated before the test did not materialise.** The learnt models did not benefit from Brown 1957's closeness to the 1940s studies. Brown 1957 averages 12 observers, so it is closer to a standard observer than any single observer in the training data. CAM16-UCS, built from many data sets, matches such an average better.
- **The luminance tilt θ is predicted well by all models** (errors 4–5°, below the 9–10° spread between observers), with A2 the closest.

## Conclusion of E02 and E03

1. **Method.** Learning a smooth metric field from these ellipsoids works technically: the parameters are recovered, the likelihood is sound, and the models beat a constant metric on held-out studies (C1, 3.1 SE).
2. **What the data support.** Neither a field learnt from scratch (A2) nor a correction on top of CAM16-UCS (K0–K3) predicts a new study or Brown 1957 better than CAM16-UCS. What the matching data add beyond CAM16-UCS is specific to studies, observers or instruments; it improves predictions within the same observers but does not transfer.
3. **For MPCS.** At the level of colour-matching ellipsoids, CAM16-UCS is the best available base for G. Two things could improve on it:
   - data that represent many observers under one protocol, such as Hong et al. 2026 (E01) or averages like Brown 1957
   - other kinds of evidence, such as the deferred suprathreshold and shape sets, not more flexible models of these four studies
4. **Curvature.** A metric derived from a Euclidean colour space under fixed viewing conditions, such as CAM16-UCS, is flat by construction: its Riemann curvature is zero. The curvature analysis planned for the leading model therefore needs a decision about which metric it should describe. That decision belongs to the next step.

## Corrected results (17 November 2026)

E03 and the final test were rerun after fixing the CAM16-UCS scale error (see [M4-1](M4-1-base-check.md)). The corrections are now built on the correct CAM16-UCS metric. The sections above are superseded by this one, except where noted. The earlier output is kept in `research/results/e03/main_cam16_scale_error/` and `research/results/final_test_cam16_scale_error/`.

### E03, corrected

The one-SE rule again chose K3 xy-only (μ = 0.1), and K3 in every fold.

| Model | B&M | MacAdam | W&F | Pooled |
|---|---|---|---|---|
| K0 xy-only | 1.38 | 0.93 | 1.32 | 1.26 |
| K1 xy-only | 1.29 | 1.10 | 1.28 | 1.26 |
| K2 xy-only | 1.31 | 1.02 | 1.34 | 1.31 |
| K3, chosen per fold | 1.35 | **0.90** | 1.46 | 1.35 |
| CAM16-UCS | **1.26** | 1.11 | 1.45 | 1.32 |
| A2 (E02-4) | 1.38 | 0.97 | 1.50 | 1.40 |

- **E03-1 is still not met.** The chosen correction is behind CAM16-UCS by 0.035 ± 0.056 (−0.6 SE), and ahead of A2 by 0.044 ± 0.046.
- **The chosen correction moves G from CAM16-UCS** by a median AID of 0.90.
- **Leaving a region out,** every correction improves on CAM16-UCS: 1.22–1.30 pooled, against 1.33.

**Post hoc, corrected** (bootstrap against CAM16-UCS; positive = better):

| Correction | Pooled | B&M | MacAdam | W&F |
|---|---|---|---|---|
| K0 xy-only | +0.054 ± 0.043 | −0.12 ± 0.09 | +0.18 ± 0.07 | +0.13 ± 0.04 |
| K0 luminance term | +0.042 ± 0.041 | −0.12 ± 0.09 | +0.06 ± 0.07 | +0.13 ± 0.04 |
| K1 xy-only | +0.059 ± 0.046 | −0.03 ± 0.11 | +0.01 ± 0.11 | +0.17 ± 0.04 |

**Withdrawn:** the reading that "the 1940s studies share something CAM16-UCS lacks". It was an artefact of the scale error. Corrected, the simple corrections:
- help on Wyszecki & Fielder, by 0.13–0.17, about 3–4 SE
- help partly on MacAdam
- hurt slightly on Brown & MacAdam

Pooled, no correction beats CAM16-UCS significantly. **Unchanged:** the more flexible the correction, the better within the same observers and the less it transfers to a new study.

### Joint final test on Brown 1957, corrected

Rerun as a correction of the error, with the same models and criteria. A2 is unaffected and gives the same result. Brown 1957 was no longer blind for CAM16-UCS and the corrections.

| Model | AID | Orientation | \|log axis ratio\| | \|log size\| | \|Δθ\| | C2 |
|---|---|---|---|---|---|---|
| CAM16-UCS | 1.96 | 17.6° | 0.14 | 0.13 | 4.7° | not met |
| **A2 with luminance term** | **1.39** | 20.1° | 0.20 | 0.14 | **3.7°** | not met |
| K3 xy-only (E03) | 1.47 | 21.9° | 0.18 | 0.16 | 6.0° | not met |
| K0 with luminance term (post hoc) | 1.56 | 18.3° | 0.14 | 0.14 | 5.0° | not met |

Paired differences in median AID (positive = first better):

| Comparison | Difference |
|---|---|
| A2 vs CAM16-UCS | +0.56 ± 0.13 (4.3 SE) |
| K3 vs CAM16-UCS | +0.49 ± 0.13 (3.7 SE) |
| K3 vs A2 | −0.08 ± 0.08 |
| K0 vs CAM16-UCS (post hoc) | +0.40 ± 0.09 |

**Diagnosis,** after the test:
- **The gap is entirely in the luminance direction.** In the constant-luminance cross-section, CAM16-UCS (AID 1.08) is as good as A2 (1.11).
- **The balance between luminance and chromatic sensitivity is off.** After a common scale, CAM16-UCS predicts luminance sensitivity 1.65 times too high relative to chromatic sensitivity (median log ratio +0.50); A2 is off by +0.19.
- **The viewing assumption explains only part of it.** Brown 1957's stimuli (10–22 cd/m²) are brighter than the surround that the main rule takes as the white. With the grey-world rule, CAM16-UCS improves to 1.75; that is a sensitivity check after the test.

**Changed readings:**
- **CAM16-UCS does not predict Brown 1957 best: A2 does.**
- **The learnt models' advantage comes from the luminance-to-chroma balance they learnt from the matching data,** not from a better chromatic geometry.

### Conclusion of E02 and E03, corrected

1. **Method:** unchanged. Learning G works technically and beats a constant metric on held-out studies (C1).
2. **Chromatic geometry:** CAM16-UCS is as good as or better than the learnt models on held-out studies, pooled 1.32 against 1.40, and on Brown 1957's cross-section.
3. **Luminance direction:** the learnt models get the balance between luminance and chromatic thresholds clearly better on Brown 1957, and CAM16-UCS's ellipsoids are too upright against luminance. This bears on thresholds, not on the lightness scale of a picker: in E04 CAM16 lightness gives the most even Munsell value steps after OKLab.
4. **Corrections on top of CAM16-UCS:** none transfers significantly better pooled. Simple corrections help on Wyszecki & Fielder.
