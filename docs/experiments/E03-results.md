# E03 results: a learnt correction on top of CAM16-UCS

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
