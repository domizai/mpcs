# M5-8: weights that name the quantities you work with

20 November 2026. Requested and approved by the user. Protocol written before the change. It amends brief v2, section 5 (the weights), and the M5-6 decision on the lightness weight's meaning.

## Why

Brief v2 wired the weights by what each one protects:
- **Lightness:** every lightness keeps its full colour range.
- **Hue:** colourfulness is constant around the hue circle.
- **Chroma:** colourfulness is constant around the circle and across lightness.

The strengths were s_θ = w_H + w_C for evenness across hue and s_ℓ = w_C for evenness across lightness.

That is hard to choose with. To change the saturation of a blue, you had to pick the lightness corner. To get a sequential scale across lightness, you had to pick the chroma corner. The user asked for weights that name the quantities being worked with.

## New mapping

**Rule: weight the quantities you move.**
- **Hue weight:** S stays comparable as H moves (equal S, equal colourfulness around the circle).
- **Lightness weight:** S stays comparable as L moves.
- **Chroma weight:** the range of S itself matters, so S = 1 reaches as far into sRGB as possible.

Each evenness costs range, so it is traded against the chroma weight. With weights normalised to sum 1:

    s_θ = w_H / max(w_H + w_C, w_L)        evenness across hue
    s_ℓ = w_L / max(w_L + w_C, w_H)        evenness across lightness

- When the other evenness weight is at most ½, this is the plain trade against chroma, w_H / (w_H + w_C).
- The max(…) keeps both strengths continuous over the whole triangle, including the edge without chroma. A plain ratio would jump from 0 to 1 there when the other weight leaves 0.
- Both strengths stay in [0, 1], so K (M5-2) and the log-linear plateau (M5-3) apply unchanged.

**Evenness across lightness becomes per hue.** The plateau level P is now taken for each hue from its own colourfulness over ℓ 25–75:

    log P(θ) = (1 − s_ℓ) · log P_top(θ) + s_ℓ · log P*(θ)

Here P_top(θ) and P*(θ) are the largest and smallest of c_θ(θ, ℓ) over the band. Before, P was one level for all hues. Without evenness across hue, each hue now keeps its own level. With full evenness across hue, c_θ is the same for every hue, so P(θ) equals the old global level.

**Corners and common choices:**

| Task | Weights | s_θ | s_ℓ | Same as before |
|---|---|---|---|---|
| Fixed hue, change saturation | (0, 1, 0) | 0 | 0 | old (0, 0, 1), full range |
| Only rotate hue | (1, 0, 0) | 1 | 0 | old (1, 0, 0) |
| Lightness ramp of one hue at fixed S | (0, 0, 1) | 0 | 1 | new |
| Hue and lightness move (multi-hue scales) | (1, 0, 1) | 1 | 1 | old (0, 1, 0) |
| Disc at fixed L | (1, 1, 0) | ½ | 0 | old (1, 1, 0) had s_θ = 1, s_ℓ = ½ |
| Hue page, saturation and lightness | (0, 1, 1) | 0 | ½ | new |
| All three | (1, 1, 1) | ½ | ½ | old had s_θ = ⅔, s_ℓ = ⅓ |

`Picker(mapping="v2")` keeps the old mapping and the global plateau, so the M5-1 to M5-7 scripts stay reproducible.

## Checks, fixed before running

1. **Corners reproduce the old ones exactly:** new (0, 1, 0) = old (0, 0, 1), new (1, 0, 0) = old (1, 0, 0) and new (1, 0, 1) = old (0, 1, 0), as identical c₁ tables.
2. **New lightness corner (0, 0, 1):** for every hue, c₁ is nearly constant over ℓ 25–75 (min/max ≥ 0.95), and different hues keep different levels.
3. **Continuity:** s_θ and s_ℓ change by at most 0.05 between neighbouring weights on a 0.01 grid over the triangle, including near the edge without chroma.
4. **Tests:** existing tests updated to the new corner names; all must pass.
5. **Evaluation (M5-4 script) and gallery** rerun with the new mapping. Expected: the columns for (1, 0, 0) unchanged. The full-range corner moves from (0, 0, 1) to (0, 1, 0), the constant-colourfulness corner from (0, 1, 0) to (1, 0, 1), and (0, 0, 1) shows the per-hue plateau.

## Results (20 November 2026)

Code: `strengths()` and `Picker(mapping="tasks")`, the default, in `research/src/mpcs_research/picker.py`. Earlier scripts (calibrations, M5-1 to M5-7 checks) now pass `mapping="v2"` and reproduce their recorded results. Checks: `research/experiments/m5/weight_mapping_check.py` → `research/results/m5/weight_mapping_check.txt`.

1. **Corners reproduce the old ones exactly:** max |Δc₁| = 0 for new (0, 1, 0) against old (0, 0, 1), (1, 0, 0) against (1, 0, 0), and (1, 0, 1) against (0, 1, 0).
2. **New lightness corner (0, 0, 1):** per hue, c₁ over ℓ 25–75 varies by at most 0.7 % (min/max 0.993). The hue levels range from M 22.5 to 52.3.
3. **Continuity:** the largest change of either strength between neighbouring weights on the 0.01 grid is 0.020.
4. **Tests:** 147 pass, including new tests for the corner equivalence, the per-hue plateau and continuity.
5. **Evaluation** (`evaluation.txt`, rerun) **and gallery** (now with five MPCS settings: chroma, hue, lightness, hue + lightness, balanced):

| | (0, 1, 0) chroma | (1, 0, 0) hue | (0, 0, 1) lightness | (1, 0, 1) | (1, 1, 0) | (0, 1, 1) | (1, 1, 1) |
|---|---|---|---|---|---|---|---|
| strengths s_θ / s_ℓ | 0 / 0 | 1 / 0 | 0 / 1 | 1 / 1 | ½ / 0 | 0 / ½ | ½ / ½ |
| S = 1, colourfulness ratio around the circle | 0.37 | 1.00 | 0.43 | 1.00 | 0.58 | 0.43 | 0.62 |
| S = 1, colourfulness ratio across L 0.25–0.75 | 0.50 | 0.50 | 0.86 | 0.86 | 0.50 | 0.64 | 0.65 |
| sRGB reachable (S ≤ 1.02) | 1.00 | 0.18 | 0.28 | 0.09 | 0.34 | 0.53 | 0.25 |
| mean c at S = 1 relative to the gamut | 1.00 | 0.65 | 0.76 | 0.54 | 0.81 | 0.92 | 0.77 |
| Munsell chroma: CV of S step | 0.69 | 0.80 | **0.49** | 0.62 | 0.73 | 0.60 | 0.68 |

As expected, (0, 1, 0), (1, 0, 0) and (1, 0, 1) give exactly the earlier numbers of the old (0, 0, 1), (1, 0, 0) and (0, 1, 0). The new (1, 1, 0) has the strengths of the old (1, 0, 1) and the same numbers. The perceptual measures (H–K, constant hue, Munsell value, OSA-UCS) don't depend on the weights and are unchanged.

**Reading:**
- **The new lightness corner works as intended:** S keeps its meaning along L for each hue (0.86 across lightness), while each hue keeps its own level (0.43 around the circle) and 28 % of sRGB stays reachable, against 9 % when both evenness strengths are full.
- **It has the most even Munsell chroma steps of all spaces tested** (CV 0.49; HSLuv 0.66, HCT 0.60, the three earlier corners 0.62–0.80). Munsell chroma steps are constant across value at each hue, which is what a per-hue plateau produces. This is an observation on a measure fixed in M5-4, not a target of the design.
- **The disc at fixed L, (1, 1, 0), now trades half-way** (ratio around the circle 0.58) instead of being fully even. For a fully even disc, the hue weight alone, (1, 0, 0), does that.

## Decision (20 November 2026)

Adopted, as requested by the user. Documents up to M5-7 use the old names: their "lightness corner" is now (0, 1, 0), their "chroma corner" (1, 0, 1).
