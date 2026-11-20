# Project Brief v2: MPCS, a perceptual picker space with adjustable priorities

Approved 16 November 2026. Replaces [BRIEF.md](BRIEF.md) (version 1, kept for the record). Version 1 and the work it led to (Milestones 1–3, experiments E01–E04) are the basis for the changes; section 11 says what carries over.

## 1. Objective

Build an HSL-like colour space for colour pickers, MPCS, with coordinates hue H, saturation S and lightness L, in which the sliders behave the way people perceive colour. Three weights (hue, chroma, lightness) let the user choose which perceptual qualities are kept even and what is given up for them.

**The problem it solves.** In HSL-like perceptual spaces (HSLuv, Okhsl, HCT and others), full saturation is the edge of the sRGB gamut. Because sRGB reaches very different colourfulness at different hues, the hue circle at full saturation is uneven. Measured in CAM16 colourfulness M:
- At CAM16 lightness 40, the weakest hue (green-cyan, M ≈ 35) reaches 40 % of the strongest (red, M ≈ 87).
- At lightness 90 it is 15 % (red, blue and magenta M ≈ 10, yellow-green M ≈ 68).

These spaces trade evenness for reaching every sRGB colour. MPCS trades the other way, by an amount the user sets.

**Further perceptual effects MPCS should correct:**
- **Abney effect:** hue shifts as saturation changes.
- **Bezold–Brücke effect:** hue shifts as lightness changes. On a display picker this means hue constancy along the lightness slider.
- **Helmholtz–Kohlrausch effect:** saturated colours look lighter than greys of the same luminance.

## 2. Parameters

MPCS has six parameters: three coordinates and three weights.

- **Coordinates:** H in [0, 1) (periodic), S in [0, 1], L in [0, 1]. Every point of this box maps to a colour inside the target gamut.
- **Weights:** inputs in [0, 1], normalised plainly, w = input / Σ input. The weights are barycentric coordinates on a triangle with the corners "hue priority", "chroma priority" and "lightness priority"; the centre is the balanced setting. If all inputs are 0, the weights are (⅓, ⅓, ⅓).
- **Reach depends on the weights.** At full lightness weight, every colour of the target gamut is reachable: every hue reaches its gamut edge at every lightness. As the hue and chroma weights rise, the most colourful colours of the strongest hues are given up first. Converting a colour that the current weights can't reach gives S > 1, which the API reports.

## 3. Architecture: two layers

1. **Perceptual layer, device-independent.** Corrected appearance coordinates for any colour, in a fixed reference viewing condition. It contains no gamut.
2. **Picker layer, per target gamut.** The (H, S, L) box, mapped into the gamut of an output space, sRGB first and Display P3 later. The weights act here.
   - H and L have the same perceptual meaning in every gamut.
   - S is relative to the chosen gamut, so the same S is not the same colour in sRGB and in P3.

This keeps version 1's separation of perceptual representation and output gamut, and adds the picker as a gamut-aware view on top. It replaces version 1's rule that the space must not depend on any RGB gamut: the perceptual layer doesn't, the picker layer has to.

## 4. Perceptual layer

**Base: CAM16.** E02–E04 showed CAM16 to be the best available basis for what a picker needs (corrected results, [report](documentation/report-e01-e04.md), section 5):
- chromatic geometry as good as anything learnt from the open data
- a lightness scale with even Munsell value steps
- close to the best formula for larger differences
- a model of viewing conditions

Its known weakness is the balance between luminance and chromatic sensitivity at threshold, where a model learnt from the matching data does clearly better (Brown 1957). Building on an existing appearance model is allowed, which replaces version 1's rule against deriving the space from an existing one.
- **Model: the original CAM16** (Li et al. 2017). The revised CAM16 of Hellwig & Fairchild (2022) was checked first and not accepted ([M4-1](documentation/experiments/M4-1-base-check.md)).
- **Open:** the published Helmholtz–Kohlrausch lightness builds on the revised model. How to obtain it on the original model is decided in M4-3.

**Reference viewing condition** (decision of 14 November 2026): D65, CIE 1931 2°, white 100 cd/m², adapting luminance 20 cd/m², average surround. It is configurable later.

**Perceptual correlates, with corrections fitted to human data:**

| Correlate | Definition | Correction | Data (pool) |
|---|---|---|---|
| Perceived hue θ | CAM16 hue | Lines of constant perceived hue across colourfulness and lightness (Abney, Bezold–Brücke) | Hung & Berns 1995; Ebner & Fairchild 1998; unique hues Xiao et al. 2011 |
| Colourfulness c | CAM16 colourfulness M | None planned; checked | LUTCHI; Munsell chroma; OSA-UCS |
| Lightness ℓ | CAM16 lightness including Helmholtz–Kohlrausch, J_HK (Hellwig, Stolitzka & Fairchild 2022) | Model as published; validated, refitted only if the data require it | Fairchild & Pirrotta 1991; Sanders & Wyszecki 1964; Wyszecki 1967; Zhang 2023; Munsell value |

**Not modelled:** effects of absolute luminance (Hunt and Stevens effects) and of changing viewing conditions. The picker works at one viewing condition.

**Corrections describe perception, not preference, and are always on.** None of them costs reach in sRGB:
- **The hue corrections** only bend the lines of constant hue inside the gamut.
- **The Helmholtz–Kohlrausch lightness** is a shear of lightness that depends on colourfulness. It is invertible for each hue, and no sRGB colour comes out lighter than white. In Hellwig & Fairchild's model at the reference viewing condition, white has J_HK = 101.4 and the maximum in sRGB is 101.7, a near-white colour. Saturated yellow comes out at 97.7, cyan at 96.2 (computed 16 November 2026).

The weights act only on what does cost reach (section 5).

## 5. Picker layer and the weights

**The map, for given weights and gamut,** invertible by construction:
- ℓ = f_L(L): monotone.
- θ = f_H(H; S, L): a monotone circle map, corrected so that constant H means constant perceived hue.
- c = S · c₁(θ, ℓ): c₁ is the colourfulness at S = 1.

**Why trade-offs exist.** Without a gamut, all three objectives could be met at once: use the corrected correlates directly. The conflicts come only from fitting a box onto the irregular gamut. Version 1 anticipated this ("do not assume a strict trilemma"). Two requirements cost reach:
- equal colourfulness across hue
- the same S meaning the same colourfulness at every lightness

Without a counterweight, both are met perfectly by a space of greys. So the surface c₁ is defined as **the most colourful surface the requirements allow,** in two steps.

1. **Evenness across hue,** at each lightness, as a lower envelope over hue:

       log c_θ(θ, ℓ) = min over θ′ of [ log c_max(θ′, ℓ) + k_θ · d(θ, θ′) ]

   - c_max(θ, ℓ) is the gamut's reach in colourfulness, precomputed as a table.
   - k_θ is the largest allowed rate of change of log colourfulness around the circle.
   - k_θ = 0 gives an evenly colourful circle (HPLuv-like). No bound gives each hue its gamut edge (HSLuv-like).
   - The envelope is the exact maximum under that bound. It is computed directly, without optimisation, in milliseconds, so it can be recomputed for any weights at run time, also in JavaScript. A smooth version (soft minimum) avoids kinks.

2. **Consistency across lightness,** as a plateau:

       c₁(θ, ℓ) = min( c_θ(θ, ℓ), P )

   - Wherever the gamut reaches the level P, S = 1 means exactly colourfulness P. Near black and white, where the gamut narrows, S = 1 falls back to what is reachable.
   - A strict version (the same colourfulness at every lightness) is impossible, because the gamut narrows to a point at black and white; it would collapse to grey. This replaces an envelope across lightness in an earlier draft, which collapsed for that reason.

**Two controls, from the weights:**

| Control | Strength | At strength 1 | At 0 |
|---|---|---|---|
| Colourfulness even across hue (k_θ) | s_θ = w_H + w_C = 1 − w_L | every hue equally colourful at the same S and L | each hue reaches its gamut edge |
| Consistency across lightness (P) | s_ℓ = w_C | S = 1 is one colourfulness level over the widest lightness range | no plateau |

*Superseded by M5-8 (20 November 2026): the weights now name the quantities being worked with; see the amendments.*

**What the corners mean:**
- **Lightness corner, (0, 0, 1):** full reach. L is perceived lightness and every hue keeps its whole range at every lightness: HSLuv's idea, with corrected hue and Helmholtz–Kohlrausch lightness.
- **Hue corner, (1, 0, 0):** an evenly colourful hue circle at every lightness. S is relative to that lightness's even level.
- **Chroma corner, (0, 1, 0):** an even circle, and S means the same colourfulness across lightness as far as the gamut allows.

**Mapping to parameters:**
- k_θ = K (1 − s_θ) / s_θ.
- P falls from no plateau at s_ℓ = 0 to its lowest level at s_ℓ = 1. That level is to be defined in the prototype, for example the largest colourfulness that the even circle reaches over the middle half of the lightness range.
- K and the plateau rule are set by eye with hue strips at the corners and centre of the triangle.

**This mapping is a proposal to test,** not a result. Section 14.11 of version 1 applies: evaluate corners, edges and centre against all objectives, and check whether the controls behave as intended.

**Open questions for the prototype:**
- **Hue spacing:** equal steps in CAM16 hue angle, in hue quadrature (unique hues equally spaced), or in perceived difference along the ring at S = 1. It costs no reach, so it could also be what the hue weight adds beyond the even circle.
- **The lightness weight:** in this scheme it acts only by making room, through the other two. Whether it should also have a positive effect of its own is open.
- **The S axis:** colourfulness M, chroma C or saturation s as its quantity. Saturation would keep the L slider purer near black.

## 6. Data

No new experiments (decision of 15 November 2026). Existing open data from the pool are used to fit the corrections (section 4) and to validate. The licence policy of the register applies: the library ships code and fitted parameters, never measurement data.

## 7. Evaluation

For corners, edge midpoints and centre of the weight triangle:

1. **Slider purity and evenness,** measured in the corrected correlates:
   - change of the other attributes along each slider
   - unevenness of steps along each slider
   - consistency of S across hue and lightness
2. **Perceptual corrections against held-out data:**
   - hue constancy (constant-hue sets not used for fitting)
   - Helmholtz–Kohlrausch matches
   - equal steps (Munsell, OSA-UCS)
3. **Local uniformity:** small slider steps measured in CAM16-UCS, with the E02–E04 bench (ellipsoids, COMBVD) as a check.
4. **Reach:** the fraction of the sRGB gamut (by volume in CAM16-UCS) reachable at the given weights.
5. **Mathematical quality:** round trip, continuity, smoothness of c₁, behaviour at the neutral axis, black and white.
6. **Visual check:** hue strips at fixed S and L, as in the comparison with HSL, HSLuv, Okhsl, HCT and HSL\*.
7. **Comparisons:** HSL, HSLuv, HPLuv, Okhsl, HCT and HSL\*.

No claim of perceptual superiority without supporting results.

## 8. Software

- **Research code:** Python with uv, as now.
- **Production:** a small library for JavaScript and Python. The perceptual layer and the gamut table are precomputed per target gamut; the picker layer is computed at run time.
- **API sketch:**

      toRGB(H, S, L, weights, gamut = "srgb")
      fromRGB(rgb, weights, gamut = "srgb")   # S > 1 marks colours these weights can't reach

## 9. Milestones

Done:
- **M1:** research and architecture.
- **M2:** data pipeline.
- **M3:** metric prototype (E01–E03).
- **Suprathreshold gate:** E04.

New:

| Milestone | Content | Deliverable |
|---|---|---|
| M4 | Perceptual layer: base model (M4-1 done: original CAM16), hue correction, H–K lightness on the original model, inverse; possibly a correction of the luminance-to-chroma balance at threshold | Corrected correlates with validation |
| M5 | Picker layer: gamut table, c₁ envelope, weight controls, calibration of K, evaluation across the weight triangle | Python prototype with hue strips and measures |
| M6 | Output: sRGB, then Display P3; handling of S > 1 | End-to-end conversions |
| M7 | Production library: JavaScript and Python, tests, performance, documentation | Usable library |

## 10. Working rules

Carried over from version 1:
- reproducible experiments
- explicit assumptions
- provenance of data
- no combining incompatible measurements without justification
- interpretable models before complex ones
- small steps with review before large implementation decisions

Changed:
- **Building on an existing appearance model (CAM16) is allowed.** What MPCS adds must be supported by human data and evaluation.

## 11. What carries over from version 1

The evidence behind this brief, and why it builds on CAM16, is summarised in the [report on E01–E04](documentation/report-e01-e04.md).

- **Data pipeline and register:** loaders, provenance, licence analysis.
- **Evaluation bench:**
  - ellipsoid measures, noise floors, leave-one-study-out
  - COMBVD STRESS with F-test, OSA-UCS and Munsell equal steps
  - path lengths and geodesics
- **Findings that shape version 2:**
  1. CAM16 is the best available basis for chromatic geometry, the lightness scale and larger differences, but not for the luminance-to-chroma balance at threshold (E02–E04, corrected).
  2. A metric learnt from the open threshold data does not transfer better than CAM16-UCS (E03).
  3. No compression of distance is needed at COMBVD's scale (E04).
  4. Threshold data give the wrong lightness scale for equal steps (E04), so lightness is defined by appearance, not by thresholds.
- **The learnt metric G:** no longer the foundation, but kept as a check of local uniformity.

## 12. Amendments

- **17 November 2026:**
  - A scale error in the CAM16-UCS code invalidated the CAM16 results of E01–E04. After rerunning, section 4's rationale for CAM16 is reworded: no longer "best on held-out studies and on Brown 1957", but best for chromatic geometry, the lightness scale and larger differences, with a weakness in the luminance-to-chroma balance at threshold.
  - M4-1 did not accept the revised CAM16, so the base is the original CAM16.
  - The objective and the weight scheme are unchanged.
- **17 November 2026 (M4-2):**
  - A fitted correction of CAM16 hue did not transfer between data sets, so it was not adopted.
  - By the user's decision, the perceived hue θ is taken from OKLab: the OKLab hue angle, combined with CAM16 lightness and colourfulness, and blended into CAM16 hue near the neutral axis.
  - The perceptual layer is therefore CAM16 for lightness and colourfulness, and OKLab for hue ([M4-2](documentation/experiments/M4-2-hue-correction.md)).
- **17 November 2026 (M4-3):** the picker's lightness is ℓ = J + f(h) · C^0.587, the published Helmholtz–Kohlrausch formula (Hellwig, Stolitzka & Fairchild 2022) applied unchanged to the original CAM16's J, C and h. Without it, CAM16 rates chromatic colours 4–6 lightness units too dark on three classic data sets; with it, most of that error is removed, at essentially no cost in sRGB reach ([M4-3](documentation/experiments/M4-3-hk-lightness.md)).
- **17 November 2026 (M4-4):**
  - CAM16 is used with full adaptation to the white (D = 1), so that sRGB greys have zero colourfulness, and OKLab hue is monotone in CAM16 hue down to the grey axis.
  - By the user's decision, S = 1 at full reach uses the outer gamut boundary with OKLab hue: all sRGB colours are reachable, and the output is clipped to sRGB. Clipping is invisible above lightness 20. Below it, the S = 1 surface must be built conservatively in M5 ([M4-4](documentation/experiments/M4-4-layer-and-gamut.md)).
- **17 November 2026 (M5):**
  - **Picker layer prototyped and evaluated** ([M5-1](documentation/experiments/M5-1-picker-prototype.md), [M5-4](documentation/experiments/M5-4-evaluation.md)).
  - **Calibration:** K = 0.004 per degree. The plateau is log-linear between the largest and smallest level, with no constant.
  - **Lightness scale:** ℓ = f_L(L), with L the CIELAB L* of the grey of equal lightness ℓ.
  - **White:** c₁ tapers to zero over the last 0.5 units of ℓ, so L = 1 is white.
  - **Gamut table and reach:** a 0.25° table with peak-keeping interpolation, giving full sRGB reach at the lightness corner except near-white tints.
  - **Evaluation:** MPCS is the only picker space tested in which colours that look equally light get the same L. Its hue constancy is OKLab's, with no advantage on independent data.
- **17 November 2026 (user decisions):**
  - sRGB is the only target gamut for now; Display P3 is dropped from M6.
  - S is clamped to [0, 1], both as input to the picker and when converting colours into it. Colours a weight setting can't reach therefore get S = 1, i.e. the most colourful reachable colour at their hue and lightness.
- **17 November 2026 (M5-6):**
  - **Hue spacing (user decision):** H follows the Munsell hue pages (equal-appearing hue steps), with H = 0 at 5R.
  - **The lightness weight** keeps its mechanism, and its meaning is "lightness first": every lightness keeps its whole colour range, as in HSLuv and Okhsl.
  - Both open questions of section 5 are settled ([M5-6](documentation/experiments/M5-6-hue-spacing.md)).
- **20 November 2026 (M5-7, user decision):** the Helmholtz–Kohlrausch increment fades out below CAM16 J₀ = 30: ℓ = J + g(J/J₀) · f(h) · C^0.587, with g smoothstep. Below the darkest test colour in the four H–K data sets (J 21) the formula was an untested extrapolation that made dark saturated colours far too dark: at L = 0.1, the rim of the lightness corner had mean L* 3.2 against the grey's 10; it now has 8.2. J₀ was first set to 21, then raised to 30 by the user after a sweep. The whole increment is also scaled by a strength of 0.87, the mean of the best fits to the three classic sets (post hoc; the user judged no correction to look most uniform on their display, against the data). Together: Fairchild & Pirrotta RMS 4.17 → 4.30, Wyszecki 1967 1.58 → 1.75, Sanders & Wyszecki 2.28 → 1.56. The M5-4 rerun showed a cost of the fade: Munsell value CV 0.067 → 0.120. The user kept J₀ = 30 ([M5-7](documentation/experiments/M5-7-hk-dark-fade.md)).
- **20 November 2026 (M5-8, user decision): weights name the quantities you work with.** The hue weight keeps S comparable as H moves, the lightness weight as L moves, and the chroma weight keeps the range of S. Strengths, with normalised weights: s_θ = w_H / max(w_H + w_C, w_L), s_ℓ = w_L / max(w_L + w_C, w_H). Evenness across lightness is per hue. Corners: (0, 1, 0) full range (the old lightness corner), (1, 0, 0) even hue circle (unchanged), (0, 0, 1) S comparable along L for each hue (new), (1, 0, 1) even across hue and lightness (the old chroma corner). This replaces the M5-6 meaning of the lightness weight ([M5-8](documentation/experiments/M5-8-weight-mapping.md)).
- **20 November 2026 (naming, user decision):** the device-independent base space (the "perceptual layer": CAM16 lightness with the Helmholtz–Kohlrausch correction, CAM16 colourfulness, OKLab hue) is named **aLCh26**, "appearance LCh", version 2026. The version fixes its constants; a change of viewing condition or correction would give a new version. The picker space built on it, with H, S, L and the weights, is named **mHSL**, "modulated HSL". MPCS remains the name of the project. Definition: [documentation/colour-space.md](documentation/colour-space.md).
