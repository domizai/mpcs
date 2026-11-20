# M5-7: fading the Helmholtz–Kohlrausch correction in the dark

20 November 2026. Protocol written before the change. It amends the M4-3 decision ("published formula, unchanged").

## Why

In the gallery's hue–saturation discs, the user saw two problems: at L = 0.1 the MPCS discs looked very dark and washed out at every weight setting, and the grey centre looked lighter than the rim. A measurement of the S = 1 rim against the grey centre confirmed it.

| | Grey centre L* | HCT rim L* | MPCS lightness corner, rim L* mean (min) |
|---|---|---|---|
| L = 0.1 | 10 | 10 | 3.2 (1.0) |
| L = 0.5 | 50 | 50 | 41 (34) |
| L = 0.9 | 90 | 90 | 85 (81) |

The cause is the correction's form, ℓ = J + f(h) · C^0.587. The increment depends on chroma but not on lightness, so near black it becomes a large share of the whole lightness: at L* 10 it is about 4 of the grey's 8.4 units of J.

None of the H–K data reach that region. These are the CAM16 J values of the test colours (M4-3 viewing for each set):

| Set | Test colour J | Matching grey J |
|---|---|---|
| Fairchild & Pirrotta 1991 | 21.1–66.6 | 26.1–67.7 |
| Wyszecki 1967 | 47.5–53.6 | 52.4–62.4 |
| Sanders & Wyszecki 1964 | 39.0–45.7 | 41.6–57.7 |
| Zhang et al. 2023 | 21.2–83.9 | 55.0–90.9 |

Below J ≈ 21 the published formula is an extrapolation, and the gallery suggests it overshoots there.

## Change

    ℓ = J + g(J / J₀) · f(h) · C^0.587,   g(x) = 3x² − 2x³ for x < 1, else 1;   J₀ = 21

- **J₀ = 21** is the darkest test colour in the four sets, rounded down. Every data point lies at or above it, so the published prediction is unchanged wherever there are data.
- **g is smoothstep:** g = 0 at black, 1 from J₀ up, with zero slope at both ends. So ℓ has no kink at J₀, and near black the increment fades with J².
- **ℓ stays strictly increasing in J** because dℓ/dJ = 1 + f · C^0.587 · 6x(1 − x)/J₀ ≥ 1, and f(h) > 0 for every hue. The inverse is therefore unique. Above J₀ it is in closed form, as before; below J₀ it is a safeguarded Newton step on J ∈ [0, J₀].
- **No viewing-condition dependence:** J₀ is fixed in J units.

**Disclosure:** J₀ and the shape of g were chosen after seeing the gallery. No data constrain the shape below J₀. It is a design choice that removes an unsupported extrapolation; it is not a fitted model of the effect in the dark.

## Checks, fixed before running

1. **H–K data:** rerun `research/experiments/m4/hk_check.py` with the faded variant. Expected: V1 identical on all four sets, because no test colour lies below J₀. Any change means a mistake.
2. **Inverse:** ℓ → J → ℓ round trip on a grid of J 0–100, C 0–120 and all hues. Maximum error below 10⁻⁶.
3. **Gamut table and tests:** rebuild `gamut_srgb_fine.npz`. All existing tests must pass.
4. **Discs:** rim L* against the grey at L = 0.1, 0.5 and 0.9, for HCT and the four MPCS weight settings, before and after. Expected: L = 0.1 moves close to the grey's L* 10; L = 0.5 and 0.9 change little, because their colours lie mostly above J₀.
5. **Gallery:** re-render all figures and look for new kinks or bands near J₀ (L* ≈ 30) in the ramps and fields.

The M5-4 evaluation is not part of this step; it would be rerun separately.

## Results (20 November 2026)

Code: `PerceptualLayer(hk_dark_fade=True)` (the default) in `research/src/mpcs_research/perceptual.py`; `hk_dark_fade=False` gives the published formula everywhere. Scripts: `research/experiments/m4/hk_check.py` (now with a column V1f) and `research/experiments/m5/hk_dark_fade.py`; outputs `research/results/m4/hk_check.txt` and `research/results/m5/hk_dark_fade.txt`.

1. **H–K data: unchanged, as expected.** V1f gives exactly V1's bias, RMS and rank correlation on all four sets (for example Wyszecki 1967 −0.33 / 1.58 / 0.84).
2. **Inverse:** largest J round-trip error 1.1 · 10⁻¹³ over J 0–100, C 0–120 and all hues. ℓ is increasing in J everywhere on the grid.
3. **Gamut table rebuilt** (`gamut_srgb_fine.npz`, largest c_max 94.1). All 144 tests pass.
4. **Disc rims** (S = 1, 72 hues; CIELAB L* mean (min) and mean CAM16 M):

| L (grey L*) | HCT | MPCS lightness, before → after | MPCS balanced, before → after | MPCS hue and chroma, before → after |
|---|---|---|---|---|
| 0.1 (10) | 10.0, M 24.8 | 3.2 (0.8), M 15.5 → **7.3 (5.6), M 21.5** | 4.2 (2.0), M 10.1 → **7.8 (7.0), M 14.7** | 4.6 (2.1), M 8.4 → **8.0 (7.3), M 12.4** |
| 0.2 (20) | 20.0, M 33.0 | 10.8 (4.9), M 24.0 → **14.8 (11.6), M 27.5** | 12.8 (9.2), M 16.0 → **15.7 (14.4), M 18.8** | 13.4 (9.4), M 13.4 → **16.0 (14.5), M 15.8** |
| 0.3 (30) | 30.0, M 40.8 | 20.8 (14.0), M 31.9 → 22.2 (17.6), M 33.2 | 22.8 (19.5) → 23.6 (21.5) | 23.5 (19.7) → 24.1 (21.6) |
| 0.5 (50) | 50.0, M 52.8 | 40.9 (33.5), M 46.7, unchanged | 42.9 (40.1), unchanged | unchanged (chroma corner M 19.9 → 20.3) |
| 0.9 (90) | 90.0, M 29.0 | 85.0 (81.3), M 36.4, unchanged | 86.3 (84.0), unchanged | unchanged |

5. **Gallery:** all figures re-rendered. No band or kink is visible near L 0.3 (J₀) in the ramps, the hue–lightness fields or the discs.

**Reading:**
- **The prediction held only partly.** At L = 0.1 the rim's mean L* rose from 3.2 to 7.3, against the grey's 10, and its colourfulness from 15.5 to 21.5, against HCT's 24.8. It doesn't reach the grey, because at J ≈ 8 smoothstep still keeps about a third of the increment.
- **From L = 0.5 up nothing changes,** because those colours lie above J₀.
- **The washed-out look of the balanced, hue and chroma discs remains.** It comes from evenness across hue (the weakest hue sets the colourfulness), not from the H–K correction.

## Decision (20 November 2026)

The fade is adopted as specified, the user's choice after the diagnosis above. The M4-3 decision is amended: the published formula holds unchanged wherever H–K data exist (J ≥ 21), and fades out below.

*Superseded the same day: J₀ is now 30, see below.*

## Addendum: J₀ raised to 30 (20 November 2026)

**Question:** the user asked whether the fade could start higher, up to J₀ = 50. This is a post hoc sweep, made after seeing the gallery and the results above.

Script: `research/experiments/m5/hk_j0_sweep.py`; output `research/results/m5/hk_j0_sweep.txt`. The rim measure here bisects colourfulness directly on the layer, without the picker's table. At J₀ = 21 it agrees with the picker (7.2 against 7.3).

**H–K data, bias / RMS** (CAM16 J units):

| J₀ | Fairchild & Pirrotta (test J 21–67) | Wyszecki 1967 (47–54) | Sanders & Wyszecki (39–46) | Zhang 2023 |
|---|---|---|---|---|
| published | +1.14 / 4.17 | −0.33 / 1.58 | +1.54 / 2.28 | −15.3 / 17.2 |
| 21 | same | same | same | same |
| 30 | +0.83 / 4.36 | same | same | −15.5 / 17.4 |
| 40 | +0.37 / 4.75 | same | same | −16.0 / 18.2 |
| 50 | −0.11 / 5.13 | same | +1.07 / 1.76 | −17.0 / 19.3 |
| 60 | −0.60 / 5.47 | −0.69 / 1.62 | +0.14 / 1.10 | −18.2 / 20.7 |

**Lightness-corner rim at S = 1, L* mean:**

| Grey L* | published | J₀ 21 | 30 | 40 | 50 | 60 |
|---|---|---|---|---|---|---|
| 10 | 3.0 | 7.2 | 8.1 | 8.7 | 9.0 | 9.2 |
| 20 | 10.4 | 14.5 | 16.1 | 17.2 | 17.9 | 18.3 |
| 30 | 20.3 | 21.9 | 23.9 | 25.4 | 26.4 | 27.0 |
| 50 | 40.4 | 40.4 | 40.4 | 41.5 | 42.9 | 44.0 |

**For comparison, a uniform strength s on the increment** (with the J₀ = 21 fade): at s = 0.9, Fairchild & Pirrotta improves (RMS 4.17 → 4.07) and Sanders & Wyszecki too (2.28 → 1.71); Wyszecki 1967 gets slightly worse (1.58 → 1.68); at s = 0.8 it gets clearly worse (1.98). Not adopted.

**Reading:**
- **Fairchild & Pirrotta is the only set with dark and mid-dark colours.** Its observers saw the effect there. Fading it out up to J 50 raises that set's RMS by 23 %, while the bias moving towards zero hides the colours that are now predicted worse.
- **Most of the visible gain came from the first step** (published → 21). Beyond 30 the dark rims gain about 1 L* more, while the cost on the data grows.
- **J₀ = 30** costs Fairchild & Pirrotta 5 % in RMS (4.17 → 4.36; rank correlation 0.56 → 0.51) and Zhang slightly. The other two sets are unchanged.

**Decision (user, on this recommendation): J₀ = 30.** The disc comparison (`hk_dark_fade.txt`, against the published formula) after rebuilding the gamut table:

| L (grey L*) | MPCS lightness | MPCS balanced | MPCS hue and chroma | HCT |
|---|---|---|---|---|
| 0.1 (10) | 3.2 → **8.2**, M 15.5 → 22.3 | 4.2 → **8.6**, M 10.1 → 15.2 | 4.6 → **8.8**, M 8.4 → 13.0 | 10.0, M 24.8 |
| 0.2 (20) | 10.8 → **16.4**, M 24.0 → 28.8 | 12.8 → **17.1** | 13.4 → **17.3** | 20.0 |
| 0.3 (30) | 20.8 → **24.2**, M 31.9 → 34.7 | 22.8 → 25.2 | 23.5 → 25.6 | 30.0 |
| 0.5 (50) | 40.9, unchanged | 42.9, unchanged | unchanged (chroma corner M 19.9 → 21.3) | 50.0 |
| 0.9 (90) | unchanged | unchanged | unchanged | 90.0 |

All 145 tests pass. The gallery is re-rendered, with no band or kink visible near L 0.4 (J₀ = 30 is the grey at L* ≈ 40).

## Addendum: uniform strength 0.87 (20 November 2026)

**Why:** with J₀ = 30 the user still saw the grey centre of the L = 0.5 disc as slightly lighter than the rim. A breakdown by hue (CAM16 hue sectors, 4–27 colours each) shows no consistent pattern across the three classic sets. Sanders & Wyszecki overpredicts cyan by 4.1 units, Wyszecki 1967 overpredicts cyan but underpredicts yellow and green, and Fairchild & Pirrotta has no cyan colours at all. A hue-specific change is therefore not supported.

**The strength s, a factor on the whole increment:** fitted to each set separately, the best value is 0.88 (Fairchild & Pirrotta), 0.99 (Wyszecki 1967) and 0.74 (Sanders & Wyszecki). The mean, 0.87, is adopted. It is a one-parameter adjustment chosen after seeing the data and the gallery (post hoc).

**Visual check, for the record:** discs and chroma ramps (rim colour to grey at constant hue and L) at strengths 1, 0.87, 0.7, 0.5 and 0 (`hk_strength_discs.py`, `hk_strength_ramps.py`; figures `m5_hk_strength_discs.png`, `m5_hk_strength_ramps_L{30,50,70}.png`). The user judged strength 0 to look the most uniform on their display. That contradicts all three classic sets (M4-3: without the correction, chromatic colours come out 4.4–5.8 units too dark). The difference may come from the viewing: a self-luminous display with a dark surround and smooth gradients, against separate surface-colour patches in the experiments. These figures can't decide it. Making the strength weight-dependent was considered and rejected: the hue and chroma corners need the correction too (it is what keeps lightness constant along the H and S sliders), and H and L should mean the same at every weight setting.

**Decision (user): s = 0.87 for now.** `HK_STRENGTH` in `perceptual.py`; `PerceptualLayer(hk_strength=…)` sets it per layer. The published formula is `PerceptualLayer(hk_dark_fade=False, hk_strength=1.0)`.

**Results** (gamut table rebuilt; 145 tests pass; gallery and strength figures re-rendered):

| Set | Published, bias / RMS | J₀ 30, s 1 | J₀ 30, s 0.87 (now) |
|---|---|---|---|
| Fairchild & Pirrotta | +1.14 / 4.17 | +0.83 / 4.36 | +0.15 / 4.30 |
| Wyszecki 1967 | −0.33 / 1.58 | −0.33 / 1.58 | −1.04 / 1.75 |
| Sanders & Wyszecki | +1.54 / 2.28 | +1.54 / 2.28 | +0.72 / 1.56 |
| Zhang 2023 | −15.3 / 17.2 | −15.5 / 17.4 | −17.0 / 18.9 |

Disc rims at S = 1, L* mean (published → now): lightness corner 3.2 → 8.4 at L = 0.1, 40.9 → 42.0 at L = 0.5, 85.0 → 85.8 at L = 0.9; HCT is at the grey's L* by construction. Mean colourfulness of the lightness-corner rim at L = 0.5: 46.7 → 47.4.

**Cost found in the M5-4 rerun (20 November 2026):** the fade makes the L slider less even for dark chromatic colours. Munsell value CV rises from 0.067 to 0.120 (0.135 with the fade alone; the strength alone gives 0.060). By J₀ it is 0.054 at 10, 0.071 at 15, 0.106 at 21 and 0.120 at 30. The yardstick favours a J-independent increment by construction (Munsell value is defined from luminance), but it is the only data with dark chromatic colours. Details in [M5-4](M5-4-evaluation.md#rerun-20-november-2026).

**Decision (user, 20 November 2026): J₀ stays at 30**, with this cost recorded. J₀ = 15 would bring Munsell value evenness back to about its earlier level (0.071), but would make the dark discs darker again.
