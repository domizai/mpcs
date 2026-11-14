# Learning the local metric G

Milestone 1, step 1.5. Draft for review, 14 November 2026. Answers brief question 6 (how can the local perceptual metric be learned) and the 2D/3D part of question 3. The coordinate transformation (question 7) is only touched on at the end. Builds on the [dataset register](../datasets/register.md) and the [colorimetric reference](colorimetric-reference.md).

## Summary

- G(c; a) is a symmetric positive-definite 3×3 field over stimuli c (CIE 1931 XYZ, cd/m²) under an adaptation state a. The first prototype is restricted to the reference condition and to data that can be carried over to it.
- The model's input coordinates are (x, y, log Y). In these coordinates the measured ellipsoids vary least across colour space and are best conditioned (section 2). This is a parametrisation choice, not a perceptual assumption: G is a tensor and transforms exactly.
- G is parametrised through its matrix logarithm, G(c) = exp(S(c)). This keeps G positive definite and makes multiplicative errors and smoothness penalties natural.
- Each type of data gets its own observation model: a Wishart likelihood for matching scatter, a psychometric likelihood for raw trials, a log-scale loss for adjustment steps. Each dataset and observer gets its own scale factor.
- Model families are compared in order of complexity: constant G, low-order polynomial, smooth interpolation, small neural network. A more complex model is kept only if it predicts held-out data better.

## 1. What G is, and what fixes its scale

dP² = dcᵀ G(c) dc gives the perceptual size of a small step dc at stimulus c. In practice G must carry two further dependencies:

- **Adaptation state a:** white, adapting luminance, surround. For the first prototype a is fixed to the reference condition. Datasets from other conditions enter through the adaptation map described in the colorimetric reference, or as covariates.
- **Scale:** dP = 1 must mean something. Matching scatter, thresholds and adjustment steps differ in size by unknown factors (register, section 1). Proposal: dP = 1 is defined as the 66.7 % threshold of the oddity task in Hong 2026, the only modern forced-choice data. Every other dataset d gets a free factor s_d, so its measurements are compared with s_d·G. Since Hong only covers one plane, this anchors the scale but not the shape outside that plane.

## 2. Input coordinates

G is a tensor. Under an exact change of coordinates u = f(c) it transforms as G_u = K⁻ᵀ G_c K⁻¹ with K = ∂u/∂c, and every prediction stays the same. The choice of coordinates still matters in practice:

- A smoothness penalty prefers fields that are simple *in the chosen coordinates*.
- Low-order models can only represent variation that is simple in those coordinates.
- Numerical conditioning depends on them.

We measured this on the three 3D datasets (`research/data-processing/domain_uniformity.py`, C). For each observer, the table gives the 90th/10th percentile ratio of the threshold lengths across centres, for the smallest, middle and largest axis; 1 would mean perfectly uniform. It also gives the median condition number of G.

| Coordinates | Brown & MacAdam (WRJB, DLM) | Brown 1957 | Wyszecki & Fielder (3 obs.) | Condition number |
|---|---|---|---|---|
| (x, y, l), l = 0.2 log₁₀ Y | 1.6–2.3 | 1.6–2.4 | 1.6–2.7 | 5–9 |
| XYZ, linear | 4.4–6.1 | 1.8–3.3 | 1.7–2.5 | 42–157 |
| approximate cone space LMS, linear | 4.0–8.6 | 1.9–2.8 | 1.5–3.5 | 107–356 |
| log LMS | 2.0–3.1 | 1.9–5.0 | 2.2–3.7 | 130–450 |
| MacLeod–Boynton-like + log luminance | 2.0–6.5 | 1.6–5.8 | 1.5–3.3 | 25–143 |

**Reading:**
- With log luminance, the strong luminance dependence in Brown & MacAdam (1.1–37 cd/m²) largely disappears. That is consistent with roughly Weber-like behaviour in that range.
- Cone-based coordinates are badly conditioned because L and M signals are strongly correlated.
- Condition numbers depend on how the axes are scaled against each other. The low values in (x, y, l) partly reflect the conventional factor 0.2 in l, so they compare conditioning between domains only roughly. The spread ratios are less sensitive to this.
- Even in the best coordinates, threshold lengths still vary by a factor of about 2 between centres. That is the real spatial variation the model has to learn.

**Decision for the prototype:** u = (x, y, log₁₀ Y), normalised to the data range. Known weak points:
- xy is undefined at black, and log Y diverges there. The data reach down to 1 cd/m², so this doesn't affect the fit, but the model's domain must stop above black. Behaviour near black is a separate topic in Milestone 4.
- The cone-based alternative (log LMS) is kept as a comparison in Milestone 3, because it is physiologically interpretable.
- The approximate cone matrix used here (Hunt–Pointer–Estévez) is only a diagnostic stand-in for proper cone fundamentals.

## 3. Parametrisation of G

Positive definiteness must be guaranteed by construction (brief 14.5). Two equivalent options:

- **Cholesky:** G = L Lᵀ with a lower-triangular L whose diagonal is positive (softplus or exp), as the brief suggests.
- **Matrix logarithm:** G = exp(S) with a symmetric S(c), six free functions.

**Proposal: matrix logarithm as the default, Cholesky as the comparison.** Reasons:
- Errors in ellipse size are multiplicative. In log space they become additive, which fits standard least-squares and Gaussian priors.
- Smoothness of S penalises relative changes of G, which is what matters. A field that doubles everywhere is as "smooth" as a constant one.
- Interpolating and averaging in log space keeps determinants positive and avoids the "swelling" of averaged matrices.
- The Cholesky factor depends on the order of the coordinates. S does not.

## 4. Observation models

Each dataset type has its own link between G and the measurement (brief 14.4). In the formulas, B is the 3×2 basis of the constant-luminance plane at the reference, and J is the Jacobian from the dataset's coordinates to u.

| Data | Measurement | Model | Loss |
|---|---|---|---|
| **M**, 3D (Brown & MacAdam, Brown 1957, Wyszecki & Fielder) | g-matrix, i.e. inverse covariance of the matches | covariance of matches = (s_d · Jᵀ G J)⁻¹ | Wishart likelihood where the number of matches is known (Wyszecki & Fielder give it per ellipsoid, P); otherwise the affine-invariant distance ‖log(A^-½ B A^-½)‖ with a fitted noise level per dataset |
| **M**, 2D (MacAdam 1942) | ellipse at constant luminance | matches restricted to the plane: covariance = (s_d · Bᵀ G B)⁻¹ | as above, 2×2 |
| **T**, raw trials (Hong 2026) | correct/incorrect per trial for reference and comparison | P(correct) = ψ(d), d² = Δᵀ G Δ, ψ the oddity psychometric function from 1/3 to 1 with a lapse rate | Bernoulli likelihood |
| **T**, fitted ellipses (Hong thresholds, Regan) | threshold ellipse in a plane | Bᵀ G B ∝ ellipse⁻¹ | affine-invariant distance |
| **A** (Wright 1941) | step length along a direction t | s_d · √(tᵀ G t) · step = 1 | squared error in log step length |

**Notes on the models:**

- **Restriction, not marginal.** A 2D ellipse measured at constant luminance constrains Bᵀ G B. This is not the 2×2 block of G⁻¹, which is what an ellipse would constrain if luminance had been free to vary. Mixing the two up would bias the fit along the luminance direction.
- **The local approximation in the psychometric model.** d² = Δᵀ G Δ uses G at a single point. Hong's comparison stimuli lie up to 0.25 model units from the reference (the search range in their configuration files, C), which is two to three times the typical threshold. The model should therefore use G averaged along the path (or at the midpoint), not just at the reference. With Hong's raw trials this can be checked directly, because the validation trials (MOCS) contain all step sizes.
- **Scale factors.** The s_d (per dataset and, where known, per observer) get a log-normal prior centred on 1 after rough matching. Only Hong's scale is fixed.
- **Noise level.** Where published, measurement uncertainty is used: Hong's bootstraps, the number of matches per ellipsoid in Wyszecki & Fielder, fiducial limits for RIT-DuPont. Elsewhere a residual variance per dataset is estimated. Wyszecki & Fielder's own repeat sessions show how much a single observer varies between sessions. That sets a floor: no model can fit their data better than they reproduce themselves.

## 5. Model families

In order of complexity, as the brief asks (14.2):

| Model | S(c) | Parameters | Purpose |
|---|---|---|---|
| A0 constant | S = const. | 6 | Null model: how much does spatial variation explain at all? |
| A1 polynomial | each entry of S a polynomial of degree 1–3 in u | 24–120 | Interpretable baseline |
| A2 smooth interpolation | each entry of S a thin-plate spline or Gaussian process over u | grows with data, controlled by the prior | Flexible, with built-in uncertainty |
| B small network | MLP u → 6 values → S (or Cholesky), 2 layers of 16–32 units, smooth activation (SiLU or tanh) | about 400–1,500 | Tests whether a learned model helps |

**How much data there is.** The 3D threshold-level information amounts to about 180 ellipsoids (Brown & MacAdam 75, Wyszecki & Fielder 84, Brown 1957 23 independent configurations), or roughly 1,000 numbers. They come from 17 observers in three studies. On top come 25 MacAdam ellipses, about 300 Wright steps and Hong's roughly 48,000 model-fitting trials, which all lie in one plane. A model with more than a few hundred parameters is therefore unlikely to help in 3D without strong regularisation. The network (B) has to show a measurable gain on held-out data, or it is dropped (brief 14.13).

Hong's authors used a Wishart-process model, a smooth random field of covariance matrices. It is close to A2 and is the natural reference for the 2D part.

## 6. Regularisation

- **Smoothness:** penalise ‖∇S‖² (and, if needed, the second derivatives) over the data domain. Because S is the matrix logarithm, this penalises relative change.
- **Conditioning:** bound the eigenvalue spread of S. The measured condition numbers in (x, y, log Y) are 5 to 9 (C), so a bound around 50 restricts nothing real.
- **Outside the data:** shrink towards the simpler model (A1 towards A0) where there is no data, and report the model's uncertainty there. The data cover x 0.13–0.68, y 0.06–0.68 and 1–117 cd/m² (C). Outside that range the fitted G is an extrapolation and must be marked as such.
- **Strength:** chosen by cross-validation, not by training loss (brief 14.9).

## 7. Validation

Splits by dataset and observer, never at random within a dataset (brief 14.10):

1. **Leave one dataset out** among the M sets: train on two of Brown & MacAdam, Wyszecki & Fielder and MacAdam, test on the third. Brown 1957 (12 other observers) stays out completely as a final test.
2. **Leave a region out:** remove blocks of chromaticity space and predict them.
3. **Within Hong 2026:** fit on the adaptive trials, test on the validation trials (MOCS) that the authors kept separate, and leave one observer out.
4. **Shape transfer:** compare the fitted G with the suprathreshold sets (Luo & Rigg, Alder, Huang, RIT-DuPont, Koenderink) only by shape (orientation, axis ratios), never by size.

The measures are orientation error, log axis-ratio error, log size error after scaling, and the affine-invariant distance. Each is reported against two reference points:
- **Noise floor:** the disagreement between observers (WRJB vs DLM) and within observers (Wyszecki & Fielder's repeats).
- **Baselines:** the metrics implied by CIELAB, CIEDE2000, OKLab and CAM16-UCS, as comparisons only (brief 2).

## 8. Looking ahead: from G to coordinates

A field G that has been fitted from data is generally not the metric of any flat (Euclidean) space. A global coordinate transformation F with Jᵀ J = G exists only where the Riemann curvature of G vanishes; in 3D this is six independent conditions at every point. The literature reports effects that point to curvature, for example that large colour differences are smaller than the sum of small steps along the way. Those sources will be documented in step 1.6.

For the G model this has two consequences:
- G must be smooth enough to compute curvature, which needs second derivatives. That is another reason for smooth activations and smooth parametrisations.
- The fitted G's curvature is a diagnostic in Milestone 3. It shows in advance how much any coordinate system in Milestone 4 will have to distort.

## 9. Open points

1. Confirm dP = 1 as Hong's 66.7 % oddity threshold, with a free scale for every other dataset.
2. Confirm (x, y, log Y) as the model's input coordinates, with log LMS as the comparison.
3. Download Hong's raw trials from OSF (no data licence declared; research use only for now).
4. First experiment (step 1.6, brief 14.14): I'll propose concrete configurations. Two candidates:
   - **Hong 2026, 2D:** dense, raw trials, built-in validation trials. It tests the method but says nothing about luminance.
   - **Brown & MacAdam plus Wyszecki & Fielder, 3D:** tests the actual 3D question, with sparse, old data.
