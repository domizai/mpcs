# Dataset register

Milestone 1, step 1.2. Draft for review, 14 November 2026.

This register lists the psychophysical datasets available to the project and assesses them for the first modelling goal: learning the local perceptual metric G(c) in dP² = dcᵀ G(c) dc. Datasets for hue, lightness and suprathreshold evaluation are listed in section 7 and will be reviewed in detail later.

## Key findings

1. **The pool is a useful index, but its metadata can't be trusted as it stands.** Three of the datasets it labels as JND data are not threshold data. Its ellipses for Hong et al. (the brief's "Hong 2025"; version of record 2026) are internal-noise ellipses about 2.5 times smaller than the thresholds. Koenderink 2026 is suprathreshold, about ten times threshold. Its "Huang 2012" table comes from a grey-scale study at about 3 ΔE, not from the threshold paper it cites. Unit conventions and experimental conditions are wrong for several more datasets (section 5).
2. **Threshold-level evidence for G comes in three kinds**, which differ in scale and must not be pooled without care:
   - the scatter of colour matches (MacAdam 1942, Brown & MacAdam 1949, Brown 1957, Wyszecki & Fielder 1971)
   - threshold procedures (Hong 2026, Regan 1994)
   - adjustment to a just-noticeable step (Wright 1941)

   The often-quoted rule "1 JND ≈ 3 standard deviations of matching" is only implied in MacAdam's paper; nobody has measured it.
3. **Only the colour-matching studies from 1949 to 1971 are three-dimensional**, with two to twelve observers each. No open modern 3D threshold dataset exists. Hong 2026 is the only modern, dense set with raw trials, and it covers one isoluminant plane.
4. **Viewing conditions differ widely.** The aperture colours seen in colorimeters, the surface colours seen in light booths and the rendered objects on displays come with different field sizes, surrounds, luminances and states of adaptation. These differences are documented per dataset below.
5. **Licences.** The classic data have no licence, and Hong's data on OSF declare none. The library should ship code and fitted parameters, not data (section 6).

## Sources and how far to trust them

The starting point is the pool [color-perception-datasets](https://github.com/Grkmyldz148/color-perception-datasets), pinned at commit `9d5c315` (8 November 2026; see `research/datasets/sources.yaml`). It is a secondary compilation by a single maintainer, who also develops a competing colour space (helmlab) and collected one of the datasets (HelmlabFB) himself. Many tables were transcribed by OCR from the original papers or from Wyszecki & Stiles (1982). We use the pool as an index and keep its files untouched. Facts that matter are checked independently.

We have no access to paywalled papers. Verification used publisher abstracts, open-access papers, an open thesis, author copies and APIs (Crossref, PubMed, eLife, OSF); see the source list at the end. Every statement carries one of these marks:

- **V**: verified against an open primary or authoritative source.
- **C**: checked numerically by us on the pool's data.
- **P**: taken from the pool's metadata only, not yet verified.

## 1. Types of evidence

The brief requires that different kinds of measurement are not mixed. For the metric they fall into five groups, which need different loss functions.

| Code | Kind of measurement | What it measures | Relation to G |
|---|---|---|---|
| **M** | Colour-matching precision | Standard deviation of repeated matches to a fixed reference; the ellipse is the 1-SD contour | Proportional to the local metric, with an unknown factor relative to a threshold |
| **T** | Threshold procedure (forced choice or staircase) | The stimulus difference at a defined detection rate | Constrains G directly; with raw trials a psychometric likelihood can be fitted (brief 14.4 B) |
| **A** | Adjustment to a just-noticeable step | The step an observer sets to be just visible | Constrains G along the probed directions, with the observer's own criterion |
| **S** | Small suprathreshold differences | Pairs of roughly 1 to 5 ΔE judged against a grey scale, an anchor pair or a standard pair | Local enough to fit an ellipse, but well above threshold; the shape may differ from threshold data |
| **D** | Suprathreshold difference scaling | Ratings of larger differences | Constrains integrated distances, not G; for validating the finished space only |

M, T and A are the core evidence for G. S is a second tier: useful for checking shape, risky for fitting absolute size. D is not used to fit the metric.

The factor between M and a threshold is not established. MacAdam's paper implies that a JND is about three times the standard deviation, and that figure is widely repeated. CIE TN 001:2014 notes that the factor depends on how the JND is defined; at 50 % detection it is about 1.18 (V). Zhao & Wei (2025) list four definitions in current use (V). The model will therefore estimate one scale factor per dataset and compare only shapes across datasets.

Viewing mode is a second axis, independent of the type. An open review by Luo (2002) separates aperture data (MacAdam, Brown & MacAdam, Brown, Wyszecki & Fielder) from surface-colour data and reports large differences between the two (V).

## 2. Candidate datasets for G

| Dataset | Type | Dimension | Centres | Observers | Viewing | Luminance | Native coordinates | Proposed role |
|---|---|---|---|---|---|---|---|---|
| MacAdam 1942 | M | 2D, constant luminance | 25 | 1 (P. G. Nutting Jr.) (V) | 2° field, monocular, artificial pupil; 42° surround at Illuminant C chromaticity (V) | test 48 cd/m², surround 24 cd/m² (V) | xy; a, b, θ | Train (2D) |
| Brown & MacAdam 1949 | M | 3D | 38 | 2 (WRJB, DLM) (V) | 2°, monocular, dark surround (V) | 1.1–37 cd/m² (C) | (x, y, l), 3×3 g | Train, core 3D set |
| Brown 1957 | M | 3D | 22 (+1 at 2°) | 12, averages only (V) | 10°, binocular, near-white surround 8.9 cd/m² (V) | 10–22 cd/m² (C), mean 4.9 ft-L (V) | (x, y, l), 3×3 g | Held-out validation |
| Wyszecki & Fielder 1971 | M | 3D at one luminance | 28 | 3 (GF, AR, GW) (V) | bipartite field with 3° halves, binocular, 40° white surround at 6 cd/m² (V) | 12 cd/m² (V) | (x, y, l₃), 3×3 g | Train or validate; scaling unresolved (section 4) |
| Wright 1941 | A | 1D steps along lines in xy | 35 lines | 4 (Wright on all lines, 3 others on 6) (V) | 2° square field, dark surround (V) | 75 td (V) | positions on xy lines | Validation (direction-wise) |
| Hong et al. 2026 | T | 2D, isoluminant plane through grey | raw trials, about 12,000 per observer | 8 (V) | 3-alternative oddity; three rendered 2.5° objects for 1 s on an 18°×10° grey background (V) | plane at 95 cd/m² (C), background 117 cd/m² (V) | model plane → linear RGB → XYZ, exact (C) | Train (raw trials) |
| Regan, Reffin & Mollon 1994 | T | 2D, isoluminant (u′v′) | 3 per observer | 5 normal (+22 colour-deficient) | staircase on a 4.3° C-shaped target in luminance noise, black background (V) | patches 7.6–17 cd/m² (V) | u′v′ axis, ratio, angle | Validation only |
| Koenderink et al. 2026 | S, about 5 CIEDE2000 units (V) | 3D | 35 (RGB 0.2–0.8) | 8, median after rescaling (V) | 5° disk in 10° annulus, dynamic mosaic surround, dark room (V) | display white 112 cd/m² (V) | γ-encoded display RGB | Check of suprathreshold shape |
| Luo & Rigg 1986 | S | 2D (+Y) | 132 | several source sets, rescaled with 400+ grey-scale pairs (V) | surface colours | Y 1.7–78 % (C) | xy | Shape check |
| Alder et al. 1982 | S | 2D (+Y) | 81 (42 D65, 39 A) | panels of 19–24 (V) | paint and textile samples, ratio to a standard pair (V) | Y 1.6–78 % (C) | xy | Shape check; only set under two illuminants |
| Huang et al. 2012 (grey-scale study) | S, mean ΔE 3 (V) | 3D, no L–chroma cross terms | 17 | 9 (V) | printed samples, D65 booth (P) | L\* 37–87 (C) | CIELAB₁₀ | Validation |
| RIT-DuPont (Alman 1989, Berns 1991) | S, anchor ΔE\*ab ≈ 1 (P) | 3D (tolerance vectors) | 19 | about 50 per phase (P) | painted samples, D65 simulator (P) | L\* 14–82 (C) | CIELAB, T50 per direction | Validation |

### Which measurements are 2D and which 3D

Near threshold, full 3D local metrics come only from the three colour-matching studies: Brown & MacAdam 1949, Brown 1957 and Wyszecki & Fielder 1971. Above threshold, Koenderink 2026, Huang 2012 and RIT-DuPont give 3D ellipsoids. **No open modern dataset measures 3D discrimination thresholds.** The luminance direction of G therefore rests on matching data from 1949 to 1971. This is one of the main scientific risks of the project.

Wyszecki & Fielder measured all 28 centres at the same luminance, so their data constrain the luminance direction of G but not how G changes with luminance. Only Brown & MacAdam (about 1.5 decades of luminance), the surface-colour sets and Koenderink cover a luminance range.

MacAdam 1942, Luo & Rigg, Alder, Hong and Regan give 2D ellipses at constant luminance. Such an ellipse constrains the *restriction* of G to that plane, tᵀ G t for t in the plane. It is not the 2×2 block of G's inverse, and the loss must be written accordingly. Wright 1941 constrains G only along the measured lines.

### Which measurements are independent

- The PGN rows in Brown & MacAdam 1949 are MacAdam 1942 data mapped to new centres, not new measurements. They are dropped from that set.
- MacAdam 1942, Brown & MacAdam 1949 and Brown 1957 share the method (scatter of colour matches) and partly the authors. Observers differ.
- Luo & Rigg 1986 re-analyses older surface-colour data, including BFD. BFD-P is also part of COMBVD. Fitting on one and testing on the other is not a held-out test.
- Alman 1989 and Berns 1991 in the pool are the same RIT-DuPont experiment, which is also part of COMBVD.
- MacAdam 1974 and OSA-UCS 1974 come from the same OSA committee work.
- Hong 2026 and Koenderink 2026 come from different labs and are independent of the classic sets and of each other.

### Open datasets outside the pool

A search of OSF, Zenodo, Dryad and GitHub found these. They have not yet been checked in detail.

| Dataset | What it measures | Dimension | Data and licence |
|---|---|---|---|
| Danilova & Mollon 2016, Proc. R. Soc. B 283:20160164 | Hue and saturation discrimination thresholds in a scaled MacLeod–Boynton diagram | 2D, isoluminant | Dryad, doi:10.5061/dryad.76gg2, CC0 |
| Hedjar, Toscani & Gegenfurtner 2025, JOSA A 42(5) | Hue and chroma JNDs in the four DKL quadrants, rendered objects vs flat discs, 12 observers | 2D | Zenodo record 20038216, CC BY 4.0 |
| castleCSF (Ashraf, Mantiuk, Chapiro & Wuerger 2024) | Compilation of detection thresholds along cone directions, including achromatic, on backgrounds of varying luminance and chromaticity | effectively 3D | github.com/gfxdisp/castleCSF; repository MIT, data from many papers |
| Ponting, Morimoto & Smithson 2023 | Surface-colour discrimination of rendered objects along 8 hue directions | 2D | Zenodo record 7521047 (13 GB, mostly images), CC BY 4.0 |

castleCSF is the only one that reaches into the luminance direction at many adaptation levels. Its thresholds are for detecting a pattern on a uniform background, that is, discriminating the background from background plus increment. That is close to what G describes, but it depends on spatial frequency and on adaptation to the reference itself, so it would need its own treatment.

The threshold study by Huang et al. in JOSA A 29:883 (2012; 893 printed pairs, 16 observers, mean ΔE\*ab,10 of 1.1) would be a valuable surface-colour threshold set, but its data are not open (V).

## 3. Dataset entries

Fields follow the brief (section 5). Licence status for all entries is in section 6.

### MacAdam 1942

- **Citation:** MacAdam, D. L. (1942). Visual sensitivities to color differences in daylight. *JOSA* 32(5), 247–274. doi:10.1364/JOSA.32.000247
- **Observer:** one, P. G. Nutting Jr.; over 25,000 matches (V).
- **Method:** standard deviation of repeated colour matches (V).
- **Stimulus and viewing:** 2° field divided by a biprism, monocular, 2.6 mm artificial pupil. Test field about 48 cd/m². 42° surround at about 24 cd/m², at the chromaticity of Illuminant C (V).
- **Colorimetry:** CIE 1931 2°, xy; luminance constant within each ellipse.
- **Data:** 25 ellipses (centre, a, b, θ) as tabulated in Wyszecki & Stiles, Table 2(5.4.1); identical values in colour-science (V).
- **Limitations:** one observer; 2D only. The surround was not at the test chromaticity, so the observer's adaptation differed between reference colours (Danilova & Mollon 2025, V).

### Brown & MacAdam 1949

- **Citation:** Brown, W. R. J. & MacAdam, D. L. (1949). Visual sensitivities to combined chromaticity and luminance differences. *JOSA* 39(10), 808–834. doi:10.1364/JOSA.39.000808
- **Observers:** WRJB and DLM (V).
- **Method:** ellipsoids derived from the scatter of trichromatic matches (V).
- **Stimulus and viewing:** 2° field, monocular, natural pupil, dark surround (V).
- **Colorimetry:** CIE 1931 xy plus l = 0.2·log₁₀ Y with Y in cd/m², as tabulated by Wyszecki & Fielder (V). Whether this is Brown & MacAdam's own definition could not be checked. 38 centres between 1.1 and 37 cd/m² (C).
- **Data:** g-matrices and cross-sections from Wyszecki & Stiles, Table I(5.4.2), transcribed by OCR (P).
- **Limitations:** two observers, who disagree by a factor of 2 to 3 in some coefficients (P). There is no ellipsoid for centre 8 / DLM (P). According to the book's note, the printed a and b were corrected after Brown (1952) but the g-coefficients were not, so they disagree at a few centres (P).

### Brown 1957

- **Citation:** Brown, W. R. J. (1957). Color discrimination of twelve observers. *JOSA* 47(2), 137–143. doi:10.1364/JOSA.47.000137
- **Observers:** 12 (V). Only averages are tabulated, unweighted and weighted, not individual observers (P).
- **Method:** distribution of matching errors (V).
- **Stimulus and viewing:** 10° field, binocular, near-white surround at about 8.9 cd/m². Centre 13 was also measured at 2° (V). Test luminance 10–22 cd/m² per centre (C), average 4.9 ft-L ≈ 17 cd/m² (V).
- **Colorimetry:** given in CIE 1931 (2°) coordinates although the field was 10°.
- **Limitations:** averages hide the variation between observers; mismatch between field size and colorimetric observer; a few misprinted θ, a, b in the book (P).

### Wyszecki & Fielder 1971

- **Citation:** Wyszecki, G. & Fielder, G. H. (1971). New color-matching ellipses. *JOSA* 61(9), 1135–1152. doi:10.1364/JOSA.61.001135
- **Observers:** GF, AR, GW (V).
- **Method:** precision of colour matching, the same kind of data as MacAdam's (V). Repeated sessions showed large differences within the same observer; the authors call them "remarkable discrepancies" (V, quoted by Funt & Roshan 2021).
- **Stimulus and viewing:** bipartite field with 3° halves, binocular; 40° white surround at 6 cd/m²; all test colours at 12 cd/m² (V).
- **Colorimetry:** (x, y, l₃) with l₃ = 0.2156 for all centres.
- **Limitations:** a single luminance level; unresolved scaling between g and the printed axes (section 4); within-observer instability, which sets a floor on any fit.
- **Related:** "Color-difference matches", *JOSA* 61(11), 1501–1513, uses a suprathreshold equal-difference task. It is not in the pool (V).

### Wright 1941

- **Citation:** Wright, W. D. (1941). The sensitivity of the eye to small colour differences. *Proc. Phys. Soc.* 53(2), 93–112. doi:10.1088/0959-5309/53/2/301 (not open access).
- **Observers:** Wright measured 35 lines. Three other observers repeated six of them, and their data were rescaled (V).
- **Method:** starting from a match, the observer set a step judged just noticeable, in both directions, repeatedly (V).
- **Stimulus and viewing:** 2° square field split horizontally, 75 td, dark surround (V; Pointer 1972 thesis).
- **Data:** step sizes at positions along lines in xy and in the Breckenridge–Schaub chart (P).
- **Limitations:** 1D information only; rescaled observers; transcribed from scans.

### Hong et al. 2026

- **Citation:** Hong, F., Bouhassira, R., Chow, J., Sanders, C., Shvartsman, M., Guan, P., Williams, A. H. & Brainard, D. H. (2026). Comprehensive characterization of human color discrimination thresholds. *eLife* 14:RP108943. doi:10.7554/eLife.108943. Paper CC BY 4.0 (V). Earlier bioRxiv versions are CC BY-NC-ND (V).
- **Observers:** 8 with normal colour vision (Ishihara), aged 22–30, two of them experimenters (V). About 6,000 adaptive trials per observer are used for the model fit, plus about 6,000 validation trials at fixed levels (V).
- **Method:** three-alternative oddity task, threshold at 66.7 % correct. A Wishart-process model fits a smooth field of internal-noise covariances; threshold ellipses are derived from it by simulation (V).
- **Stimulus and viewing:** rendered matte objects of 2.5°, each in a cubic room, on an 18°×10° grey background at 117 cd/m² (x 0.306, y 0.326); 1 s presentation; fixed adaptation to grey; viewing distance 189 cm (V).
- **Colorimetry:** isoluminant plane through the monitor grey, defined with CIE 2006 cone fundamentals. Model coordinates map linearly to linear monitor RGB and to CIE 1931 XYZ through the published calibration (C). In CIE 1931 Y the plane is not quite flat: 92.5 to 98.1 cd/m² across the grid (C).
- **Data (OSF k27js):** raw trials per session and pooled, threshold ellipses (7×7 grid, 120 bootstraps), noise ellipses (fine grid), fitted model, calibration (V). No data licence declared (V). Analysis code MIT (V).
- **Limitations:** 2D only, one adaptation state, one luminance level; rendered objects rather than uniform patches.

### Regan, Reffin & Mollon 1994

- **Citation:** Regan, B. C., Reffin, J. P. & Mollon, J. D. (1994). Luminance noise and the rapid determination of discrimination ellipses in colour deficiency. *Vision Research* 34(10), 1279–1299. Author's copy openly available (V).
- **Observers:** 5 with normal colour vision, 22 colour-deficient (P).
- **Method:** staircases in u′v′; the gap could be in one of four positions, but subjects were told not to guess and missing answers counted as errors. Threshold = mean of the last 6 of 11 reversals; ellipses from 20 directions (V).
- **Stimulus and viewing:** C-shaped target 4.3° wide with a 1° gap, made of patches whose luminance varied randomly between 7.6 and 17.0 cd/m², on a black background, binocular (V).
- **Limitations:** few normal-observer ellipses at three centres. The luminance noise deliberately masks the luminance direction.

### Koenderink et al. 2026 (suprathreshold)

- **Citation:** Koenderink, J., van Doorn, A., Braun, D. I. & Gegenfurtner, K. R. (2026). An empirical three-dimensional metric field for color space. *JoV* 26(9):3. doi:10.1167/jov.26.9.3. CC BY 4.0 (V). Preprint doi:10.64898/2026.03.09.710376.
- **Observers:** 8: the four authors (aged 64 and over) and four naive younger lab members (V).
- **Method:** adjustment to the first notable qualitative difference, with bracketing, along 7 orientations (14 extents). A minimum-volume ellipsoid is fitted to the extents. The regions are about an order of magnitude larger than discrimination thresholds, radii about 5 CIEDE2000 units (V).
- **Stimulus and viewing:** 5° disk inside a 10° reference annulus, dynamic mosaic surround of natural object colours, darkened room, binocular. The display was measured (MacBook Liquid Retina XDR, white 112 cd/m², γ about 2.4) (V).
- **Data:** appendix table of medians across observers after each was rescaled to a common norm. No per-observer data published (V). One cell differs between preprint and journal version (V).
- **Limitations:** suprathreshold; rescaled median; display gamut only; two preprint versions describe different display calibrations (V).

### Luo & Rigg 1986

- **Citation:** Luo, M. R. & Rigg, B. (1986). Chromaticity-discrimination ellipses for surface colours. *Color Res. Appl.* 11(1), 25–42. doi:10.1002/col.5080110107
- **Method:** ellipses derived from existing acceptability and perceptibility data of surface colours, rescaled with over 400 new pairs at 70 centres judged against a grey scale (V). The authors found relative sizes within the earlier datasets in error by a factor of two or more (V).
- **Data:** 132 ellipses, Illuminant C (P).
- **Limitations:** a compilation with rescaling; overlaps with BFD-P in COMBVD.

### Alder et al. 1982

- **Citation:** Alder, C., Chaing, K. P., Chong, T. F., Coates, E., Khalili, A. A. & Rigg, B. (1982). Uniform chromaticity scales: new experimental data. *J. Soc. Dyers Colour.* 98, 14–20. doi:10.1111/j.1478-4408.1982.tb03602.x
- **Method:** paint and textile samples. Observers rated each difference as a ratio to a standard pair within the same set; panels of 19–24 observers; 536 pairs under D65, 531 under A (V).
- **Data:** 42 ellipses under D65 and 39 under A (P).
- **Limitations:** size of the differences not stated in open sources; the raw file contains duplicated rows (section 5).

### Huang et al. 2012 (grey-scale study)

- **Citation:** Huang, M., Cui, G., Melgosa, M., Sánchez-Marañón, M. et al. (2012). Testing uniform colour spaces and colour-difference formulae using printed samples. *Color Res. Appl.* 37(5), 326–335. doi:10.1002/col.20689 (V). The pool cites the JOSA A threshold paper instead.
- **Method:** grey-scale assessment of 446 printed pairs around 17 CIE colour centres, average ΔE of 3; each pair assessed 27 times by 9 observers (V).
- **Viewing:** D65 light booth, CIE 1964 10° colorimetry (P).
- **Limitations:** suprathreshold; no cross terms between lightness and chroma were fitted (P).

### RIT-DuPont (Alman 1989, Berns 1991)

- **Citation:** Berns, R. S., Alman, D. H., Reniff, L., Snyder, G. D. & Balonon-Rosen, M. R. (1991). Visual determination of suprathreshold color-difference tolerances using probit analysis. *Color Res. Appl.* 16(5), 297–316. doi:10.1002/col.5080160505. Alman, D. H. et al. (1989). *Color Res. Appl.* 14(3), 139–151.
- **Method:** pairs compared with an anchor pair of about 1 ΔE\*ab; probit analysis gives T50 per direction (P).
- **Viewing:** painted samples, D65 simulator (P).
- **Limitations:** design and results in CIELAB; same experiment as COMBVD's RIT-DuPont subset.

## 4. Numerical checks of units and conventions

The pool's metadata describes the scaling of several columns wrongly, so we derived it from the data (`research/data-processing/check_units.py`; coverage figures from `coverage.py` in the same folder). For datasets that give both the g-matrix and the printed constant-luminance cross-section (θ, a, b), the scale k with g = column × k follows from a = 1/√(k·λ_min) of the 2×2 xy block.

| Dataset | Result | Conclusion |
|---|---|---|
| Brown & MacAdam 1949 | k = 1.00·10⁴ (IQR 0.98–1.03·10⁴); θ agrees to 0.2° (median); all 75 full 3D matrices positive definite | g = column × 10⁴; the metadata says "divide by 10⁴". The pool computes l₀ from foot-lamberts, while Wyszecki & Fielder use cd/m². This only shifts l by a constant and does not affect g. Ten rows differ from their printed ellipse by more than 10 % or 5°. Five are the inconsistencies documented in the book (centres 5, 9, 16, 18, 27; a and b corrected after Brown 1952, g not). Five are undocumented (c7, c12, c22, c38 DLM; c21 WRJB), at 11–18 % in one axis or 5.3°, consistent with rounding of small printed axes. The g-matrix is used. |
| Brown 1957 | k = 0.997·10⁴ (IQR 0.99–1.00·10⁴); all 46 matrices positive definite | g = column × 10⁴. Exactly the six book misprints documented by the pool deviate (c5, c12, c13 at 2°, c15 straight; c13 at 2°, c22 weighted). The g-matrix is used. |
| Wyszecki & Fielder 1971 | k = 128 (IQR 127–130) if a is ×10⁻³, or 1.28·10⁴ if a is ×10⁻⁴; θ agrees to 0.3° | Consistent within the table, but off from any power of ten by a constant factor of 1.28. Either the printed a and b are defined differently from the g-matrix, or a column is mislabelled. **Unresolved; absolute size not usable until clarified.** Shape and orientation are usable. |
| Hong 2026 | a = √λ_max(Σ), b = √λ_min(Σ) exactly | The pool's Σ is the model's internal-noise covariance (OSF `Noise_ellipses_subN.csv`), not the threshold. The 66.7 % threshold ellipse is about 2.5 times larger in radius and has no closed-form relation to Σ. The authors give it separately (`Thres_ellipses_subN.csv`, 7×7 grid) (V). Measured on the data: threshold/pool radius ratio 2.55 (5–95 % range 2.49–2.61) at all 392 grid points. On the held-out validation trials, the authors' threshold contour wᵀΣ⁻¹w = 1 gives about 66 % correct at d ≈ 1, so the contour definition holds (C; `research/data-processing/check_hong.py`). |
| Koenderink 2026 | all 35 Σ positive definite; semi-axes along the grey axis grow from 0.016–0.028 at RGB 0.2 to 0.030–0.057 at RGB 0.8 | Plausible. The pool's table matches the preprint; the journal version differs in one cell (Σ₁₂ at RGB 0.2/0.8/0.2: 555 vs 5955), unresolved (V). Units are γ-encoded RGB. |
| MacAdam 1942 | a 0.00085–0.0096, b 0.00035–0.0023 (xy units) | As expected for 1-SD matching ellipses. |
| Luo & Rigg 1986, Alder 1982 | a 0.003–0.026 | Three to ten times larger than MacAdam, consistent with suprathreshold origin. |

## 5. Problems found in the pool

None of these is a reason to drop the pool, but together they mean nothing in it can be used without a check.

**Claims about the pool as a whole**

- The README says every dataset has a `raw/` folder with untouched originals. Many do not, including all classic ellipse sets (MacAdam 1942, Brown & MacAdam, Brown 1957, Wyszecki & Fielder, Wright, Huang, Regan, Koenderink). Their only source is the transcription in `canonical.csv`. (C)
- The README says all canonical CSVs use CIELAB. The discrimination sets use xy, (x, y, l), u′v′, a model plane or display RGB. (C)
- The README says every dataset was verified digit by digit. Several audit notes in the metadata record that earlier "verified" claims were false. For Wyszecki & Fielder, an initial "0 errors" was followed by 7 errors found later. Verification claims are therefore treated as P.
- The metadata contains leftovers from the maintainer's own projects (references to "judges", "ColorBench", "perceptia", local paths such as `/Volumes/...`). The cited source PDFs are not available.

**Labels: what counts as JND**

- Hong 2026: the "JND ellipses" are internal-noise ellipses, about 2.5 times smaller than the thresholds (section 4). The title and the author initials in the citation are wrong, and the Zenodo copy the pool mentions does not exist. (V)
- Koenderink 2026 is labelled JND. The paper itself says its regions are about an order of magnitude larger than thresholds. (V)
- "Huang 2012" cites the JOSA A threshold paper, but the data (17 centres, 9 observers, 446 pairs) are from the grey-scale study in *Color Res. Appl.* 37(5) with an average ΔE of 3. (V)
- MacAdam 1942 is described as JND ellipses ("the inside of the ellipse is the threshold of indistinguishability"). They are standard deviations of colour matching. (V)
- Luo & Rigg and Alder are labelled JND. Both are suprathreshold surface-colour data. (V)

**Units and conditions**

- Brown & MacAdam 1949 and Brown 1957: the metadata says to *divide* the g columns by 10⁴; the data show they must be *multiplied*. (C)
- Wyszecki & Fielder 1971: the ellipse-axis columns are called `a_x1e3` in the CSV and `a_x1e4` in the metadata, and the g scaling is given as "multiply by 0.01". Neither fits the data (section 4). (C) The field is given as "1.3° vs 4°"; open sources describe a bipartite field with 3° halves, viewed binocularly, with the surround at 6 cd/m². The task is called "suprathreshold"; it is matching precision. (V)
- Wright 1941: the pool says the observer set "a constant step slightly larger than JND" at about 100 td. The observer set a step judged just noticeable, at 75 td. (V) Two observers' identities in the pool are guesses.
- Alder 1982 is said to replicate MacAdam's method. It used ratio judgements of surface pairs against a standard pair. (V)
- Hong 2026: the display white is given as about 300 cd/m². The calibration in the same folder and on OSF gives 190.7 cd/m². (C, V)
- Koenderink 2026: the display is "assumed" to be sRGB. The journal version reports a measured display. (V)
- COMBVD: the metadata gives "CIE 1931 2°" for all pairs. The tristimulus values in the raw file use three different whites. The D65 white (0.9481, 1, 1.0733) is the CIE 1964 **10°** value, which covers 3,065 of 3,813 pairs (all of Leeds, RIT-DuPont and Witt, and most of BFD-P). The C white (0.9807, 1, 1.1823) is the 1931 2° value (200 pairs). A third white, "M" (548 pairs), matches no standard illuminant. The observer cannot be converted without spectra, so the loader records it per pair. (C)
- Munsell renotation ("real" subset): chip 2.5Y 8/20 lies on the CIE 1931 spectrum locus, which is physically implausible for a paint sample. (C)
- MacAdam's observer PGN is "Perley G. Nutting Jr." in one file and "Pinkneey" in another. Wyszecki & Fielder's abstract names P. G. Nutting Jr.; "Pinkneey" has no source. (V)

**Licence statements**

- Several files assert "public domain, copyright expired" for papers from 1941 to 1971, or "CC BY 4.0 (bioRxiv standard licence)". These claims are unsupported; bioRxiv authors choose their own licence (V). The pool's own CC BY 4.0 covers only its compilation work and cannot grant rights the maintainer does not hold. See section 6.

**Properties to keep in mind**

- Hong in the pool is the output of a fitted model on a 103×103 grid, not measurements. Neighbouring grid points are strongly correlated.
- Brown 1957 used a 10° field, but its chromaticities are given in the CIE 1931 2° system.
- Alder 1982's raw file contains 39 duplicated rows. The pool's canonical file corrects this and keeps the raw file as found.

## 6. Licences for an open-source release

The library will be open source. What matters is what may be redistributed and what that implies for parameters fitted to the data. This is a factual summary for planning, not legal advice; a specialist should review it before release.

**Legal background (V, summarised).** In Switzerland, copyright (URG, SR 231.1, Art. 2 and 4) protects works with individual character, and collections only for their selection or arrangement. Plain measurement values usually fall outside that. Switzerland has no special database right. The EU does (Directive 96/9/EC): a 15-year right for databases that required substantial investment in obtaining, verifying or presenting the data. The CJEU ruled that generating the data does not count as such investment (C-203/02). Because the CIE is based in Vienna, EU rules may apply to its tables.

**Pool datasets, grouped by terms**

| Group | Datasets | Terms | Consequence |
|---|---|---|---|
| Open licence | Koenderink 2026 (paper and appendix tables CC BY 4.0, V); natural objects 2024, Cherepkova 2025, Klabes 2024, Zhang 2023, Manalansan 2025 (CC BY 4.0, P); xkcd (CC0) | Redistribution with attribution | Unproblematic |
| Open paper, unlicensed data | Hong 2026: the eLife paper is CC BY 4.0, but the OSF project declares no licence (V); code MIT | Research use is fine; redistribution unclear | Ask the authors for an explicit data licence |
| Values from publications, no licence stated | All classic discrimination sets (MacAdam, Brown & MacAdam, Brown, Wyszecki & Fielder, Wright, Regan, Huang, RIT-DuPont), Hung & Berns, Ebner & Fairchild, Pointer, MacAdam 1974, the H–K sets, Bartleson | No licence; the pool's "public domain" claims are unsupported | Use for research. Don't ship the tables in the library; fetch them at build time. |
| Third-party extractions, licence unspecified | Luo & Rigg, Alder, Alman, Xiao, Fairchild & Chen, Fairchild & Johnson (via coloria-dev); LUTCHI, corresponding colours, Asano (Zenodo uploads without licence) | Unclear | As above, with extra caution |
| Restrictive terms | SPCD 2023 (research only); CIE 224:2017 (non-commercial scientific use); Munsell renotation via RIT ("All Rights Reserved" on the source page) | Not compatible with an open-source release | Never ship. SPCD and CIE 224 are not needed anyway. |
| Pool's own work | Compilation, schemas, metadata | CC BY 4.0 | Attribute the pool if we use its transcriptions |

**Reference colorimetry (V)**

| Data | Source | Terms |
|---|---|---|
| CIE 1931 2° and 1964 10° colour-matching functions, CIE 2006 LMS (2°, 10°), CIE 2015 XYZ (2°, 10°), illuminants D65 and C | CIE data tables at cie.co.at, each with a DOI (e.g. 1931: 10.25039/CIE.DS.xvudnb9b; D65: 10.25039/CIE.DS.hjfjmt59) | CC BY-SA 4.0. Redistribution allowed with attribution; adapted tables (e.g. resampled) must stay CC BY-SA. |
| Same functions from CVRL (cvrl.org), including finer sampling | CVRL | No licence, only "free" and a copyright notice. Use the identical CIE copies instead. |
| D65 white point | CIE 015:2018 (paid) | Computed from the CIE tables (1 nm, 360–830 nm): 2° x 0.31273, y 0.32902; 10° x 0.31382, y 0.33100. The fifth decimal depends on range and step, so the method must be documented. |
| sRGB, Display P3, BT.2020 parameters | W3C CSS Color 4 (W3C Software and Document License); ICC registry for P3 (no licence); ITU-R BT.2020 (free download, reuse terms limited to non-commercial) | Take all three from CSS Color 4; cite ITU and IEC as the normative sources. |
| colour-science library | github.com/colour-science/colour | Code BSD-3-Clause. Bundled data inherit the rights of their sources, so take data from the originals. |

**Proposed policy.** The library ships code and fitted parameters, not measurement data. Research data are fetched by script from pinned sources. CIE tables, if they ship at all, go in a separate data file under CC BY-SA 4.0 with attribution. Whether fitted parameters count as an adaptation of the data they were fitted to (relevant for CC BY-SA and the EU database right) is a question for the legal review.

## 7. Other datasets in the pool

Not used for fitting G. Listed by what they could contribute later; all entries are P unless marked.

| Use | Datasets | Notes |
|---|---|---|
| Hue (constant hue, unique hues) | Hung & Berns 1995 (CRT, 156 chips); Ebner & Fairchild 1998 (15 hue centres, 306 samples); Xiao et al. 2011 (unique hues, 185 observers, raw XYZ); Munsell renotation 1943 | Appearance judgements, not discrimination; natural validation sets for the hue objective. Xiao's licence is unspecified. |
| Chroma and colourfulness | LUTCHI (Luo et al. 1991, magnitude estimation of lightness, colourfulness, hue); Munsell chroma; OSA-UCS spacing | Very few direct chroma-scaling sets. LUTCHI is the main one; its licence is unspecified. |
| Lightness and brightness | Fairchild & Chen 2010 (HDR lightness scaling); Fairchild & Pirrotta 1991, Sanders & Wyszecki 1964, Wyszecki 1967, Zhang 2023 (Helmholtz–Kohlrausch effect); Munsell value | Brightness of chromatic colours depends on chroma (H–K), which bears on how lightness interacts with chroma. |
| Suprathreshold differences (type D) | COMBVD (BFD-P, Leeds, RIT-DuPont, Witt; 3,813 pairs); MacAdam 1974 and OSA-UCS 1974; He 2022 (3D-printed spheres) | Validation of finished distances. COMBVD uses three different whites. |
| Excluded from geometry work | HelmlabFB (uncalibrated phone and laptop screens, collected by the pool's maintainer); SPCD 2023 (image pairs, research-only licence) | Uncontrolled viewing, or images rather than colour stimuli. |
| Chromatic adaptation | Breneman 1987; Luo & Rhodes 1999 corresponding colours; Fairchild & Johnson 1999 | Needed to reconcile datasets measured under different whites (brief question 4). |
| Observers and colorimetric reference | Asano et al. 2016 (151 individual observers' colour-matching functions); CIE 170-2 cone fundamentals | Variation between observers sets a floor on how well any single-observer metric can fit. |
| Gamut and domain | Pointer 1980 (real surface colours, Illuminant SC); MacAdam 1935 optimal colours | Domain limits for G and the transform. |
| Spectral reflectances | CIE 224:2017 TM-30 samples (non-commercial terms); natural objects 2024 (CC BY) | Not perceptual data. |
| Not relevant to geometry | Bartleson 1960 and Smet 2010 memory colours; Klabes 2024 lighting preference; Cherepkova 2025 contrast preference; Lu 2023 skin colour; Manalansan & Webster 2025 warm–cool; World Color Survey; xkcd colour names; Regan 1994 colour-deficient observers | Preference, memory, naming or colour-deficient vision. |

## 8. Open points for review

1. **Core training data for G.** Proposal: the type M, T and A sets only. Type S (Luo & Rigg, Alder, Huang, RIT-DuPont, Koenderink) is used to check shape, not fitted, because its scale and possibly its shape differ from threshold data.
2. **Scale per dataset and observer.** Matching SDs, thresholds and adjustment steps differ in absolute size, and the conversion between them is not established. The fit should estimate one scale factor per dataset (and per observer where available) and compare only shapes across sets. This needs your agreement, because it gives up any claim about the absolute size of a JND from pooled data.
3. **Wyszecki & Fielder scaling.** Until the factor of 1.28 is explained, only the shape of these ellipsoids is used.
4. **Hong 2026 raw trials.** Decided: downloaded in Milestone 2 (about 10 MB needed, see the experiment protocol) and used for research only. Since the library ships no data, no licence request to the authors is needed.
5. **No open 3D threshold data.** The luminance direction of G depends on three colour-matching studies from 1949 to 1971. Should castleCSF (detection thresholds) be examined as a modern supplement?
6. **Legal check.** Before any data, or parameters fitted to it, ship with an open-source release, a specialist should review section 6. This register is not legal advice.

**Decided on 14 November 2026:** no synthetic data generated from existing models (the approach used for OKLab), because that would derive the space from CAM16 and IPT. The first prototype uses the existing human data. Whether to run an experiment of our own is decided after Milestone 3, once it is clear where G is least constrained. Points 1, 2 and 5 continue in [docs/theory/metric-model.md](../theory/metric-model.md).

## Sources used for verification

- Pool: github.com/Grkmyldz148/color-perception-datasets, commit 9d5c315.
- Publisher abstracts and metadata via the DOIs above, Crossref (api.crossref.org) and PubMed (PMID 22673417).
- Hong et al.: api.elifesciences.org/articles/108943; api.osf.io/v2/nodes/k27js; github.com/fh862/ellipsoids_public; github.com/BrainardLab/wppmpy_public.
- Koenderink et al.: doi:10.1167/jov.26.9.3 (PMC13549400); api.biorxiv.org record for doi:10.64898/2026.03.09.710376.
- Pointer, M. R. (1972). PhD thesis, Imperial College London. spiral.imperial.ac.uk/handle/10044/1/20223.
- CIE TN 001:2014, *Chromaticity difference specification for light sources*. files.cie.co.at/Pubs/TN/CIE_TN_001-2014.pdf.
- Funt, B. & Roshan, E. (2021). *JoV* 21(12):11. doi:10.1167/jov.21.12.11.
- Danilova, M. V. & Mollon, J. D. (2025). *JOSA A*. doi:10.1364/JOSAA.545292.
- Zhao & Wei (2025). *Color Res. Appl.* doi:10.1002/col.22962.
- Luo, M. R. (2002). Review in *Review of Progress in Coloration* (SDC), open at sdc.org.uk.
- Regan, Reffin & Mollon (1994), author's copy at vision.psychol.cam.ac.uk/jdmollon/papers/.
- CIE data tables at cie.co.at/datatable (licence in each dataset's metadata); W3C CSS Color 4; colour-science repository.
