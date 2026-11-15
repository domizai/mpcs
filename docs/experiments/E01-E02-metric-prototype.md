# First experiments: metric prototype (E01, E02)

Milestone 1, step 1.6, second part. Draft for review, 14 November 2026. Answers brief question 10 (the smallest experiment that could show whether the approach works) and specifies the controlled experiment of brief 14.14. Nothing here has been run; the protocol is fixed in advance so that the results can't steer the choices.

## Why two stages

| | E01: Hong 2026, 2D | E02: colour-matching data, 3D |
|---|---|---|
| Question | Does the method work: learning a smooth field G from raw trials, with a correct likelihood, generalising to held-out trials and observers? | Does it carry over to 3D, with sparse and older data, and what does it say about the luminance direction? |
| Data | About 48,000 model-fitting trials from 8 observers, plus about 48,000 separate validation trials | About 180 ellipsoids from 17 observers in three studies, plus 25 MacAdam ellipses |
| Strength | Dense, modern, a published model to compare against | The real 3D question |
| Weakness | One plane, one luminance | Few observers, old instruments, a scaling question |

E01 comes first: if the method fails where the data are best, there is no point in running it on weaker data. E02 follows only if E01 meets its success criteria. Brief 14.14 asks for one dataset; E01 is that experiment, and E02 is the planned next step.

## Common setup

- **Coordinates:** u = (x, y, log₁₀ Y), CIE 1931 2°, normalised to the data range (metric model, section 2).
- **Parametrisation:** G(u) = exp(S(u)), S symmetric. In E01 S is 2×2, the restriction of G to the isoluminant plane.
- **Software:** Python with numpy and scipy. An automatic-differentiation library is needed for the network and for gradient penalties. I propose PyTorch on the CPU in float64; Apple's GPU backend has no float64, and the models are small enough not to need a GPU. This is the one new dependency, to be confirmed at the start of Milestone 3.
- **Optimisation:** L-BFGS for the analytical models (A0–A2). For the network (B): Adam (learning rate 10⁻³, 2,000 steps), then L-BFGS for refinement (brief 14.8).
- **Reproducibility:** each run is described by a YAML configuration covering data version (pool commit, OSF file hashes), split, model, regularisation, optimiser and seed. Results go to `research/results/<run-id>/` with metrics, fitted parameters and plots. Seeds 0–4 for every network configuration (brief 14.12).
- **Regularisation strength** is chosen by cross-validation within the training data, never on the test data.

## E01: Hong 2026, isoluminant plane

**Data.** OSF project k27js, downloaded in Milestone 2. Listed on 14 November 2026 with `research/data-processing/osf_listing.py`: 1,799 files, 9.3 GB in total (C). Almost all of that is fitted model objects, which E01 doesn't need. Needed:

| File (per observer, 8 observers) | Size each | Purpose |
|---|---|---|
| `trial_data_pooled_by_type_subN.csv` | about 1 MB | Trials in model coordinates with correct/incorrect and trial type |
| `Thres_ellipses_subN.csv` | 0.3 MB | Authors' threshold ellipses with bootstraps (comparison) |
| `Calibration and transformation/` | < 0.1 MB | Calibration matrices |
| `Raw experimental data/` (optional) | 152 MB in total | Per-session raw files, to check the pooled files |
| `Noise_ellipses_subN.csv` (optional) | 68 MB | Fine-grid noise ellipses of the authors' model |

So the essential download is about 10 MB, or about 160 MB with the raw sessions. The authors' fitted objects are Python pickle files (`.pkl`). Loading a pickle can execute arbitrary code, so they are not downloaded or opened; their CSV exports are enough.
- Trial-level files: reference and comparison in model coordinates, correct/incorrect, trial type (adaptive or validation).
- Their published threshold ellipses: 7×7 grid, 120 bootstraps.
- Calibration matrices to map model coordinates to linear RGB and XYZ (already checked, C).

**Splits.**
- *Training:* the adaptive and fallback trials (the ones the authors used to fit their own model).
- *Test 1, within observer:* the validation trials (MOCS). The authors kept these out of their own fit, so they form a clean held-out set, including the full range of step sizes.
- *Test 2, across observers:* leave one observer out. Fit shape on 7 observers, fit only the scale and psychometric slope on the eighth observer's training trials, test on that observer's validation trials.
- *Cross-validation for regularisation:* 5 folds within training trials, blocked by reference location (not random trials) so that neighbouring trials don't leak.

**Observation model.**
- P(correct) = λ/3 + (1 − λ)·ψ(d), where ψ(d) = 1 − (2/3)·exp(−(d/α)^β) rises from 1/3 (guessing) to 1.
- α is set so that ψ(1) = 0.667: dP = 1 is the threshold (as decided).
- β (slope) and λ (lapse) are fitted per observer.
- d² = Δᵀ G(m) Δ, with Δ = comparison − reference and m the midpoint. As a check, d is also computed by integrating along the straight line; if the two differ noticeably on the validation trials, the integrated version is used.

**Models.**

| ID | S(u) | Free parameters (per observer, excluding β, λ) |
|---|---|---|
| A0 | constant | 3 |
| A1-2 | polynomial of degree 2 per entry | 18 |
| A1-3 | polynomial of degree 3 per entry | 30 |
| A2 | thin-plate spline per entry, 49 centres on the grid, smoothness penalty | 147 (effectively fewer) |
| B-tanh | MLP 2 → 32 → 32 → 3, tanh | 1,251 |
| B-silu | same, SiLU | 1,251 |

Plus a pooled variant of the best analytical model: a shape shared across observers with per-observer scale. This tests whether observers differ in more than scale.

**Comparisons.**
- *Reference:* the authors' own Wishart-process model (their published threshold ellipses and predictions).
- *Baselines:* the metrics implied by CIELAB, CIEDE2000, OKLab and CAM16-UCS. Each gets only a per-observer scale and its own β and λ fitted.

**Measures.**
1. Negative log-likelihood per trial on the validation trials (main measure), with standard errors over observers.
2. Calibration: predicted vs observed proportion correct in bins of d.
3. Threshold ellipses at the authors' 7×7 grid: orientation error (degrees), log axis-ratio error, log size error. All are compared with the spread of the authors' bootstraps, which is the noise floor.
4. Smoothness: maximum ‖∇S‖ over the plane; number of points with condition number above 50.

**Success criteria (fixed in advance).**
- At least one analytical model (A1 or A2) reaches a validation log-likelihood within 2 standard errors of the authors' model, and its threshold ellipses lie mostly within the authors' bootstrap spread: median orientation error below the bootstrap spread, median size error below 15 %.
- A network is kept only if it beats the best analytical model by more than 2 standard errors on held-out observers.
- The pooled-shape model tells us whether a single shape with per-observer scale suffices. Either outcome is informative, so it is not a success criterion.

If no analytical or network model gets close to the authors' model, the observation model is the first suspect: the psychometric function, or the midpoint versus integrated distance.

**Visualisation (brief 14.14 step 6).** Threshold ellipses of each model over the plane, drawn on the authors' ellipses. Maps of size, orientation and axis ratio. Residuals by region and by observer.

## E02: colour-matching data, 3D

**Data.** Pool commit 9d5c315, with the corrected unit conventions (register, section 4).
- Brown & MacAdam 1949: WRJB and DLM, 75 ellipsoids (PGN rows dropped).
- Wyszecki & Fielder 1971: GF, AR, GW, 84 ellipsoids. Shape only until the factor of 1.28 is resolved: its scale factor is free, without a prior.
- MacAdam 1942: 25 ellipses as a 2D restriction.
- Brown 1957: 23 configurations (weighted average). Final test only.

**Splits.**
- *Leave one study out* among Brown & MacAdam, Wyszecki & Fielder and MacAdam: three folds.
- *Leave a region out:* 6 blocks of chromaticity, each held out once.
- *Final test:* Brown 1957, touched once at the end with the chosen model.

**Observation model.** Covariance of matches = (s_obs · Jᵀ G J)⁻¹, restricted to the plane for MacAdam (metric model, section 4).
- Loss: affine-invariant distance between predicted and measured matrices.
- Wishart likelihood for Wyszecki & Fielder, where the number of matches is known.
- One scale factor per observer. Dark-surround data (Brown & MacAdam) are a separate group with their own scale (as decided).

**Models.**

| ID | S(u) | Free parameters (excluding scales) |
|---|---|---|
| A0 | constant | 6 |
| A1-1 | polynomial of degree 1 per entry | 24 |
| A1-2 | polynomial of degree 2 per entry | 60 |
| A2 | thin-plate spline per entry over the data centres, smoothness penalty | effectively 30–100 |
| B | MLP 3 → 16 → 16 → 6, tanh and SiLU | 438 |

**Comparisons.** As in E01 (CIELAB, CIEDE2000, OKLab, CAM16-UCS, each with free scales). Noise floor:
- the disagreement between WRJB and DLM at shared centres
- the spread across Wyszecki & Fielder's three observers

**Measures.** Affine-invariant distance, orientation error of the constant-luminance cross-section, log axis ratios, log size after scaling, and the angle between the luminance axis of G and the Y direction. All are reported per study and against the noise floor.

**Success criteria (fixed in advance).**
- The best model beats the constant model A0 in leave-one-study-out validation by more than the noise floor. Without that, the data don't support a spatially varying G in 3D.
- On Brown 1957, the best model's median orientation error and size error are within the spread between Wyszecki & Fielder's observers.
- A network is kept only if it beats the best analytical model in leave-one-study-out validation.

**Additional output.** The Riemann curvature of the chosen G over the data domain (metric model, section 8). It is reported, not optimised. It is the first quantitative input for Milestone 4.

## What E01 and E02 won't show

- Whether a space built from G predicts large differences (weights and risks, risk 1). That needs the suprathreshold validation in Milestone 4.
- Anything outside the data domain, near black, or at high luminance.
- How the weights work. They play no role until Milestone 4.

## Effort

Both experiments are small:
- Each E01 fit takes seconds to minutes on a laptop CPU; the networks with 5 seeds take a few minutes per observer.
- E02 is smaller still.
- The work lies in the data pipeline (Milestone 2) and in a careful observation model.

## E02 amendment (15 November 2026, before any E02 fit)

Agreed after E01 and the exploratory follow-up E01b, before any E02 model was fitted. Only the data inventory (counts, luminance ranges) had been looked at.

1. **Choosing μ.** μ is chosen by 5-fold cross-validation over individual ellipsoids, assigned to folds at random, within the training data. E01b showed that folds blocked by region measure extrapolation and over-smooth. Leaving a region out stays as a reported test of extrapolation. It no longer chooses μ.
2. **Luminance level.** G must model how discrimination changes with luminance level. Only Brown & MacAdam vary luminance (1.1–37 cd/m², two observers, dark surround); Wyszecki & Fielder are all at 12 cd/m², MacAdam at 48 cd/m². The main models therefore use

   S(x, y, log Y) = S_xy(x, y) + (log₁₀ Y − log₁₀ Y₀) · S₁,

   where S_xy is the flexible part (A0, A1, A2, B in (x, y)), S₁ is a constant symmetric 3×3 matrix (6 parameters), and Y₀ = 12 cd/m². Variants, chosen between by the same cross-validation:
   - **xy-only:** S₁ = 0.
   - **full 3D:** the protocol's models with S depending on all three coordinates.

   When Brown & MacAdam is held out in leave-one-study-out, S₁ cannot be learned and is fixed at 0. That fold is reported separately.
3. **Defaults.**
   - Brown 1957: the weighted variant.
   - Its 10° field is a caveat of the final test. Since its scale is free, only shape is compared across field sizes.
   - Baselines: illuminant C as the white. The adaptation luminance is the surround luminance where known; for the dark-surround data it is the stimulus luminance.
4. **Luminance-axis measure.** The protocol's "angle between the luminance axis of G and the Y direction" depends on how the axes are scaled. It is replaced by an angle that doesn't: θ = arccos(1/√(Σ₃₃ G₃₃)), with Σ = G⁻¹. In threshold units, θ is the angle between a pure luminance step and the direction perpendicular to the plane of constant luminance. θ = 0 means a luminance step changes nothing else perceptually.

## E02 amendment 2 (15 November 2026, before any fit to real E02 matrices)

Agreed after the recovery check of E02 step 2 (E02-results.md), which used only simulated matrices on the real design.

5. **Noise model.** All studies use the lognormal likelihood: log(Q_data^−½ Q_pred Q_data^−½) is Gaussian with one σ shared by all studies. The loss is therefore the squared affine-invariant distance with equal weight for every ellipsoid entry, as in the protocol's "Loss" line.
   - **Replaces:** the Wishart likelihood for Wyszecki & Fielder.
   - **Why:**
     - Their observers disagree more than sampling noise from about 30 matches would allow, so a Wishart with ν = n − 1 gives that study too much weight. In simulation this raised the recovery error by a third.
     - A separate σ per study is degenerate for flexible fields: a study without shared centres (MacAdam 1942) can be fitted exactly, and its σ goes to 0.
   - **Still reported, as a check:** the equivalent number of matches 2/σ² next to Wyszecki & Fielder's n − 1.
6. **μ grid.** For A2 and B the grid extends up to at least μ = 1, log-spaced. In the recovery check, the best of the values tried was the largest (0.1).

## E02 amendment 3 (15 November 2026, after E02-4, before any use of Brown 1957)

7. **Order of the final test.** The final test on Brown 1957 is deferred until experiment E03 is complete. E03 is a learnt correction on top of CAM16-UCS ([E03-cam16-correction.md](E03-cam16-correction.md)). The test is then run once, jointly, for CAM16-UCS, A2 with luminance term, and the E03 correction.
   - **Why:** Brown 1957 is the only untouched test set. If it were used first, the design of E03 could be influenced by its results.
   - **C2 is unchanged.** Curvature and the check of the luminance term follow the final test.
