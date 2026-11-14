# E01b: why do our fields predict held-out trials worse than the authors'?

**Exploratory.** Written 14 November 2026, before running. E01 stays recorded as it is: criterion C1 missed. E01b doesn't re-test C1. It looks for the cause of the gap, so that E02 and the 3D model start from the right settings.

## Starting point

From E01 ([results](E01-results.md)):

- On their own fit trials, our models beat the authors' ellipses: A1-5 by 0.0014, A2 by 0.0010 nats per trial.
- On the validation trials, they are worse: A1-5 by 0.0050, A2 by 0.0072.
- Cross-validation chose μ = 10⁻⁴ almost everywhere, on a grid with steps of a factor of 10. 10⁻³ was usually second.
- Our fields come with steeper psychometric slopes than the reference: β 2.06–2.37 against 1.83–2.16.
- The validation trials contain far more small differences than the fit trials. For sub1 the lower quartile is d = 0.61 against 0.84, and the 10 % quantile 0.30 against 0.65 (d in the authors' threshold units). All models predict too few correct answers on the validation trials.

So the models don't lack flexibility. They carry over less well to the validation trials.

## Hypotheses

- **H1, smoothing.** The field is under-smoothed. The coarse μ grid misses a better value between 10⁻⁴ and 10⁻³.
- **H2, psychometric shape.** Our Weibull-type function is slightly wrong in shape. While fitting, the field bends to compensate. That helps on the fit trials and hurts where the validation trials differ, mainly at small d.
- **H3, sampling.** The validation trials cover a different range of d and fixed reference colours. No fit to the fit trials can see that. What is left after H1 and H2 is attributed to this.

## What is run

Models A1-5 and A2, all 8 observers, the same folds, domain, penalty points and seed as E01.

1. **Finer μ grid:** 2.5·10⁻⁵, 5·10⁻⁵, 10⁻⁴, 2·10⁻⁴, 4·10⁻⁴, 8·10⁻⁴. Chosen per observer and model by the same blocked 5-fold cross-validation on the fit trials.
2. **Free-shape psychometric function:**
   P = λ/3 + (1 − λ)(1 − ⅔ exp(−ln 2 · e^f(ln d))).
   f is piecewise linear in ln d, with knots at −1, 0 and 1, f(0) = 0 and four positive slopes. With all slopes equal to β, it is exactly the E01 function. f(0) = 0 keeps d = 1 at 66.7 %, so the scale of G is still defined by the threshold. The reference (the authors' ellipses) is refitted with the same function, so that only the fields differ.
3. Both functions are crossed with both models, each with the fine μ grid.

## What is reported

- **Selected by cross-validation:** validation NLL minus the reference, ± SE over observers, for each model × function. The function itself is also chosen by cross-validation NLL on the fit trials.
- **Diagnostic only, never used to select anything:** validation NLL at every μ of the grid. This shows whether any amount of smoothing would close the gap.
- **Gap by distance:** the per-trial difference from the reference on the validation trials, in bins of the authors' distance d. This shows where the gap sits.

## How the results will be read (decided before running)

- **H1 holds** if the fine grid, chosen by cross-validation, lowers the gap by more than its SE. Smoothing is a **partial cause** if only the diagnostic curve shows a clearly lower gap at a value cross-validation didn't choose. In that case, cross-validation on the fit trials doesn't see the cause, which points to H3.
- **H2 holds** if the free function lowers the gap (ours minus reference, both with the free function) by more than its SE.
- **H3** is the remaining explanation. It is supported if the gap concentrates at small d, where the fit trials are sparse.
- The settings that come out of H1 and H2 (μ grid, psychometric function) go into E02. A result here doesn't change the E01 verdict.

Script: `research/experiments/e01/explore_gap.py`. Results: `research/results/e01b/`.

## Amendment 1 (after run 1, before run 2)

Run 1 followed the plan above. Its results are kept in `research/results/e01b/run1/`. Two findings made a second run necessary. **Run 2 is post hoc:** it was designed after the validation results of run 1 had been seen.

- **The free-shape function as declared is ill-posed.** Its four unbounded slopes ran off to 0 or several hundred. For 4 of 8 observers, the reference or a model fit ended in NaN. Where it ran, the gap was larger than with the E01 function.
- **Smoothing points the opposite way to H1.** With the finer grid, cross-validation chose μ = 2·10⁻⁴ for most observers, and the gap grew (A1-5 +0.0066 ± 0.0018). The diagnostic curve falls steadily towards *weaker* smoothing (A1-5: +0.0030 ± 0.0010 at 2.5·10⁻⁵). The gap is concentrated around threshold (d 0.85–2.2), not at small d.
- **Explanation to be tested:** the cross-validation leaves out whole 4×4 blocks of the plane. It therefore rewards extrapolation into empty regions, which favours smooth fields. The validation trials lie inside the measured region, where detail pays.

Run 2:

1. **Random cross-validation folds.** The same 5-fold cross-validation, but trials are assigned to folds at random rather than by region. μ is still chosen on the fit trials only. The grid is extended downwards: 10⁻⁵, 2.5·10⁻⁵, 5·10⁻⁵, 10⁻⁴, 2·10⁻⁴, 4·10⁻⁴, 8·10⁻⁴.
2. **A minimal free shape ("free2").** Two slopes, one below and one above threshold (knot at ln d = 0), each bounded to [0.5, 8]. Both sides of threshold are well covered by fit trials. The reference is refitted with it too.

Read as before: a variant counts as an improvement if, chosen by cross-validation, it lowers the gap by more than its SE. Because run 2 is post hoc, a positive result is a lead for E02, not evidence.
