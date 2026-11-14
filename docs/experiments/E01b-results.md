# E01b results: looking for the cause of the E01 gap

Run 14 November 2026. Exploratory, protocol and amendment in [E01b-gap-exploration.md](E01b-gap-exploration.md). Run 2 was designed after run 1's validation results had been seen, so it is post hoc. Results: `research/results/e01b/` (run 1 in `run1/`). The E01 verdict is unchanged: C1 missed.

## Summary

- **Our cross-validation over-smooths.** Folds blocked by region reward extrapolation into empty parts of the plane, so they choose too much smoothing. With random folds, cross-validation chooses about half as much (mostly μ = 5·10⁻⁵ instead of 10⁻⁴ to 2·10⁻⁴). A1-5's gap shrinks from +0.0050 to +0.0041 ± 0.0014. As a paired difference over observers: −0.0009 ± 0.0005, better for 5 of 8 observers. That clears the declared threshold (1 SE), but only just.
- **The psychometric function is not the cause.** A free shape makes everything worse, and the fit trials alone already say so. Run 1's version with four slopes was numerically unusable; run 2's minimal two-slope version is worse in every combination.
- **The gap sits at threshold, not at small differences.** It is largest for d between 0.85 and 1.5. At d < 0.35, where the fit trials are sparse, it is almost zero. So the different sampling of the validation trials, in the form we suspected, doesn't explain it either.
- **Even the best smoothing doesn't close it.** At the smallest μ tested (10⁻⁵), A1-5 is +0.0023 ± 0.0008 behind the reference. That μ was chosen with knowledge of the validation results, so it's a lower bound of what smoothing can achieve, not a result.
- **The rest is in the fields themselves.** The authors' field describes the ellipses near threshold slightly better than our polynomial and spline. Likely reasons are their Wishart-process prior and their observer model, which is fitted together with the field and models noise in reference and comparison. We don't pursue this further.

## Results

Validation NLL minus the reference (authors' ellipses), mean ± SE over 8 observers. μ chosen by cross-validation on the fit trials.

| Model | Psychometric function | Folds | Gap | Chosen μ (typical) |
|---|---|---|---|---|
| A1-5 | E01 (Weibull type) | E01: blocked, coarse grid | +0.0050 ± 0.0015 | 10⁻⁴ |
| A1-5 | E01 | blocked, fine grid | +0.0066 ± 0.0018 | 2·10⁻⁴ |
| **A1-5** | **E01** | **random, fine grid** | **+0.0041 ± 0.0014** | **5·10⁻⁵** |
| A1-5 | two slopes | blocked | +0.0078 ± 0.0026 | 2·10⁻⁴ |
| A1-5 | two slopes | random | +0.0065 ± 0.0031 | 5·10⁻⁵ |
| A2 | E01 | E01: blocked, coarse grid | +0.0072 ± 0.0016 | 10⁻⁴ |
| A2 | E01 | blocked, fine grid | +0.0086 ± 0.0019 | 2·10⁻⁴ |
| A2 | E01 | random, fine grid | +0.0060 ± 0.0015 | 10⁻⁴ |
| A2 | two slopes | blocked | +0.0099 ± 0.0032 | 2·10⁻⁴ |
| A2 | two slopes | random | +0.0066 ± 0.0029 | 10⁻⁴ |

**Diagnostic only** (validation results at every μ, not used to choose anything). A1-5 with the E01 function:

| μ | 10⁻⁵ | 2.5·10⁻⁵ | 5·10⁻⁵ | 10⁻⁴ | 2·10⁻⁴ | 4·10⁻⁴ | 8·10⁻⁴ |
|---|---|---|---|---|---|---|---|
| Gap | +0.0023 | +0.0030 | +0.0036 | +0.0050 | +0.0079 | +0.0128 | +0.0199 |

With random folds, the cross-validation curve on the fit trials is almost flat between 10⁻⁵ and 10⁻⁴ (0.4954 to 0.4944). The fit trials can hardly tell these values apart, while the validation trials still prefer the smallest. With blocked folds, μ = 10⁻⁵ is clearly worse (0.5470), because the polynomial swings out in empty parts of the plane.

**Where the gap sits** (A1-5, E01 function, random folds; pooled over observers; d = the authors' distance):

| d | < 0.35 | 0.35–0.6 | 0.6–0.85 | 0.85–1.1 | 1.1–1.5 | 1.5–2.2 | > 2.2 |
|---|---|---|---|---|---|---|---|
| Gap | +0.0001 | +0.0021 | +0.0040 | +0.0068 | +0.0070 | +0.0050 | +0.0034 |

## Reading against the hypotheses

| Hypothesis | Result |
|---|---|
| H1: too little smoothing | **Rejected; the opposite holds.** The fields were smoothed too much, because blocked folds measure extrapolation. Random folds help a little. |
| H2: wrong psychometric shape | **Rejected.** A free shape is worse on the fit trials and on the validation trials. |
| H3: different sampling, gap at small d | **Not supported.** The gap sits at threshold, not at small d. |

## Consequences for E02 and the 3D model

1. **Choose μ with random folds.** They measure what the colour space needs inside the measured region. Extrapolation beyond the data is a separate question. Check it separately (for instance with blocked folds as a diagnostic), not mixed into the choice of μ.
2. **Extend the μ grid downwards** (10⁻⁵ to 4·10⁻⁴). On the fit trials, the optimum lies at the lower end of the old grid.
3. **Keep the E01 psychometric function.** A free shape brings nothing.
4. **Record a remaining gap of about 0.004 nats per trial** against the authors' model as a known limitation of smooth, interpretable fields. It corresponds to a few per cent in ellipse size and is small next to the differences between colour spaces (CIEDE2000 +0.016, CIELAB +0.053).

## Reproduce

From the repository root:

```bash
uv run --group research python -I research/experiments/e01/explore_gap.py
```

About 25 minutes with 8 processes. `--summary-only` rebuilds `summary.txt` from the saved results.
