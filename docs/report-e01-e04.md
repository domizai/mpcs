# Learning perceptual geometry from open data: results of E01–E04

Report, 17 November 2026. Summarises Milestone 3 (experiments E01–E03), the joint final test on Brown 1957, and the suprathreshold gate (E04). It explains why [brief v2](../BRIEF-v2.md) builds MPCS on CAM16. Details, tables and reproduction commands are in the result documents in [experiments/](experiments/). Every protocol was fixed before its run; deviations and post hoc analyses are marked as such.

## 1. Question

Brief version 1 asked whether a colour space can be built whose geometry comes from human measurements, not from existing colour spaces. Its first step was a local metric G(u), learnt from discrimination data. G describes which small colour differences people can just tell apart, as an ellipse or ellipsoid at every point of colour space.

The experiments tested this in three stages:
- **Does learning G work** where the data are best? (E01)
- **Does it carry over to 3D,** with the sparse, older data that exist, and does it beat established colour spaces on new data? (E02, E03, final test)
- **Do distances built from G predict larger differences and equal-step scales,** the scale a colour picker works at? (E04)

## 2. Summary

1. **Learning G works.** On Hong et al. (2026), dense modern data in one plane, a smooth field with 63 parameters reproduces the authors' threshold ellipses within their own uncertainty. On held-out trials, its gap to the authors' model is a third of CIEDE2000's and a tenth of CIELAB's and OKLab's. (E01, E01b)
2. **In 3D it beats a constant metric, but not CAM16-UCS.** Fitted to the three open colour-matching studies and tested on a held-out study, the learnt field A2 beats a constant metric by 3.1 standard errors. It closes 12–23 % of the gap to what disagreement between observers allows. CAM16-UCS is still better on held-out studies (1.30 vs 1.40 in median affine-invariant distance, not significant). (E02)
3. **Corrections learnt on top of CAM16-UCS don't transfer either.** What the data add beyond CAM16-UCS belongs to particular studies, observers or instruments. It helps within the same observers, and hurts on a new study. (E03)
4. **The final test confirms it.** On Brown 1957, an average of 12 observers, CAM16-UCS predicts best (1.27). The learnt models are behind (1.39–1.47); no model meets the pre-specified orientation and size criterion. (Joint final test)
5. **At larger differences, CAM16-UCS comes close to the formula fitted to those data.** On COMBVD it reaches a STRESS of 30.6 against CIEDE2000's 29.2, which was fitted to these pairs; A2 reaches 36.7, CIELAB 42.9, OKLab 47.4. No compression of distance is needed at this scale. Threshold data give the wrong lightness scale for equal steps. (E04)

**Conclusion:**
- **CAM16-UCS is the best available basis** for a perceptual geometry built on these open data.
- **Learning from scratch is limited by the data,** not by the method. The open 3D data come from few observers in a few studies, and the differences between those studies are larger than what a model can learn from them.
- **Brief v2 therefore builds on CAM16.** It adds what the data do support: corrections for specific perceptual effects, and adjustable priorities for the picker.

## 3. Data

| Data | Content | Use |
|---|---|---|
| Hong et al. 2026 (OSF k27js) | 8 observers, oddity task in one isoluminant display plane; about 48,000 fit and 48,000 validation trials | E01, E01b |
| MacAdam 1942 | 25 matching ellipses, one observer, 48 cd/m² | E02, E03 training |
| Brown & MacAdam 1949 | 75 ellipsoids, two observers, 1.1–37 cd/m², dark surround | E02, E03 training |
| Wyszecki & Fielder 1971 | 84 ellipsoids, three observers, 12 cd/m² | E02, E03 training |
| Brown 1957 | 22 ellipsoids, average of 12 observers, 10° field | Final test, used once |
| COMBVD | 3,813 colour pairs with visual differences, four sub-studies | E04 |
| OSA-UCS, Munsell renotation | Equal-step colour scales | E04 |

Data provenance, viewing conditions and licences are documented in the [register](datasets/register.md) and the [pipeline](datasets/pipeline.md).

## 4. Experiments

### E01: learning G in Hong's plane

**Method:**
- G = exp(S) as a smooth field over the plane, fitted to raw trials with an oddity psychometric function (d = 1 at 66.7 % correct).
- Model families: constant, polynomials, thin-plate spline, small networks.
- Tested on the trials the authors held out, and with one observer left out.

**Results** (negative log-likelihood per held-out trial, relative to the authors' model):

| Model | Gap to the authors' model |
|---|---|
| Polynomial, degree 5 (best) | +0.0050 ± 0.0015 |
| CIEDE2000 | +0.016 |
| CAM16-UCS | +0.021 |
| OKLab, CIELAB | +0.052, +0.053 |
| Constant metric | +0.044 |

- **Agreement with the authors' ellipses:** orientation error 3.5° against their bootstrap scatter of 4.9°, size error 5.1 %.
- **Transfer:** a shape shared by seven observers carries over to the eighth with little loss.
- **Criterion C1 (within 2 SE of the authors' model) is missed narrowly.** The exploratory follow-up E01b found two things:
  - Region-blocked cross-validation had over-smoothed. Random folds narrow the gap to +0.0041.
  - The psychometric function is not the cause. A remaining gap of about 0.002–0.004 sits at threshold distances and is recorded as a known limitation.

**Verdict:** the method works where the data are dense and come from one protocol. On such data, a learnt G beats every established space, including CAM16-UCS.

### E02: learning G in 3D from colour-matching data

**Method:**
- G over (x, y, log₁₀ Y), with a luminance term, fitted to the three training studies; one free scale per observer.
- Likelihood: lognormal with one shared noise level. Amendment 2 replaced the planned Wishart likelihood after a recovery check on simulated data.
- Validation:
  - leave one study out
  - leave a chromaticity region out
  - μ chosen by random cross-validation (amendment 1)

**Noise floor:** two observers of the same study differ by a median affine-invariant distance of 1.12 (Brown & MacAdam) and 1.30 (Wyszecki & Fielder). For a prediction against one observer, that corresponds to about 0.8 and 0.9.

**Results** (median affine-invariant distance on the held-out study):

| Model | B&M | MacAdam | W&F | Pooled |
|---|---|---|---|---|
| Constant metric (A0) | 1.55 | 1.41 | 1.58 | 1.56 |
| Spline with luminance term (A2, chosen) | 1.38 | 0.97 | 1.50 | 1.40 |
| CAM16-UCS | 1.53 | 1.16 | **1.24** | **1.30** |
| Floor ÷ √2 | 0.79 | – | 0.92 | |

- **C1 met:** A2 beats the constant metric by 0.164 ± 0.052, which is 3.1 SE.
- **A2 against CAM16-UCS:** behind by 0.10 ± 0.07, which is 1.4 SE and not significant.
- **Networks:** clearly worse on held-out studies, so not kept.
- **Flexible models transfer worst.** Random cross-validation prefers them, but they do worst across studies. A full-3D field breaks down when Brown & MacAdam, the only study that varies luminance, is held out.
- **Leaving a region out,** within the same observers, the learnt fields help much more: 1.11–1.28 against 1.59 for the constant metric.

**Baselines:** CAM16-UCS is the strongest of the four established spaces on all three studies, and CIELAB the weakest. Its ellipsoids are too upright against the luminance axis: it predicts a tilt of 8°, while the data show 16–21°.

### E03: a learnt correction on top of CAM16-UCS

**Method:** S(u) = log G_CAM16(u) + C(u). C = 0 gives exactly CAM16-UCS. Corrections from constant to spline, chosen by a one-standard-error rule.

**Results:**
- **Criterion E03-1 is not met.** The chosen correction is 0.11 ± 0.06 behind CAM16-UCS on held-out studies (1.9 SE).
- **Post hoc, even a constant correction with 6 parameters gains nothing pooled** (+0.02 ± 0.05). The split by study is consistent:
  - It helps each of the two 1940s studies by about 0.2, learning partly from the other.
  - It hurts slightly on Wyszecki & Fielder (1971).

**Verdict:** the information in these data beyond CAM16-UCS is specific to studies, observers or instruments.

### Joint final test on Brown 1957

Run once, with the models fixed beforehand (E02 amendment 3).

| Model | Median AID | Orientation | \|log size\| |
|---|---|---|---|
| CAM16-UCS | **1.27** | **16.5°** | **0.13** |
| A2 (E02) | 1.39 | 20.1° | 0.14 |
| Correction K3 (E03) | 1.46 | 21.7° | 0.16 |
| Correction K0 (post hoc) | 1.47 | 17.5° | 0.14 |

- **Criterion C2** (orientation within 7.8°, size within 0.11, the spread between Wyszecki & Fielder's observers) **is met by no model.** Part of this is the 10° field of Brown 1957 against the 2° coordinates of all models.
- **A concern stated beforehand did not hold:** that the learnt models might profit from Brown 1957's closeness to the 1940s studies.

### E04: the suprathreshold gate

**Method:**
- Distances as path lengths under each candidate G, compared with COMBVD's visual differences (STRESS, with the F-test of García et al. 2007) and with the equal steps of OSA-UCS and Munsell.
- **Home advantage:** CIEDE2000 was developed on COMBVD. CAM02-UCS, on which CAM16-UCS's uniform space builds, was fitted to it together with large-difference sets that include OSA data.

**Results** (COMBVD STRESS, lower is better):

| Candidate | STRESS |
|---|---|
| CIEDE2000 (fitted to COMBVD) | 29.2 |
| CAM16-UCS | 30.6 |
| Corrections K0, K3 on CAM16-UCS | 30.7, 31.3 |
| A2 (learnt from ellipsoids only) | 36.7 |
| CIELAB | 42.9 |
| OKLab | 47.4 |

- **Gate rule:** only CIEDE2000's own metric passes the pre-specified bar (not significantly worse than CIEDE2000). CAM16-UCS misses narrowly: F = 1.10 against a critical 1.066.
- **No compression layer:** compressing distance makes held-out predictions worse.
- **Riemannian at this scale:** integrating CIEDE2000's local metric reproduces the formula, and the shortest path equals the straight line. So nothing indicates that colour space stops being Riemannian at COMBVD's scale. Larger differences remain untested.
- **Equal steps disagree with difference data.** Formulas fitted to small differences shrink high-chroma steps, so Munsell's equal chroma steps come out uneven. CIELAB is the most even there, with a home advantage through its descent from the Adams–Nickerson space.
- **Threshold data give the wrong lightness scale.** They follow Weber's law in log Y, while equal lightness steps follow a compressive scale close to a cube root. Lightness for a picker has to come from appearance data.

## 5. Why CAM16-UCS

| Test | Best | CAM16-UCS | Learnt G |
|---|---|---|---|
| E01: held-out trials, dense data in one plane | learnt G | behind CIEDE2000 and the learnt G | **best** |
| E02: held-out study, 3D | CAM16-UCS (n.s.) | **1.30** | 1.40 |
| E03: correction on CAM16-UCS, held-out study | CAM16-UCS | **1.30** | 1.41 (correction) |
| Final test: Brown 1957 | CAM16-UCS | **1.27** | 1.39 |
| E04: COMBVD | CIEDE2000 (home advantage) | 30.6, close | 36.7 |
| E04: Munsell and OSA-UCS equal steps | CIELAB (home advantage) | middle | middle to poor |

The reasons:
1. **It transfers best to new studies and new groups of observers,** which is what a colour space for everyone needs.
2. **Learnt refinements don't carry over** with the data that are openly available (E03).
3. **It is close to the best formula for larger differences,** the scale of a picker (E04).
4. **It models adaptation and viewing conditions,** and it rests on a small number of parameters on a physiologically motivated structure. That is the likely reason it generalises better than flexible models of a few studies.
5. **It provides what a picker needs:** appearance correlates for lightness, colourfulness and hue. A published extension for the Helmholtz–Kohlrausch effect builds on its revised version (Hellwig & Fairchild 2022).

**Limits of this choice:**
- Where data are dense and come from one protocol, a learnt G is clearly better (E01).
- CAM16-UCS benefits from having been fitted to some of the test data (COMBVD, OSA).
- It does not meet C2 on Brown 1957.
- It is not the most even on Munsell's equal steps.

Brief v2 therefore uses CAM16 as the base, and adds corrections only where human data support them.

## 6. Limitations

- **Data:**
  - The open colour-matching data come from three studies (1942–1971) with six individual observers, five of them in 3D, plus an average of 12.
  - Only one study varies luminance.
  - Hong et al. cover one plane.
  - No experiments of our own are possible.
- **Observer:** all models work in CIE 1931 2° coordinates. Most suprathreshold data and Brown 1957 are 10°.
- **Viewing conditions:** the studies differ in surround and adaptation. CAM16-UCS models this, the learnt fields do not.
- **Large differences:** COMBVD contains mostly small to medium differences, so whether colour space is Riemannian at large scales is untested.
- **Statistics:** several comparisons are not significant. Where criteria were missed or post hoc analyses added, this is stated in the result documents.

## 7. Decisions along the way

All recorded in the protocols before the runs they affected:

| Date | Decision | Where |
|---|---|---|
| 14 Nov 2026 | E01 protocol, success criteria fixed | [E01-E02-metric-prototype.md](experiments/E01-E02-metric-prototype.md) |
| 14 Nov 2026 | E01b exploratory, run 2 declared post hoc | [E01b-gap-exploration.md](experiments/E01b-gap-exploration.md) |
| 15 Nov 2026 | E02 amendment 1: random folds for μ, luminance term, defaults | E02 protocol |
| 15 Nov 2026 | E02 amendment 2: lognormal likelihood, one shared σ | E02 protocol |
| 15 Nov 2026 | E02 amendment 3: final test deferred and run jointly with E03 | E02 protocol |
| 15 Nov 2026 | E03 protocol; amendment 1 adds K0 as post hoc | [E03-cam16-correction.md](experiments/E03-cam16-correction.md) |
| 15 Nov 2026 | E04 protocol (gate) | [E04-suprathreshold-gate.md](experiments/E04-suprathreshold-gate.md) |
| 16 Nov 2026 | Brief v2 approved | [BRIEF-v2.md](../BRIEF-v2.md) |

## 8. Result documents

[E01](experiments/E01-results.md) · [E01b](experiments/E01b-results.md) · [E02](experiments/E02-results.md) · [E03 and final test](experiments/E03-results.md) · [E04](experiments/E04-results.md)

## 9. References

- **E01 data:** Hong et al. (2026). Data on OSF, project k27js.
- **Colour-matching studies:**
  - MacAdam, D. L. (1942). *JOSA* 32(5), 247–274.
  - Brown, W. R. J. & MacAdam, D. L. (1949). *JOSA* 39(10), 808–834.
  - Brown, W. R. J. (1957). *JOSA* 47(2), 137–143.
  - Wyszecki, G. & Fielder, G. H. (1971). *JOSA* 61(9), 1135–1152.
- **CIEDE2000 and COMBVD:** Melgosa, M. et al. (2016). *JOSA A* 33(12), 2289. [Open copy](https://viplab.webs.upv.es/DESCARGAS%20VIPLAB/ART%C3%8DCULOS/JOSAA2016/josaa-33-12-2289.pdf).
- **CAM02-UCS:** Luo, M. R., Cui, G. & Li, C. (2006). *Color Res. Appl.* 31(4), 320–330.
- **STRESS and its F-test:** García, P. A., Huertas, R., Melgosa, M. & Cui, G. (2007). *JOSA A* 24(7), 1823–1829.
- **Revised CAM16 and the Helmholtz–Kohlrausch extension:** Hellwig, L. & Fairchild, M. D. (2022); Hellwig, L., Stolitzka, D. & Fairchild, M. D. (2022). *Color Res. Appl.* Implementation: [colour-science](https://colour.readthedocs.io/en/latest/_modules/colour/appearance/hellwig2022.html).
- **Non-Riemannian colour space:** Bujack, R. et al. (2022). *PNAS* 119, e2119753119.
- **Lineage of CIELAB:** [Springer Encyclopedia of Color Science and Technology](https://link.springer.com/referenceworkentry/10.1007/978-1-4419-8071-7_11).
