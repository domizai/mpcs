# M4-1: checking the revised CAM16 as the base

Protocol, 17 November 2026, fixed before running. Brief v2, section 4: the default base is the revised CAM16 of Hellwig & Fairchild (2022), because the Helmholtz–Kohlrausch extension builds on it. This step checks that it keeps the advantages E02–E04 found for the original CAM16-UCS.

## Candidates

The revised model provides appearance correlates (J, M, h) but no uniform colour space of its own. To compare distances, the CAM16-UCS formulas are applied to its correlates:

    J′ = 1.7 J / (1 + 0.007 J),   M′ = ln(1 + 0.0228 M) / 0.0228,   a′ = M′ cos h,   b′ = M′ sin h

| ID | Space |
|---|---|
| CAM16-UCS | original, as in E02–E04 |
| H22-UCS | revised CAM16, with the UCS formulas |
| H22-HK-UCS | the same, with J replaced by J_HK (Helmholtz–Kohlrausch lightness) |

Viewing conditions as in E02-3 for the ellipsoids, and as in E04 for the suprathreshold data (white 100 cd/m²).

## Tests

1. **Ellipsoids** (E02-3 method), one free scale per observer: median AID per study.
   - MacAdam, Brown & MacAdam, Wyszecki & Fielder, and Brown 1957. Brown 1957 is no longer a blind test.
   - Paired comparison with CAM16-UCS: difference in pooled median AID, SE from 2,000 bootstrap resamples of centres within studies.
2. **COMBVD:** STRESS, compared with CAM16-UCS by the F-test (E04).
3. **Equal steps:** CV for OSA-UCS and for Munsell value, chroma and hue (E04), reported only.

## Criterion

**H22-UCS is accepted as the base** if it is not worse than CAM16-UCS by more than 2 SE on the ellipsoids, and not significantly worse on COMBVD (F-test, 95 %).
- H22-HK-UCS is reported. Brief v2 uses J_HK as the lightness of the picker, not as a distance.
- Its results show whether the Helmholtz–Kohlrausch lightness harms local uniformity.

**If H22-UCS fails:** the base stays the original CAM16 for distances and hue. J_HK is then used only as the picker's lightness, as long as its definition fits the original model; otherwise it needs a further decision.

## Results (17 November 2026)

Script: `research/experiments/m4/base_check.py`; output in `research/results/m4/base_check.txt`.

| Space | MacAdam | B&M | W&F | Brown 1957 | Pooled | COMBVD STRESS |
|---|---|---|---|---|---|---|
| CAM16-UCS | 1.11 | 1.26 | 1.45 | 1.96 | 1.38 | 31.8 |
| H22-UCS | 1.15 | 1.38 | 1.60 | 2.06 | 1.51 | 40.3 |
| H22-HK-UCS | 1.15 | 1.37 | 1.61 | 2.02 | 1.53 | 40.6 |

The ellipsoid columns are median AIDs with a free scale per observer.

- **Against CAM16-UCS,** H22-UCS is worse by 0.137 ± 0.048 on the ellipsoids (2.8 SE) and significantly worse on COMBVD. H22-HK-UCS is worse by 0.156 ± 0.042 (3.7 SE).
- **On equal steps** both revised variants are more even in Munsell chroma (CV 0.29 against 0.39) and less even in hue (0.41 against 0.36).
- **Decision by the criterion: H22-UCS is not accepted as the base.** The fallback in the protocol applies: the original CAM16 stays the base for distances and hue.
- **Caveat:** the CAM16-UCS formulas were fitted to the original CAM16's colourfulness. Applying them to the revised model's M may handicap it. A uniform space designed for the revised model would need its own fit.

## A scale error found in the earlier CAM16-UCS baseline

The CAM16-UCS numbers above differ from those of E02-3 and E04, and the difference is an error in the earlier code.
- **The cause:** colour-science's `XYZ_to_CAM16UCS` takes XYZ on a 0–1 scale and multiplies by 100 internally. The shared wrapper (`metric/baselines.py`) and `run_e04.py` passed values on a 0–100 scale, for both the stimulus and the white. Ratios to the white were right, but CAM16's cone compression depends on absolute level, so every stimulus was evaluated as if 100 times brighter.
- **Here:** the M4-1 script calls CAM16 directly on the correct scale.
- **Fixed** on 17 November 2026, with a regression test against CAM16's published reference example (`test_cam16_ucs_wrapper_scale`). CIELAB, CIEDE2000 and OKLab were not affected.

**Affected:** every CAM16-UCS result from E01 to E04:
- the E01 baseline
- E02-3, and the CAM16-UCS comparisons in E02-4
- all of E03, whose corrections were built on the wrong CAM16-UCS metric
- the final test on Brown 1957
- E04

The learnt models A0 and A2 are not affected. Their results stand.
