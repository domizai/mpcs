# E03: a learnt correction on top of CAM16-UCS

Draft for review, 15 November 2026. Nothing has been run. Brown 1957 has not been used by any experiment; it stays untouched until the joint final test at the end of this protocol.

## Why

In E02-4, the learnt field A2 met C1: it beat a constant G on held-out studies by 3.1 SE. But it didn't beat CAM16-UCS, which was 0.10 better pooled (1.4 SE, not significant). The split between studies is telling:
- A2 is better on the two older studies.
- CAM16-UCS is much better on Wyszecki & Fielder (1.24 vs 1.50).

A2 starts from a constant metric and learns everything from three studies. CAM16-UCS brings knowledge from many other data sets, and it also models adaptation, which differs between the studies. The question for E03: **does a correction learnt from the colour-matching data, applied on top of CAM16-UCS, transfer to held-out studies better than CAM16-UCS alone, and better than A2?**

## Model

    S(u) = log G_CAM(u; viewing) + C(u),    G(u) = exp(S(u))

- **G_CAM** is the CAM16-UCS metric tensor in u. It is computed exactly as in E02-3: viewing conditions from amendment 1, white rule "surround-white", and each ellipsoid's own study conditions.
- **C(u)** is a symmetric 3×3 correction field. C = 0 gives CAM16-UCS exactly.
- **Everything else as in E02:**
  - one free scale per observer
  - lognormal likelihood with one shared σ (amendment 2)
  - MacAdam's ellipses compared with the restriction of G to constant luminance
  - fitting by L-BFGS, with at most 2,000 iterations
  - the smoothness penalty μ acting on C only, at the same points as in E02, so it pulls C towards a constant correction

**Correction families:**

| ID | C(u) | Parameters |
|---|---|---|
| K0 | constant | 6 |
| K1 | polynomial of degree 1 in (x, y) | 18 |
| K2 | polynomial of degree 2 in (x, y) | 36 |
| K3 | thin-plate spline over the training centres | effectively fewer than its size |

**Variants:**
- **xy-only:** C depends on (x, y) only.
- **With luminance term:** C(x, y) + (log₁₀ Y − log₁₀ 12)·S₁, which corrects CAM16-UCS's own luminance dependence.

The full-3D variant is left out. E02-4 showed that it cannot be constrained when Brown & MacAdam is held out, and that it diverges or extrapolates badly there. S₁ is frozen at 0 in that fold, as in E02.

There are no networks: in E02-4 they were clearly worse on held-out studies, by 0.35 and 0.49.

## Choosing μ and the family

E02-4 showed that random cross-validation over ellipsoids rewards flexibility that doesn't transfer to new studies. E03 therefore keeps random 5-fold cross-validation (amendment 1), but chooses with the one-standard-error rule:
- **μ:** for each family and variant, the largest μ whose cross-validation score is within 1 SE of the best score on the grid. The SE is taken over the five folds.
  - Grid: 0, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1, 3.
  - Score: mean squared AID on the held-out ellipsoids, with the training scales.
- **Family and variant:** the simplest whose score at its μ is within 1 SE of the best. The order is K0 < K1 < K2 < K3, and xy-only before luminance term.
- **Where it's chosen:** within each training set, as in E02-4: on all training data, and on each leave-one-study-out training set.

## Validation

As in E02-4, with the same scripts where possible:
- **Leave one study out:** fit on two studies, predict the third, with a free scale per held-out observer.
- **Leave a region out:** the same six blocks, with the choices made on all training data.
- **Comparisons:**
  - CAM16-UCS (C = 0, scales only)
  - A2 with luminance term (the E02-4 result, unchanged)
  - floor ÷ √2

**Success criterion (fixed in advance)**
- **E03-1:** pooled over the three leave-one-study-out folds, the chosen correction's median AID is lower than CAM16-UCS's by more than 2 SE. The SE comes from bootstrapping centres within studies, as in E02-4.
- **Also reported:**
  - the same comparison against A2, and per study
  - the fraction of the gap between CAM16-UCS and floor ÷ √2 that is closed
  - how far C moves G away from CAM16-UCS: the median AID between G and G_CAM over the training centres

Either outcome is useful:
- If the correction helps, it is the better candidate for MPCS: CAM16-UCS's broad knowledge, plus what the matching data add.
- If it doesn't, CAM16-UCS is as good as these data can support, at this level of detail.

## Joint final test on Brown 1957 (replaces E02-5's test)

Run once, after E03 is complete, with three models fitted on all training data:
- CAM16-UCS
- A2 with luminance term (E02-4)
- the correction chosen in E03

**Data:** 22 ellipsoids, the weighted mean of 12 observers, 10° field, with a free scale.

**Measures:** the E02 measures (AID, orientation and size of the constant-luminance cross-section, axis ratio, θ). Viewing conditions for Brown 1957 as in E02-3: surround 8.9 cd/m², white rule "surround-white".

**C2 (from the E02 protocol), per model:** the median orientation error and the median size error lie within the spread between Wyszecki & Fielder's observers: 7.8° and 0.11 in |log size| (E02-1).

**Also reported:**
- Paired differences in median AID between the three models, with bootstrap SE over the 22 centres.
- With 22 centres the power is low, so these are reported, not used as criteria.
- Caveat: Brown 1957 used a 10° field, while the models use CIE 1931 2° coordinates (amendment 1).

**After the final test:** the curvature of the leading model, and a closer look at the luminance term (E02-4 left this open).

## Amendment 1 (15 November 2026, after the E03 results, before any use of Brown 1957)

- **A fourth model in the joint final test, labelled post hoc:** the constant correction K0 with luminance term, fitted on all training data (`research/results/e03/main/models/K0_lum.pt`).
  - It was added after the leave-one-study-out results showed that the simplest corrections transfer best (E03-results.md, "Post hoc").
  - Its Brown 1957 result is reported as exploratory and does not count as a confirmatory test.
- **The pre-specified models and criteria are unchanged:** CAM16-UCS, A2 with luminance term, K3 xy-only; C2 per model.
- **Stated before the test:** Brown 1957 is close to the 1940s training studies (its author is observer WRJB of Brown & MacAdam 1949). A learnt model beating CAM16-UCS on Brown 1957 may reflect that closeness rather than better transfer in general.
