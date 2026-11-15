# E04: the suprathreshold gate

Draft for review, 15 November 2026. Nothing has been run. This is the third gate of the Milestone 1 proposal: before any coordinate work, do distances built from G predict suprathreshold differences and equal-step scales, with or without a compression of distance? The gate was moved forward for the colour picker. A slider step is several times threshold, and that is where risk 1 applies (colour space may not be Riemannian at large scales; weights and risks, section 2).

## Questions

1. **Which G carries large steps best?** All candidates are compared, as decided on 15 November 2026 (option 3).
2. **Is a compression of distance needed,** d → f(d) with f concave, as Bujack et al. (2022) suggest? It would be a documented layer on top of G, not part of G.
3. **Gate outcome:**
   - (a) G as it is
   - (b) G with a compression layer
   - (c) the picker's scales built on appearance data instead of G, the proposal's fallback

## Data

Loaders from Milestone 2; none of these data were used to fit any G in E01–E03.

| Set | Content | Observer | Use |
|---|---|---|---|
| COMBVD | 3,813 pairs with visual differences ΔV, four subsets (BFD-P, Leeds, RIT-DuPont, Witt) | 10° for 3,065 pairs, 2° for 200, unknown for 548 | Differences: STRESS, compression |
| OSA-UCS | 558 samples, 344 neighbour pairs defined as equal steps | 10°, D65 | Uniformity of equal steps |
| Munsell renotation | 2,734 chips; steps in value, chroma and hue | 2°, illuminant C | Uniformity of equal steps; research use only |

**Not independent for every candidate.**
- **CIEDE2000** was developed on COMBVD: the "combined" data set, with the same four subsets and 3,813 pairs.
- **CAM02-UCS,** on which CAM16-UCS's uniform space builds, was fitted to those small-difference data together with large-difference sets that include OSA data.
- Sources: Melgosa et al. 2016 (JOSA A 33:2289) and Luo, Cui & Li 2006 (Color Res. Appl. 31:320), via open copies and secondary sources; the full composition of CAM02-UCS's large-difference set is not verified.
- So COMBVD and OSA-UCS are training data for these two formulas. They serve as benchmarks there, not as fair competitors. Munsell may be independent of both, but this is not verified.

## Candidates

| ID | Distance | Notes |
|---|---|---|
| CIELAB | Euclidean ΔE\*ab | classic reference |
| CIEDE2000 | the formula ΔE00 | benchmark, fitted to COMBVD |
| CIEDE2000-G | path length under the local CIEDE2000 metric (E02-3) | shows what integrating a metric does to ΔE00 |
| OKLab | Euclidean | |
| CAM16-UCS | Euclidean ΔE′ | benchmark, built on data including COMBVD and OSA |
| A0 | path length under the constant G of E02-4 | lower reference |
| A2 | path length under A2 with luminance term (E02-4) | learnt from data only |
| K3, K0 | path length under the E03 corrections on top of CAM16-UCS | K0 labelled post hoc as in E03 |

**Hong's G (E01) can't enter.** It is defined only in Hong's isoluminant display plane, and essentially none of these pairs lie in it. My suggestion of 15 November to include it was mistaken.

**Path length.** The length of the straight line in u = (x, y, log₁₀ Y) under G, with 32 midpoint steps. A straight line in u is not the shortest path (the geodesic), so it overestimates distance. On a subsample (300 COMBVD pairs; all Munsell multi-step series used below), the geodesic is also computed by optimising 8 interior points of the path. The difference is reported, because it bears on any claim about diminishing returns.

## Viewing conditions and the gap to the training data

The suprathreshold data are relative (white Y = 1); the absolute luminance in the booths is not documented (pipeline, section 4).
- **White luminance:** the MPCS reference, a white of 100 cd/m². Sensitivity check at 30 and 300 cd/m².
- **CAM16-UCS** (base of K0 and K3, and as candidate): adapting white = the data set's white; L_A = 20 % of the white luminance; Y_b = 20; average surround.
- **CIELAB and CIEDE2000:** the data set's white.
- **OKLab:** CAT02 to D65, as in E02-3.

**Known gaps for the learnt models, stated in advance:**
- **Observer:** they are in CIE 1931 2°, while most COMBVD and all OSA data are 10°. Like CIELAB in common practice, the 10° chromaticities are used as given. Results are also reported for the 2° subsets (COMBVD with white C, and Munsell).
- **Adaptation:** A0 and A2 know nothing about chromatic adaptation. They were learnt from observers adapted to roughly illuminant C or dark surrounds, and are applied here unchanged.
- **Luminance range:** the data reach up to 100 cd/m² at the reference white, and the training data to 48 cd/m².

## Measures

- **COMBVD: STRESS** between computed distance and ΔV, with its optimal scale (García et al. 2007). Reported pooled and per subset.
  - Two candidates are compared with the F-test of García et al.: F = (STRESS_A / STRESS_B)². The difference is significant at 95 % if F lies outside the two-sided critical range for (N − 1, N − 1) degrees of freedom.
- **OSA-UCS:** coefficient of variation (CV) of d / lattice step over the 344 neighbour pairs, and STRESS of d against the lattice step.
- **Munsell:**
  - CV of distances for single steps in value (Δ = 1), over all series.
  - CV for single steps in chroma (Δ = 2), over all series.
  - Mean CV within each hue circle (fixed value and chroma; Δ = 2.5 hue), since hue steps at different chroma are not meant to be equal.

  Confidence intervals by bootstrap over series.
- **Compression:**
  - f(d) = d^γ, fitted per candidate on three COMBVD subsets and tested on the fourth (leave one subset out). Held-out STRESS with and without compression is compared by the F-test.
  - γ < 1 means that large differences look smaller than the model's distance: diminishing returns.

## Decision rules (fixed in advance)

1. **Compression.** A compression layer is adopted for MPCS if, in the pooled held-out COMBVD predictions:
   - for both CAM16-UCS and A2, compression improves STRESS significantly (F-test)
   - with γ < 1 in at least three of the four held-out subsets

   Otherwise there is no compression layer. The fitted γ and its spread over subsets are reported either way.
2. **A G passes the gate** if its COMBVD STRESS, with compression where rule 1 adopts it, is not significantly worse than CIEDE2000's (F-test). CIEDE2000 is the standard for colour differences and was fitted to these data, so this bar is conservative. The OSA-UCS and Munsell measures are reported alongside, not used as criteria.
3. **Gate outcome:**
   - **(a) or (b):** at least one G passes, with (b) if rule 1 adopts compression.
   - **(c):** no G passes. The picker's scales are then built on appearance data (Munsell, OSA-UCS) instead of G.

   Which passing G MPCS uses is decided afterwards, taking into account the brief's rule against deriving the space from an existing one (section 12).

## What the gate won't show

- Whether the space is uniform for the picker's specific slider paths. That needs the coordinate transformation of Milestone 4.
- Anything about very large differences: COMBVD's differences are mostly small to medium, and the Munsell series are made of single steps.
- How much of the learnt models' result is due to the gaps above (observer, adaptation, luminance). Only the 2° subsets and the luminance sensitivity check give partial evidence.

## Effort

Small:
- one script, with loaders and models already in place
- path integrals for about 10,000 distances per candidate, which takes minutes
- the geodesic check on the subsample
