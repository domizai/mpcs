# E02 results: colour-matching data, 3D

> **Correction, 17 November 2026.** Every CAM16-UCS result in this document was computed with a scale error (stimuli evaluated 100 times too bright) and is superseded by the section "Corrected results (17 November 2026)" at the end; see also [M4-1](M4-1-base-check.md). Results of the learnt models that don't use CAM16 (A0, A2) are not affected.

Protocol: [E01-E02-metric-prototype.md](E01-E02-metric-prototype.md), including the E02 amendment of 15 November 2026. Results: `research/results/e02/`.

## Step 1: data and noise floors (15 November 2026)

No model has been fitted. Script: `research/experiments/e02/data_check.py`; output in `data_check.txt` and `figures/e02_coverage.png`.

### Data

| Study | Records | Centres | Observers | Luminance | Role |
|---|---|---|---|---|---|
| MacAdam 1942 | 25 (2D) | 25 | PGN | 48 cd/m² | training |
| Brown & MacAdam 1949 | 75 | 38 | WRJB, DLM | 1.1–37 cd/m², dark surround | training |
| Wyszecki & Fielder 1971 | 84 | 28 | GF, AR, GW | 12 cd/m² | training, shape only |
| Brown 1957 | 22 | 22 | mean of 12 | 10–22 cd/m², 10° field | final test |

Brown 1957 uses the weighted variant at 10°. Centre 13 at 2° is left out.

### Noise floors

How much two observers of the same study disagree at shared centres, after one free scale per pair of observers. Median with interquartile range in brackets. Orientation is only counted where the cross-section's axis ratio exceeds 1.15.

| Measure | Brown & MacAdam (WRJB vs DLM, 37 centres) | Wyszecki & Fielder (3 pairs, 28 centres each) |
|---|---|---|
| Affine-invariant distance | 1.12 [0.97, 1.30] | 1.30 [1.06, 1.58] |
| Orientation of the constant-luminance cross-section | 11.5° [6.1, 15.9] | 7.8° [2.9, 16.4] |
| \|log axis ratio\| of the cross-section | 0.17 [0.09, 0.34] | 0.25 [0.12, 0.36] |
| \|log size\| | 0.12 [0.09, 0.19] | 0.11 [0.06, 0.21] |
| Difference in luminance angle θ | 10.2° [3.8, 14.1] | 9.2° [4.1, 18.4] |

**Reading:**
- Within a study, observers agree closely in overall scale: the fitted scale ratios lie between 0.98 and 1.11.
- In shape, they disagree considerably. An affine-invariant distance of 1.1–1.3 means axis lengths typically differ by 30–50 % in some direction. Orientations differ by about 10°.
- These floors bound what any model of a "standard observer" can reach on held-out observers or studies.

### The luminance direction

- **The ellipsoids are tilted.** The median luminance angle θ is 16° (Brown & MacAdam) and 21° (Wyszecki & Fielder). A pure luminance step is not perceptually perpendicular to the plane of constant luminance. The difference between observers is about 10°, so part of the tilt is real, and G needs its off-diagonal luminance terms.
- **Weber's law holds for the luminance axis.** The luminance step in log Y doesn't change with luminance level for either Brown & MacAdam observer (×1.02 and ×0.98 per tenfold luminance).
- **Chromatic ellipses shrink with luminance for WRJB only:** the mean radius of the cross-section is 0.76× per tenfold luminance (r = −0.32). For DLM it's 0.99×. The luminance term S₁ of the amendment is meant to capture this.

### Criterion C1, made precise before fitting

The protocol says the best model must beat A0 in leave-one-study-out validation "by more than the noise floor". Read literally, that would require an improvement larger than the floor itself (an affine-invariant distance of about 1.1), which no model could show. The intended reading is set here, before any fit:

- **C1:** in leave-one-study-out, the best model's median affine-invariant distance is lower than A0's by more than 2 standard errors (bootstrap over centres).
- **Also reported:** what fraction of the gap between A0 and the noise floor the model closes.

## Step 2: model code and recovery check (15 November 2026)

No real matrix has been fitted. Code: `research/src/mpcs_research/metric/ellipsoids.py`; the field models in `fields.py` now also produce 3×3 matrices from two or three input coordinates, with unchanged E01 behaviour (all E01 tests pass). Tests: `research/tests/test_ellipsoids.py` (112 tests in total pass). Script: `research/experiments/e02/recovery.py`; output in `research/results/e02/recovery.txt`.

### What the code does

- **Field:** S(u) = S_xy(z) + (log₁₀ Y − log₁₀ 12)·S₁, G = exp(S), with the three variants of the amendment (xy-only, with luminance term, full 3D) and the families A0, A1, A2 (thin-plate spline over the measurement centres) and B.
- **Prediction:** exp(s_g)·G(u) per ellipsoid, restricted to the plane of constant luminance for MacAdam's 2D ellipses. One log scale s_g per observer; the scales are centred, since the overall size of G and the observer scales can't be told apart.
- **Likelihoods,** both functions of M = Q_data^−½ Q_pred Q_data^−½:
  - *lognormal:* log M is Gaussian with scale σ, so the loss is the squared affine-invariant distance divided by 2σ².
  - *Wishart:* the measured covariance is a Wishart sample with ν degrees of freedom, ν = n − 1 (n matches known) or ν free. For large ν it tends to the lognormal model with σ² = 2/ν.

  The Wishart form is checked against the textbook density in the tests.
- **Smoothness penalty:** on the field only, at grid points inside the convex hull of the measured chromaticities (in 3D at five luminance levels). S₁ is not penalised. S₁ can be frozen at 0 for the fold in which Brown & MacAdam is held out.
- **Evaluation:** the E02 shape measures per ellipsoid, with each observer's scale fitted in closed form on the ellipsoids being evaluated, so that held-out observers and studies get their free scale.

### Recovery check

The 184 training ellipsoids keep their centres, dimensions, observers and match counts. Their matrices are replaced by draws from a known field:
- A1-2 with luminance term
- S₁ taken from the Brown & MacAdam trend (chromatic radius ×0.76 per decade)
- noise of σ = 0.32 per entry, about the observed noise floor

The fitted G is compared with the true one at the training centres.

**Part 1: model families, one simulated data set.** Median and 90th percentile of the affine-invariant distance to the truth.

| Model | Per-study σ, W&F Wishart (protocol) | One shared σ |
|---|---|---|
| A0 | 0.30 / 0.78 | 0.30 / 0.79 |
| A1-1 | 0.15 / 0.39 | 0.16 / 0.31 |
| A1-2 (the true family) | 0.13 / 0.29 | 0.11 / 0.26 |
| A1-2 xy-only | 0.16 / 0.48 | 0.18 / 0.50 |
| A1-2 full 3D | 0.13 / 0.56 | 0.14 / 0.51 |
| A2, μ = 0.001 | 0.44 / 0.72, σ_MacAdam → 0.02 | 0.35 / 0.67 |
| A2, μ = 0.1 | 0.23 / 0.40 | 0.22 / 0.43 |
| B, μ = 0.001 | 0.58 / 0.93, σ_MacAdam → 0.00 | 0.33 / 0.62 |
| B, μ = 0.1 | 0.20 / 0.36 | 0.20 / 0.38 |

**Part 2: likelihood for Wyszecki & Fielder,** A1-2, five simulated data sets. "Overdispersed" adds observer-specific shape noise to their matrices (σ 0.35). That is what the E02-1 floors suggest: their observers disagree with σ ≈ 0.37 per entry, while sampling noise from about 30 matches accounts for only √(2/29) ≈ 0.26.

| Noise setting | Matched: median AID | Overdispersed: median AID |
|---|---|---|
| Per-study σ, W&F Wishart ν = n − 1 (protocol) | 0.124 ± 0.003 | 0.204 ± 0.018 |
| Per-study σ, W&F Wishart ν free | 0.124 ± 0.003 | 0.190 ± 0.009 |
| Per-study σ, W&F lognormal | 0.132 ± 0.006 | 0.150 ± 0.005 |
| One shared σ for all studies | 0.133 ± 0.007 | 0.152 ± 0.005 |

**Reading:**
- **The code recovers a known field.** The true family reaches a median error of 0.11–0.13 with one data set. Fits from the true parameters and from the default start reach the same optimum, and the error halves with four times the data, so what remains is estimation noise.
- **A free σ per study breaks flexible models.** A2 and B with small μ fit MacAdam's 25 ellipses exactly, because no other study has data at those centres; σ_MacAdam goes to 0 and the likelihood to −∞. A shared σ removes this.
- **The protocol's Wishart likelihood for Wyszecki & Fielder is fragile.** It is marginally better only if their matrices are pure sampling noise (0.124 vs 0.133, about 1 SE). With the observer scatter the floors show, it gives this study too much weight and the error rises by a third (0.204 vs 0.152). Freeing ν helps only partly. Caveat: the simulated extra scatter has the lognormal form, which favours the lognormal likelihood.
- **S₁ is learnt from Brown & MacAdam alone.** Its entries come out within about ±0.2 of the truth: a radius factor of 0.76 per decade is recovered as somewhere between 0.69 and 0.84.
- **Full 3D overfits the luminance direction.** Its 90th percentile is about twice that of the luminance-term variant, because only one study varies luminance.
- **For A2 and B,** μ = 0.1 was the best of the three values tried. The μ grid for E02-4 should extend further up.

**Decision:** one shared σ for all studies, lognormal likelihood (protocol, E02 amendment 2).

## Step 3: baselines (15 November 2026)

No model has been fitted. Code: `research/src/mpcs_research/metric/baseline_metrics.py` (tests in `research/tests/test_baseline_metrics.py`, 124 tests in total pass). Script: `research/experiments/e02/baselines.py`; output in `research/results/e02/baselines.txt`. Brown 1957 is not used.

### Method

- **Metric tensors.** Each baseline gives a local metric in u at every ellipsoid centre:
  - CIELAB, OKLab and CAM16-UCS: G = JᵀJ, with J the derivative of the space's coordinates with respect to u.
  - CIEDE2000: G = J_Labᵀ H J_Lab, where H is the quadratic form that ΔE00² takes for small differences.

  The tests check that these tensors reproduce each space's own distances for small steps to within 0.2 %.
- **Scaling.** Each observer gets one free scale, as for the models.
- **Viewing conditions** (amendment 1):
  - illuminant C chromaticity
  - adapting luminance = surround luminance from the register (MacAdam 24, Wyszecki & Fielder 6 cd/m²), and the stimulus luminance for Brown & MacAdam's dark surround
  - OKLab gets XYZ adapted from C to D65 (CAT02)
- **The white's luminance,** which the amendment left open:
  - *Main rule:* the white surround is the white. For the dark surround, the stimulus is the white.
  - *Sensitivity check:* CAM16's grey-world convention, white = 5 × adapting luminance.

  Only CIEDE2000 and CAM16-UCS depend on this choice; CIELAB and OKLab shapes don't.

### Results, main rule (median per study)

| Baseline | Study | AID | Orientation | \|log axis ratio\| | \|log size\| | \|Δθ\| |
|---|---|---|---|---|---|---|
| CIELAB | MacAdam | 1.68 | 29.5° | 0.30 | 0.08 | |
| | Brown & MacAdam | 2.05 | 16.9° | 0.24 | 0.18 | 23.1° |
| | Wyszecki & Fielder | 1.65 | 19.5° | 0.30 | 0.17 | 13.6° |
| CIEDE2000 | MacAdam | 1.73 | 23.8° | 0.43 | 0.25 | |
| | Brown & MacAdam | 1.70 | 13.0° | 0.49 | 0.17 | 6.1° |
| | Wyszecki & Fielder | 1.41 | 11.3° | 0.36 | 0.12 | 7.0° |
| OKLab | MacAdam | 1.26 | 20.3° | 0.24 | 0.16 | |
| | Brown & MacAdam | 1.63 | 15.0° | 0.20 | 0.17 | 7.5° |
| | Wyszecki & Fielder | 2.11 | 15.8° | 0.22 | 0.14 | 8.2° |
| CAM16-UCS | MacAdam | 1.16 | 13.3° | 0.37 | 0.16 | |
| | Brown & MacAdam | 1.53 | 9.7° | 0.27 | 0.14 | 7.9° |
| | Wyszecki & Fielder | 1.24 | 10.8° | 0.30 | 0.12 | 11.9° |
| *Floor (observer vs observer)* | Brown & MacAdam | 1.12 | 11.5° | 0.17 | 0.12 | 10.2° |
| | Wyszecki & Fielder | 1.30 | 7.8° | 0.25 | 0.11 | 9.2° |

Luminance angle θ, median: data 15.7° (Brown & MacAdam) and 20.8° (Wyszecki & Fielder). The baselines give:

| Baseline | Brown & MacAdam | Wyszecki & Fielder |
|---|---|---|
| CIELAB | 37.5° | 27.8° |
| CIEDE2000 | 15.0° | 14.6° |
| OKLab | 15.9° | 10.7° |
| CAM16-UCS | 7.8° | 7.4° |

### Reading

- **The floor for a prediction is lower than the table suggests.**
  - The floors compare two observers, each with their own scatter. A prediction compared with one observer carries only that observer's scatter.
  - If observers scatter independently around a common geometry, a perfect "standard observer" would reach about the floor divided by √2: AID ≈ 0.8 for Brown & MacAdam and 0.9 for Wyszecki & Fielder.
  - Read against this, no baseline is near the floor in any study.
- **CAM16-UCS is the strongest baseline:** lowest affine-invariant distance in all three studies (1.16, 1.53, 1.24) and the best orientation. Its luminance angle is too small, though: 8° against 16–21°.
- **CIELAB is the weakest.** Orientation errors reach 30° on MacAdam, and its luminance angle is about twice the measured one. CIEDE2000 corrects the luminance angle and the orientation, but distorts axis ratios.
- **OKLab is inconsistent:** second best on MacAdam, worst on Wyszecki & Fielder (2.11).
- **Brown & MacAdam is the hardest study for every baseline,** with dark surround and varying luminance.
- **The white-luminance rule hardly matters.** Under the grey-world rule, CIEDE2000 improves by up to 0.18 and CAM16-UCS gets worse by 0.21 on Brown & MacAdam; nothing else changes by more than 0.05. One ranking changes: on Brown & MacAdam under the grey-world rule, CAM16-UCS (1.74) falls behind CIEDE2000 (1.52) and OKLab (1.63). Its weakness with dark-surround data depends on how the white is set.
- **For E02-4:**
  - The models will be compared with CAM16-UCS as the strongest baseline.
  - The floor ÷ √2 estimate is reported next to the observer-pair floors, so that the fraction of the gap a model closes (criterion C1) has a sensible endpoint.

## Step 4: main run

### Plan, fixed before running (15 November 2026)

Before writing this, only single training fits had been timed; no held-out score had been computed. Configuration: `research/experiments/e02/config.yaml`.

**Common to every fit**
- Lognormal likelihood with one shared σ (amendment 2). One free scale per observer.
- Each model starts from the A0 fit on the same training data.
- L-BFGS with at most 2,000 iterations. Networks first get 2,000 Adam steps at learning rate 10⁻³ (protocol).

**Models.** Each non-constant model is fitted in the three variants: xy-only, with luminance term, and full 3D.

| ID | Field | Notes |
|---|---|---|
| A0 | constant | The comparison model for C1, with no S₁: the protocol's 6 parameters. Also reported: A0 with luminance term. |
| A1-1, A1-2 | polynomial of degree 1, 2 | |
| A2 | thin-plate spline | Centres at the distinct training centres. |
| B-tanh, B-silu | MLP, two hidden layers of 16 | Seed 0 in cross-validation; seeds 0–4 in the final fits, with the mean over seeds reported. |

**Data sets and splits.** There are four training sets: all training studies ("all"), and the three leave-one-study-out training sets.
- **Choosing μ:** within each training set, random 5-fold cross-validation over ellipsoids (amendment 1).
  - Grid: 0, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1, 3.
  - Score: mean squared affine-invariant distance on the held-out ellipsoids, with the observer scales from the training fit.
  - For each model and variant, μ\* is the grid value with the lowest score.
  - For each model, the variant with the lowest score at its μ\* is chosen within that training set.
- **Leave one study out:**
  - Fit on two studies, predict the third, with a free scale per held-out observer.
  - S₁ is frozen at 0 when Brown & MacAdam is held out.
  - Full 3D is reported in that fold, but it can't learn anything about the luminance direction there.
- **Leave a region out:**
  - Six blocks with equal numbers of distinct training centres, formed by hue angle around illuminant C. Each is held out once.
  - μ\* and the variant are those chosen on "all". There is no nested cross-validation, because this split doesn't choose anything.
  - Held-out ellipsoids are scored with the observer scales from the training fit.
  - Networks use seed 0 only.

**Decision rules**
- **Best analytical model:** of A1-1, A1-2 and A2, each in its chosen variant, the one with the lowest cross-validation score on "all".
- **C1:** pooled over the three leave-one-study-out folds, the best analytical model's median affine-invariant distance is lower than A0's by more than 2 SE.
  - The SE comes from 2,000 bootstrap resamples of centres within each study; all ellipsoids of a resampled centre are kept together.
  - Also reported: the same comparison per study, against A0 with luminance term, and against CAM16-UCS. Also reported: the fraction of the gap between A0 and floor ÷ √2 that the model closes, per study.
- **Networks:** kept only if the better one beats the best analytical model in the same pooled comparison by more than 2 SE.
- **Brown 1957** is not touched; that is step 5.

**Implementation notes, added while the main run was running:**
- **Smoke test.** The pipeline was first run with truncated settings (two μ values, 100 L-BFGS iterations, 50 Adam steps) to check that it runs end to end. Its numbers are not results, and nothing in the plan was changed after seeing them.
- **Overflowing predictions.** The smoke test showed that a model can extrapolate so far that exp(S) overflows: full 3D trained without Brown & MacAdam, evaluated at 1 cd/m². Such a prediction now counts as AID = ∞, the worst value in every median, and the number of overflows is reported. Before this change the job crashed.
- **Rerun after a failure-handling fix.** The first full run (kept in `research/results/e02/main_run1_failures/`) had two kinds of failure, both in the fold where Brown & MacAdam is held out, where only two luminance levels remain:
  - Fits of A1-1 full 3D diverged during training: 5 jobs, 4 of them cross-validation folds that were then silently left out of the score.
  - One B-silu full 3D seed made predictions so extreme that an observer's closed-form scale became NaN, which turned medians into NaN.

  Both now count as the worst outcome, as decided for overflow. A diverged fit scores AID = ∞, and a cross-validation fold that diverges rules its μ out. For networks, a seed scoring ∞ makes the mean over seeds ∞ for that ellipsoid. Nothing else changed. The fits are deterministic, so all other jobs reproduce exactly. Selection and decision rules are as planned.

### Results (15 November 2026)

Run time 27 minutes on 16 processes; output in `research/results/e02/main/` (`summary.txt`, `summary.json`; fitted models on all training data in `models/`). Five fits diverged, all A1-1 full 3D in the fold without Brown & MacAdam, and count as AID = ∞.

**Cross-validation** (random folds on all training data; mean squared AID on held-out ellipsoids at μ\*):

| Model | xy-only | with luminance term | full 3D |
|---|---|---|---|
| A0 | **2.82** | 2.86 | |
| A1-1 | 1.85 | 1.77 | **1.77** |
| A1-2 | 1.59 | 1.52 | **1.49** |
| A2 | 1.30 | **1.27** | 1.35 |
| B-tanh | 1.43 | 1.53 | **1.28** |
| B-silu | 1.44 | 1.32 | **1.08** |

Bold: chosen variant. μ\* lies between 0.003 and 0.1 for all models; none sits at the edge of the grid except A0.

**Leave one study out** (median AID on the held-out study, free scale per held-out observer):

| Model | B&M | MacAdam | W&F | Pooled |
|---|---|---|---|---|
| A0 | 1.55 | 1.41 | 1.58 | 1.56 |
| A1-2, luminance term | 1.50 | **0.93** | 1.58 | 1.47 |
| A1-2, full 3D | 3.07 | 0.94 | 1.57 | 1.73 |
| A2, luminance term | 1.38 | 0.97 | 1.50 | 1.40 |
| A2, full 3D | **1.35** | 1.05 | 1.46 | 1.35 |
| B-silu, xy-only | 1.39 | 1.17 | 1.59 | 1.47 |
| B-silu, full 3D | 2.61 | 1.39 | 1.48 | 1.74 |
| B-tanh, full 3D | 1.90 | 1.51 | 1.97 | 1.89 |
| CAM16-UCS | 1.53 | 1.16 | **1.24** | 1.30 |
| Floor ÷ √2 | 0.79 | – | 0.92 | |

All configurations are in `summary.txt`.

**Decision rules**
- **Best analytical model:** A2 with luminance term (lowest cross-validation score of A1-1, A1-2, A2). It is also chosen in all three folds.
- **C1 met.** In leave-one-study-out validation, A2 beats A0 by 0.164 ± 0.052 in median AID (3.1 SE). Against A0 with luminance term the margin is 0.190 ± 0.055 (3.4 SE). A2 closes 23 % of the gap between A0 and floor ÷ √2 for Brown & MacAdam, and 12 % for Wyszecki & Fielder.
- **Networks not kept.** Both are clearly worse than A2 on held-out studies: B-tanh by 0.49 ± 0.06, B-silu by 0.35 ± 0.06.

**Reading**
- **A spatially varying G learnt from the data transfers to new studies better than a constant one, but only modestly.** It closes about a fifth of the way to what observer disagreement allows.
- **The learnt model does not beat CAM16-UCS.** Pooled, A2 is behind by 0.10 ± 0.07 (1.4 SE, not significant either way). The comparison splits by study:
  - A2 is better on MacAdam (0.97 vs 1.16) and on Brown & MacAdam (1.38 vs 1.53).
  - CAM16-UCS is much better on Wyszecki & Fielder (1.24 vs 1.50). A model trained on the two older studies does not carry over to Wyszecki & Fielder's observers as well as CAM16-UCS does.
- **Random cross-validation favours flexibility that does not transfer.**
  - The networks and the full-3D variants have the best cross-validation scores; B-silu full 3D is best of all at 1.08. Yet they fail across studies.
  - Full 3D breaks down when Brown & MacAdam is held out (A1-2: 3.07; A1-1 diverges). Without that study, the luminance direction is unconstrained.
  - The luminance-term variant, chosen for A2, is the robust one.
  - Random folds measure interpolation between ellipsoids of the same observers. They cannot see what changes between studies.
- **On the networks:** with this much data, they don't look promising, so tuning their hyperparameters is not warranted at this stage.
- **Leave a region out** (extrapolating to unseen chromaticities within the same observers):
  - Structure helps much more here: A2 full 3D 1.11, A2 with luminance term 1.28, A0 1.59.
  - The models learn real spatial structure. The weak point is the difference between studies and observers.
- **The luminance term** (A2 on all training data), per decade of luminance: S₁ diagonal +1.00 and +0.68 in x and y, +0.26 for log Y.
  - Chromatic thresholds would shrink to about 0.61 and 0.71 per decade, and the luminance threshold to 0.88.
  - This is steeper than the raw trends of step 1 (WRJB 0.76, DLM 0.99, Weber for luminance). S₁ is conditional on the chromatic field, and the Brown & MacAdam centres at different luminances also lie at different chromaticities, so the two are partly confounded.
  - To be examined in step 5 before it is relied on.
- **Fit to the training data:** A2 reaches σ = 0.34, about the size of observer disagreement (0.32–0.37). A more flexible model could only fit the noise.

## Step 5: final test

By amendment 3, the final test on Brown 1957 was run jointly with E03. Results and the conclusion of E02 and E03: [E03-results.md](E03-results.md), "Joint final test on Brown 1957".

## Corrected results (17 November 2026)

Rerun after fixing the CAM16-UCS scale error (see [M4-1](M4-1-base-check.md)). The sections on CAM16-UCS above are superseded by this one. All other numbers are unchanged. The earlier output is kept in `research/results/e02/cam16_scale_error/`.

### Step 3, corrected: CAM16-UCS against the ellipsoids

| White rule | Study | AID | Orientation | \|log axis ratio\| | \|log size\| | \|Δθ\| |
|---|---|---|---|---|---|---|
| surround-white (main) | MacAdam | 1.11 | 10.8° | 0.40 | 0.14 | |
| | Brown & MacAdam | 1.26 | 8.6° | 0.25 | 0.13 | 6.7° |
| | Wyszecki & Fielder | 1.45 | 9.6° | 0.28 | 0.11 | 9.4° |
| grey-world | MacAdam | 1.03 | 9.1° | 0.34 | 0.12 | |
| | Brown & MacAdam | 1.21 | 8.9° | 0.23 | 0.13 | 6.8° |
| | Wyszecki & Fielder | 1.36 | 10.9° | 0.29 | 0.12 | 9.7° |

Luminance angle θ of corrected CAM16-UCS (median): 11.0° (Brown & MacAdam) and 9.5° (Wyszecki & Fielder), against 15.7° and 20.8° in the data.

**Changed readings:**
- **CAM16-UCS is the strongest baseline on MacAdam and Brown & MacAdam.** On Wyszecki & Fielder, CIEDE2000 is slightly better (1.41 against 1.45).
- **Its orientation errors are 9–11°,** close to the spread between observers (7.8–11.5°).
- **Its ellipsoids are still too upright against luminance,** but less than reported before.
- **The white rule matters more than reported:** grey-world improves CAM16-UCS on all three studies, by 0.05–0.09.

### Step 4, corrected: CAM16-UCS in leave-one-study-out

| | B&M | MacAdam | W&F | Pooled |
|---|---|---|---|---|
| A2 with luminance term | 1.38 | **0.97** | 1.50 | 1.40 |
| CAM16-UCS (corrected) | **1.26** | 1.11 | **1.45** | **1.32** |

- **A2 against CAM16-UCS:** −0.079 ± 0.059 (−1.3 SE), not significant, as before. C1 is unaffected.
- **The split by study has changed.** CAM16-UCS is now better on Brown & MacAdam and slightly better on Wyszecki & Fielder; A2 is better on MacAdam.
- **Withdrawn:** the earlier reading that "a model trained on the two older studies does not carry over to Wyszecki & Fielder as well as CAM16-UCS does". The corrected difference there is 0.05.
