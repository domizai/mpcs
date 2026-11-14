# Colorimetric reference and viewing conditions

Milestone 1, step 1.4. Draft for review, 14 November 2026. Answers brief questions 4 (reconciling illuminants and viewing conditions) and 5 (reference colorimetric system), as far as they concern the metric G. Marks V, C and P as in the [dataset register](../datasets/register.md).

## Summary

- **Stimulus description:** CIE 1931 2° XYZ in absolute units (cd/m²). This is the system all discrimination data are given in, and the one the output spaces are defined in.
- **Reference white:** D65, defined as chromaticity x 0.3127, y 0.3290, the same definition sRGB, Display P3 and BT.2020 use.
- **Viewing condition:** a separate, explicit input, never folded into the colour coordinates. G is a function of the stimulus *and* the adaptation state.
- **Reconciling datasets:** each dataset is assigned a documented adaptation state. A first fit uses only data whose adaptation states can be reconciled with a simple, testable assumption, and the assumption is tested on the one dataset measured under two illuminants.
- **Secondary system:** CIE 2006 cone fundamentals, used for sensitivity checks where spectral data exist. It is not the primary system, because the classic data can't be converted into it exactly.

## 1. Which observer

The candidates are the CIE 1931 2° observer, the CIE 1964 10° observer, and the CIE 2006 (CIE 170) physiological observer with its 2° and 10° variants.

| Criterion | CIE 1931 2° | CIE 1964 10° | CIE 2006 2° |
|---|---|---|---|
| Native system of the discrimination data | All classic sets and Hong (V, C) | Huang 2012 only (P) | Hong's calibration only (V) |
| Field size of the experiments | Most use about 2° (V) | Brown 1957 (10°), Huang | – |
| Known accuracy | Underestimates sensitivity at short wavelengths; this has been documented since Judd's 1951 correction | Better for large fields | Most accurate, based on cone fundamentals |
| Output spaces (sRGB, P3, BT.2020) | Defined in it | No | No |
| Licence of the tables | CC BY-SA 4.0 (V) | CC BY-SA 4.0 (V) | CC BY-SA 4.0 (V) |

**Recommendation: CIE 1931 2°.** The decisive reason is practical. The classic datasets give only tristimulus values or chromaticities, not spectra. Converting them to another observer would require the spectra, so any conversion would be approximate. It would also add an error that depends on how metameric the stimuli were, which we can't estimate. The output spaces are defined in 1931 XYZ as well.

The cost is the known inaccuracy of the 1931 functions in the blue. Stimuli in that region are less well specified, and G will look noisier there than it is. Two ways to keep this visible:

1. For data with spectral information (Hong's display primaries are on OSF; Koenderink's display is characterised in the paper), compute the stimuli in both CIE 1931 and CIE 2006 and compare the fitted metrics. The difference is a lower bound on the colorimetric uncertainty.
2. Report residuals by region. If the blue region stands out, this effect is the first explanation to check.

Brown 1957 and Huang 2012 used 10° fields. Brown's data are given in 1931 (2°) coordinates and can't be recomputed (V for field size, P for coordinates). Both are validation sets anyway, and the field-size mismatch is recorded with them.

## 2. Reference white

The perceptual space is defined relative to a reference white. D65 is the obvious choice: it is the white of sRGB, Display P3 and BT.2020, and it is close to the adapting grey in Hong 2026 (x 0.306, y 0.326, V).

D65's chromaticity can be stated in two slightly different ways:

| Source | x | y |
|---|---|---|
| sRGB, Display P3, BT.2020 (via CSS Color 4), 4 decimals | 0.3127 | 0.3290 |
| Computed from the CIE D65 and 1931 tables, 1 nm, 360–830 nm (V) | 0.31273 | 0.32902 |

**Recommendation: use 0.3127, 0.3290 exactly.** The output spaces map white to that chromaticity. If the perceptual space used the 5-decimal value, sRGB white would sit at a small but non-zero chroma, which would break the neutral axis for every output. The difference of about 3·10⁻⁵ in xy is far below any discrimination threshold.

## 3. Absolute luminance

The brief defines lightness "relative to the viewing conditions and reference white". The data show why absolute luminance still matters for G.

- Discrimination depends on absolute luminance, not only on luminance relative to white. The datasets span 1 to 117 cd/m² (C), and thresholds measured at 1 cd/m² can't be assumed to scale like those at 100 cd/m².
- In the domain check (`research/data-processing/domain_uniformity.py`, C), Brown & MacAdam's ellipsoids vary five to six times more across centres in linear XYZ than in coordinates with log luminance. That fits roughly Weber-like behaviour over their range of 1 to 37 cd/m². How far this holds near black is not covered by the data.

**Recommendation:** store stimuli in absolute XYZ (cd/m²). The reference viewing condition defines the luminance of the reference white, so relative values follow by division. The project still has to fix that luminance (see section 5).

## 4. Adaptation states of the discrimination datasets

A metric measured under one adaptation state isn't automatically valid under another. This is the core of brief question 4. The table records what is known (V unless marked).

| Dataset | Adapting field | Luminance | Surround | Mode |
|---|---|---|---|---|
| MacAdam 1942 | 42° surround at Illuminant C chromaticity, plus the test field itself | test 48, surround 24 cd/m² | bright | aperture |
| Brown & MacAdam 1949 | the test field only | 1.1–37 cd/m² (C) | dark | aperture |
| Brown 1957 | near-white surround | test about 17, surround 8.9 cd/m² | bright | aperture |
| Wyszecki & Fielder 1971 | 40° white surround (chromaticity not verified) | test 12, surround 6 cd/m² | bright | aperture |
| Wright 1941 | the test field only | 75 td | dark | aperture |
| Hong 2026 | grey background near D65 | background 117 cd/m², stimuli about 95 cd/m² | bright | rendered objects |
| Regan 1994 | black background, noisy patches | 7.6–17 cd/m² | dark | display |
| Luo & Rigg, Alder, Huang, RIT-DuPont | light booth, Illuminant C, D65 or A | not given in open sources | bright | surface |

Three groups stand out:

1. **Dark surround, self-adapted** (Brown & MacAdam, Wright, Regan). The observer adapts mainly to the stimulus itself. These data describe discrimination when the reference colour *is* the adapting state. That is a different condition from a colour seen against a neutral surround.
2. **Bright, roughly neutral surround** (MacAdam 1942, Brown 1957, Wyszecki & Fielder, Hong). Closest to the brief's idea of a colour seen relative to a reference white. MacAdam's surround was at Illuminant C chromaticity, which is not D65, and it did not change with the test colour. Danilova & Mollon (2025) point out that the observer's adaptation therefore differed between test colours (V).
3. **Surface colours in a booth.** Adapted to the booth illuminant. These are second-tier data anyway.

## 5. Reconciling different conditions

**Step 1: the reference viewing condition.** The space needs a reference condition in which G is defined. Proposal: D65 white, a white luminance of 100 cd/m², a neutral surround of medium luminance (about 20 % of white), and the observer adapted to that surround. The value 100 cd/m² is a convention and close to Hong's conditions. The project needs to confirm it, because it fixes the meaning of "lightness relative to white".

**Step 2: chromatic adaptation as an explicit, testable map.** Data measured under another white (Illuminant C for MacAdam, Luo & Rigg; A and D65 for Alder) are carried over to the reference condition with a chromatic-adaptation map φ, which assigns each stimulus its corresponding colour under the reference. If discrimination is assumed to carry over with adaptation, the metric transforms as

    G_ref(φ(c)) = J_φ(c)⁻ᵀ G_data(c) J_φ(c)⁻¹.

That assumption is not self-evident. It can be tested: Alder 1982 measured ellipses under D65 and under A with the same method. If the transformed A ellipses agree with the D65 ellipses, the assumption holds for that range.

For φ itself, the simplest physiological form is a von Kries scaling of cone signals. It is a diagonal matrix in cone space, so J_φ is constant. The project's own corresponding-colour data (Breneman 1987, Luo & Rhodes 1999) can test it. Published adaptation transforms such as CAT16 come from colour appearance models; they serve as comparison baselines, not as the default.

The difference between Illuminant C (x 0.3101, y 0.3162) and D65 is small. For the near-threshold data under C, the correction is expected to be minor, but it should be applied rather than ignored.

**Step 3: what can't be reconciled yet.** Dark-surround, self-adapted data (group 1) and bright-surround data (group 2) describe different states of the visual system. No simple map carries one into the other. Proposal:
- Treat the surround type as a covariate of the dataset: separate scale factors at minimum, and possibly a separate shape term if the data demand it.
- Report the fit for both groups separately before pooling them.
- Let the brief's reference condition (group 2) set the definition; group 1 informs the shape where group 2 has no data, above all along the luminance direction.

**Step 4: absolute luminance.** Datasets at 1 to 117 cd/m² are not rescaled to a common luminance. Their luminance is an input to G, and the domain of validity of the fitted G is stated in absolute terms. Brown & MacAdam is the only threshold-level dataset spanning a luminance range (1.1–37 cd/m²), so the luminance dependence of G is constrained only there.

## 6. Decisions (14 November 2026)

1. Reference viewing condition: D65 white at 100 cd/m², neutral medium surround.
2. Primary observer CIE 1931 2°, with CIE 2006 used only for sensitivity checks.
3. Dark-surround data enter as a separate group with their own scale factor, and are reported separately before pooling.

## Sources

The sources for verified facts are listed in the [dataset register](../datasets/register.md#sources-used-for-verification). In addition:
- CIE data tables (cie.co.at/datatable): CIE 1931 2°, 1964 10°, CIE 2006 LMS, D65, Illuminant C. Licence CC BY-SA 4.0.
- W3C CSS Color 4: definitions of sRGB, Display P3 and BT.2020 primaries and white.
