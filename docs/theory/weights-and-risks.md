# Preference weights and main risks

Milestone 1, step 1.6, first part. Draft for review, 14 November 2026. Answers brief questions 8 (how the weights influence the optimisation) and 9 (largest risks). Marks V, C and P as in the [dataset register](../datasets/register.md).

## 1. How the weights enter

The decisions so far fix the structure:

- **G is empirical and independent of the weights.** It is fitted once, from human data (brief 14.1 C: the weights "express design priorities, not different human observers").
- **The weights act only in Milestone 4,** when a coordinate transformation F(H, C, L) → XYZ is fitted. They decide which kind of distortion F may introduce where G can't be represented exactly. That happens wherever G is curved (section 2, risk 1).
- **Structural requirements are constraints, not weighted terms:** invertibility, smoothness, a neutral axis at C = 0, periodicity in H. They hold for every weight vector.

A sketch of the three losses, to be worked out in Milestone 4. G_F = J_Fᵀ J_F is the metric induced by F, and t_H, t_C, t_L are the directions in which only H, C or L changes.

| Loss | What it measures | Data beyond G |
|---|---|---|
| LossHue | Distortion of G_F against G along t_H (equal angle steps = equal perceived steps); deviation of constant-H surfaces from measured constant-hue loci | Hung & Berns, Ebner & Fairchild, Xiao unique hues |
| LossChroma | Distortion along t_C; consistency of chroma across hue and lightness; behaviour near neutral | Munsell chroma, LUTCHI colourfulness |
| LossLightness | Distortion along t_L; stable neutral axis; lightness across hue and chroma | Munsell value, Helmholtz–Kohlrausch sets |

An important consequence: **G alone does not say which direction is hue, chroma or lightness.** G gives distances, not names for directions. The labels H, C and L come from appearance data (constant-hue loci, the neutral axis, lightness scaling), and those are separate evidence (register, section 7).

**Normalisation.** Each loss is divided by its value for a fixed reference transformation, the best one at equal weights. The weights then compare relative improvements rather than raw numbers in different units (brief 4: "normalize individual losses appropriately").

**Note on minimum-shift normalisation (as decided).** Except when all inputs are equal, one weight is always exactly 0. The objective with weight 0 is then held only by the constraints and the regularisation. Its value is still computed and reported for every configuration, so the trade-off stays visible.

## 2. Main risks

Ordered by how strongly they could invalidate the approach.

### Risk 1: colour space may not be Riemannian at all

Bujack, Teti, Miller, Caffrey & Turton (2022, PNAS 119:e2119753119, open access) argue that large differences are perceived as smaller than the sum of the small steps between them. They call this "diminishing returns", a term from Judd. Distances would then not be path integrals of any metric G (V). Their evidence:
- their own online experiment along the neutral axis only, with 1,436 participants
- earlier findings by Judd and MacAdam that they cite

Brainard (2022, PNAS 119:e2206437119) replied that two points are open (V): whether the neutral axis really is a shortest path, and whether pooling many observers creates the effect. Follow-up work by the same group reports diminishing returns along two chromatic lines as well (V, abstract only). Hong et al. (2026) state that their data establish a locally Euclidean metric at threshold level and leave the larger-scale question open (V).

**Consequence for the project:**
- G is well-defined as a description of thresholds, and that remains the first goal.
- Whether a space built from G also predicts large differences is an open empirical question. It must be tested, not assumed.
- The project can't claim that distances in the new space equal perceived large differences unless suprathreshold validation supports it.

**Mitigation:**
- Validate the finished space separately on suprathreshold data (COMBVD, OSA-UCS; register, type D).
- Allow, if needed, a monotone compression of distance (d → f(d)) on top of the space, as Bujack et al. suggest. That would be a documented layer, not part of G.

### Risk 2: curvature

Even if G is Riemannian, a fitted G is generally curved, and then no global coordinate system reproduces it exactly (metric model, section 8). Farup (2014, Optics Express 22:12369, open access) models the chromatic plane with constant negative curvature (hyperbolic) and reports that this captures Judd's "hue superimportance" (V, abstract only).

**Mitigation:**
- Compute the curvature of the fitted G in Milestone 3 as a diagnostic.
- Then the weights decide where the unavoidable distortion goes. That is exactly their role.

### Risk 3: thin 3D evidence

Three-dimensional threshold-level data come only from three colour-matching studies (1949–1971) with 2, 12 (averaged) and 3 observers. No open modern 3D threshold data exist (register). A modern 3D measurement with one observer and about 30,000 trials was presented as a conference talk in 2026, but its data are not public (V, abstract only).

**Mitigation:**
- Report the luminance direction of G with its uncertainty.
- Watch for public release of the Hong/Brainard 3D data.
- Consider our own targeted experiment after Milestone 3.

### Risk 4: incompatible scales and conditions

Matching scatter, thresholds and suprathreshold steps differ in scale, and the conversion between them is not established. The adaptation states (dark vs bright surround, aperture vs surface) also differ (colorimetric reference, section 4).

**Mitigation:**
- A scale factor per dataset and observer.
- Separate fits per group before pooling.
- Comparing only shapes across datasets.

### Risk 5: observer variability larger than model differences

The disagreement between observers is large:
- Koenderink et al. (2026) find ellipsoid diameters varying by a factor of about 4 across observers, though shapes are consistent up to scale (V).
- In colour-difference experiments, STRESS between observers is typically around 30. Mirjalili et al. (2019) report a mean of 28 between observers against 17 within one observer (V).
- In Brown & MacAdam's data, the two observers differ by a factor of 2 to 3 in some coefficients (P).

Model comparisons only mean something relative to this floor.

**Mitigation:**
- Report every result against the noise floor between and within observers.
- Prefer models with per-observer scale.

### Risk 6: colorimetry in the blue

The CIE 1931 functions are known to be inaccurate at short wavelengths, and the classic data can't be recomputed without spectra (colorimetric reference, section 1).

**Mitigation:** run the CIE 2006 sensitivity check where spectra exist, and report residuals by region.

### Risk 7: data quality

The pool's transcriptions are partly from OCR, and its metadata had substantial errors (register, section 5). One unresolved scaling problem remains: Wyszecki & Fielder, with a factor of 1.28.

**Mitigation:** consistency checks for every dataset in the Milestone 2 pipeline, and use of original sources wherever they are open.

### Risk 8: extrapolation

The data cover a moderate gamut (x 0.13–0.68, y 0.06–0.68) and 1 to 117 cd/m² (C). The brief asks for a space beyond device gamuts. Outside the data, G is an extrapolation.

**Mitigation:** an explicit domain of validity, uncertainty outside it, and shrinkage towards a simple model there.

### Risk 9: licences

Classic data have no licence, and Hong's data declare none (register, section 6).

**Mitigation:** ship no data, ask Hong's authors for a licence, and have a specialist review before release.

## Sources

In addition to those listed in the [dataset register](../datasets/register.md#sources-used-for-verification):

- Bujack, R., Teti, E., Miller, J., Caffrey, E. & Turton, T. L. (2022). The non-Riemannian nature of perceptual color space. *PNAS* 119(18), e2119753119. doi:10.1073/pnas.2119753119 (open, PMC9170152; data and code at github.com/lanl/color).
- Brainard, D. H. (2022). Proximity matters. *PNAS* 119(27), e2206437119. doi:10.1073/pnas.2206437119.
- Stark, Turton & Bujack (2025). EuroVis short paper. doi:10.2312/evs.20251081 (abstract only).
- Farup, I. (2014). Hyperbolic geometry for colour metrics. *Optics Express* 22(10), 12369. doi:10.1364/OE.22.012369.
- Mirjalili, F., Luo, M. R., Cui, G. & Morovic, J. (2019). *JOSA A* 36(5), 789–799. doi:10.1364/JOSAA.36.000789 (open via arXiv:1904.11293).
- Danilova, M. V. & Mollon, J. D. (2020). *JOSA A* 37(4), A226–A236. doi:10.1364/JOSAA.382382 (author copy). Tests Judd's hue superimportance at threshold and finds only weak support.
- Hong, F., Chow, J., Guan, P., Brainard, D. H. & Williams, A. H. (2026). The geometry of color space: suprathreshold differences from discrimination thresholds. VSS 2026 talk (abstract only).
