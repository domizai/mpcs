# Research and architecture proposal

Milestone 1 deliverable. Version 1, 14 November 2026. For review before any large implementation (brief, section 13).

This document answers the ten questions of the brief and states the plan. Details, evidence and sources are in four supporting documents:

| Document | Content |
|---|---|
| [docs/datasets/register.md](datasets/register.md) | All datasets, their verification, units, problems in the source pool, licences |
| [docs/theory/colorimetric-reference.md](theory/colorimetric-reference.md) | Observer, white, luminance, adaptation states, reconciling conditions |
| [docs/theory/metric-model.md](theory/metric-model.md) | How G is modelled, fitted and validated |
| [docs/theory/weights-and-risks.md](theory/weights-and-risks.md) | Role of the preference weights, main risks with sources |
| [docs/experiments/E01-E02-metric-prototype.md](experiments/E01-E02-metric-prototype.md) | Protocol of the first two experiments |

## Summary

The project is feasible, but with a narrower goal than "the perceptually correct colour space". There is enough open human data to learn a local discrimination metric G over a moderate colour domain. That is especially true in the chromatic plane, where a modern dataset with raw trials exists (Hong et al. 2026). Three-dimensional evidence is thin, and it is uncertain whether a space built from threshold data predicts large colour differences. That question is open in the literature and affects every colour space; we test it explicitly instead of assuming it.

The realistic results, in order of certainty:
1. a measured local metric G with documented uncertainty and domain
2. a transparent comparison of existing colour spaces against verified data
3. a colour space with adjustable hue, chroma and lightness trade-offs whose distortions are stated openly

**Recommendation:** proceed to Milestone 2 (data pipeline) and the first experiment E01. E01 is a go/no-go gate with criteria fixed in advance.

## Answers to the brief's questions

### 1. Which datasets are most useful for learning hue, chroma and lightness perception?

Two different kinds of evidence are needed, and they must not be confused:

- **For the metric G (how well colours are discriminated):** threshold-level data.
  - colour-matching scatter: MacAdam 1942, Brown & MacAdam 1949, Brown 1957, Wyszecki & Fielder 1971
  - forced-choice thresholds with raw trials: Hong et al. 2026
  - just-noticeable steps: Wright 1941

  Suprathreshold surface-colour sets (Luo & Rigg, Alder, Huang, RIT-DuPont) and Koenderink 2026 are used only to check shape.
- **For naming the directions as hue, chroma and lightness:** appearance data. G gives distances, not labels for directions.
  - hue: constant-hue loci (Hung & Berns, Ebner & Fairchild) and unique hues (Xiao et al.)
  - chroma: LUTCHI colourfulness scaling, Munsell chroma
  - lightness: Munsell value, Fairchild & Chen, the Helmholtz–Kohlrausch sets

These appearance sets are catalogued but not yet reviewed in detail. That review is due before Milestone 4. Chroma has the weakest evidence: few direct scaling sets, and their licences are unclear.

### 2. Which datasets provide genuinely independent human measurements?

Independent of each other:
- the classic matching studies (different observers, though the same method and partly the same authors)
- Hong 2026
- Koenderink 2026
- Regan 1994
- the surface-colour studies as a group

Not independent:
- the PGN rows in Brown & MacAdam (copied from MacAdam 1942)
- Luo & Rigg and COMBVD's BFD-P
- the two RIT-DuPont tables and COMBVD's RIT-DuPont subset
- MacAdam 1974 and OSA-UCS 1974

Held-out tests must respect these links. Register, section 2.

### 3. Which measurements are two-dimensional, which three-dimensional?

- **3D near threshold:** only Brown & MacAdam 1949, Brown 1957 and Wyszecki & Fielder 1971. The last measured all centres at a single luminance.
- **3D above threshold:** Koenderink 2026, Huang 2012, RIT-DuPont.
- **2D at constant luminance:** MacAdam 1942, Hong 2026, Regan 1994, Luo & Rigg, Alder.
- **1D steps along lines:** Wright 1941.

A 2D ellipse at constant luminance constrains G restricted to that plane, which the fitting must respect. No open modern 3D threshold dataset exists. Register, section 2.

### 4. How can measurements under different illuminants and viewing conditions be reconciled?

- Each dataset gets a documented adaptation state.
- Data under other whites (Illuminant C, A) are carried to the reference condition with a von Kries adaptation in cone space. The metric is transformed exactly along with them.
- Whether discrimination survives adaptation is an assumption. It is testable on Alder 1982, the only set measured under two illuminants.
- Dark-surround data (the observer adapted to the stimulus) can't be reconciled with bright-surround data by a simple map. They form a separate group with their own scale and are reported separately before pooling.
- Absolute luminance stays an input of G.

Colorimetric reference, sections 4–5.

### 5. What reference colorimetric system should be used?

- **System:** CIE 1931 2° XYZ in absolute units (cd/m²). The discrimination data can't be converted to the newer CIE 2006 observer without spectra, and the output spaces are defined in CIE 1931.
- **White:** D65 at x 0.3127, y 0.3290, the same as sRGB, Display P3 and BT.2020.
- **Reference viewing condition:** white at 100 cd/m², neutral medium surround.
- **Sensitivity checks:** CIE 2006, used where spectra exist, because CIE 1931 is known to be inaccurate in the blue.

Colorimetric reference, sections 1–3.

### 6. How can the local perceptual metric be learned?

- **Form:** G(u) = exp(S(u)) over the coordinates u = (x, y, log Y). In these coordinates the measured ellipsoids vary least, about a factor of 2 between centres. The matrix logarithm guarantees positive definiteness and treats size errors multiplicatively.
- **Observation models, one per data type:**
  - Wishart or affine-invariant loss for matching scatter
  - psychometric likelihood (oddity task) for raw trials
  - log-step loss for Wright's steps
- **Scale:** one scale factor per dataset and observer. dP = 1 is fixed at Hong's 66.7 % threshold.
- **Model families, compared on held-out data:** constant G, polynomial, thin-plate spline, small network. A network is kept only if it predicts held-out data measurably better.
- **Validation:** split by study, observer and region. Results are always reported against the noise floor between and within observers.

Metric model.

### 7. How can a global, invertible 3D transformation be derived from the metric?

Not worked out in detail yet; we agreed to focus on G and the data first. The outline:

- **Exact transformation in general impossible.** A fitted G is generally curved, so no coordinate system F with J_Fᵀ J_F = G exists exactly.
- **Fitting F means minimising distortion,** measured as log eigenvalues of G⁻¹ J_Fᵀ J_F, which is free of scale. Appearance losses for hue, chroma and lightness are added on top.
- **Candidate structure:** an analytical frame (neutral axis, periodic hue, monotone lightness) plus a learned correction. The correction is built from invertible components, such as monotone splines and coupling-layer transforms of the kind used in normalising flows. Invertibility is then guaranteed by construction, not by a penalty.
- **Checks:** the Jacobian determinant and numerical tests for folding over the whole domain (brief 14.7).
- **Input from Milestone 3:** the curvature of the fitted G, which shows in advance how much distortion is unavoidable.

To be specified before Milestone 4. Metric model, section 8.

### 8. How should the three normalised preference weights influence the optimisation?

- **G is fixed:** the weights never change G, which comes from human data alone.
- **Where they act:** only when fitting F in Milestone 4, deciding where the unavoidable distortion goes:
  - more weight on hue means equal hue steps are kept equal at the cost of chroma or lightness
  - more weight on chroma or lightness shifts the cost the other way
- **Normalisation:** each loss is normalised by its value for the equal-weight solution, so the weights compare relative improvements.
- **Hard constraints:** invertibility, smoothness, the neutral axis and hue periodicity hold for every weight vector.
- **Zero weights:** with minimum-shift normalisation, one weight is always 0 (as decided). That objective is still computed and reported.

Weights and risks, section 1.

### 9. What are the largest mathematical and scientific risks?

1. **Colour space may not be Riemannian** for large differences (Bujack et al. 2022, contested by Brainard 2022). A space built from thresholds may then overestimate large differences, which matters most for palettes and gradients.
2. **Curvature:** no flat space reproduces G exactly.
3. **Thin 3D data,** especially along the luminance direction.
4. **Scales and adaptation states that are hard to compare.**
5. **Observer variability,** which may exceed the differences between models.
6. **CIE 1931 inaccuracy in the blue.**
7. **Data quality of the transcriptions.**
8. **Extrapolation** beyond the measured domain.
9. **Licences.**

Each has a mitigation. Risks 1 and 3 can limit the result; the others limit only what can be claimed. Weights and risks, section 2.

### 10. What is the smallest experiment that could show whether the approach works?

**E01: learn G in Hong's isoluminant plane** from about 48,000 adaptive trials (8 observers). Test it on the validation trials the authors kept separate, and with leave-one-observer-out. Compare four model families with the authors' own model and with CIELAB, CIEDE2000, OKLab and CAM16-UCS.
- Data: about 10 MB. Compute: minutes on a laptop.
- Success criteria are fixed in advance.

**E02, only if E01 succeeds:** the same in 3D with the classic matching data, with Brown 1957 as the final held-out test, plus the curvature of the fitted G.

Protocol: experiments document.

## Decisions taken

| Date | Decision |
|---|---|
| 14 Nov 2026 | The library will be open source. Only open-access literature is used. |
| 14 Nov 2026 | Weights: equal inputs give (1/3, 1/3, 1/3); otherwise minimum-shift normalisation (brief updated). |
| 14 Nov 2026 | No synthetic data generated from existing models (the approach used for OKLab). An experiment of our own will be considered after Milestone 3. |
| 14 Nov 2026 | Reference: CIE 1931 2°, D65 (0.3127, 0.3290), white at 100 cd/m², neutral medium surround. CIE 2006 only for sensitivity checks. |
| 14 Nov 2026 | dP = 1 is Hong's 66.7 % threshold; free scale per other dataset. Input coordinates (x, y, log Y). Dark-surround data form a separate group. |
| 14 Nov 2026 | Hong's trial data will be downloaded in Milestone 2 and used for research only, since no data licence is declared. |
| 14 Nov 2026 | Purpose: the space is the basis for a perceptually uniform hue/chroma/lightness colour picker. |
| 14 Nov 2026 | Licensing (code licence, copyright holder, data terms, legal review) is deferred until publication. Until then, research use only. The licence analysis in the register (section 6) remains the starting point. |
| 16 Nov 2026 | Brief v2 approved ([BRIEF-v2.md](../BRIEF-v2.md)): MPCS becomes a perceptual picker space on CAM16 (Hellwig & Fairchild 2022) with hue and Helmholtz–Kohlrausch corrections always on. The weights control colourfulness evenness across hue (1 − w_L) and consistency across lightness (w_C); the lightness corner gives full sRGB reach. Building on an existing appearance model is allowed. New milestones M4–M7. |
| 16 Nov 2026 | Weights: inputs in [0, 1], plain normalisation w / Σw (barycentric), replacing minimum-shift normalisation. Depending on the weights, not every sRGB colour is reachable; that is accepted. |
| 15 Nov 2026 | No experiment of our own: there are no resources for it. MPCS relies on existing open data only. |
| 14 Nov 2026 | Name: **MPCS (Modulated Perceptual Color Space)**, package `mpcs`. On npm `mpcs` is free. On PyPI it is taken by an unrelated package, so at publication the distribution needs a different name (e.g. `mpcs-color`, free as of 14 Nov 2026), while the import name stays `mpcs`. |

## Gates

| Gate | Passes if | If not |
|---|---|---|
| After E01 | An analytical model comes close to the authors' model on held-out trials (criteria in the protocol) | Stop, or rethink the observation model and method |
| After E02 | A spatially varying G beats a constant G in 3D by more than the observer noise | The data can't support a new 3D space. Continue as a benchmark and metric report (result 2). |
| After E02, before any coordinate work | Suprathreshold test: do distances built from G predict the suprathreshold differences (COMBVD) and the equal-step scales (OSA-UCS, Munsell), with or without a compression of distance? | Add a documented compression layer, or build the picker's scales on appearance data instead of G |

The third gate was moved forward because of the picker. A slider is uniform when equal slider steps look like equal steps, and those steps are several times threshold. That is exactly where the non-Riemannian risk applies (weights and risks, risk 1). This has to be known before the coordinate transformation is designed.

## Milestone 2 plan: data pipeline

**Status 14 Nov 2026: complete.** See [docs/datasets/pipeline.md](datasets/pipeline.md). All steps done except the loaders for the shape-check sets (Huang, RIT-DuPont, Koenderink, Wright), which were deferred because E01, E02 and the suprathreshold gate don't need them. 88 tests pass.

Small steps, each ending with a short report:

1. **Fetch script** for all sources at pinned versions (pool commit, the OSF files listed in the protocol, CIE tables), with file hashes. Raw files stay untouched and are git-ignored. No pickle files are downloaded.
2. **One loader per discrimination dataset.** Each turns the native data into a common internal form: centre in absolute XYZ, matrix or trial in the coordinates u, data type, observer, adaptation group, uncertainty. The native values are kept alongside.
3. **Consistency tests per dataset:** the unit checks already done, positive definiteness, counts against the papers, round trips of every coordinate conversion.
4. **Hong loader:** trial files, plus a check that the authors' thresholds can be reproduced from their calibration.
5. **Loaders for the suprathreshold gate:** COMBVD, OSA-UCS and Munsell renotation, with their whites documented. Munsell's source page reserves all rights, so its data are used for research only and never shipped.
6. **Plots:** ellipses in xy, sections through ellipsoids, coverage of the domain.
7. **Short documentation** of the pipeline in `docs/datasets/`.

New dependencies for this milestone: scipy (numerics) and matplotlib (plots). PyTorch follows at the start of Milestone 3.

## Open questions

None blocking Milestone 2. Licensing questions are collected for publication (decisions table).
