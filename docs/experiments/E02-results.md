# E02 results: colour-matching data, 3D

Protocol: [E01-E02-metric-prototype.md](E01-E02-metric-prototype.md), including the E02 amendment of 15 November 2026. Results: `research/results/e02/`.

## Step 1: data and noise floors (15 November 2026)

No model has been fitted. Script: `research/experiments/e02/data_check.py`; output in `data_check.txt` and `figures/e02_coverage.png`.

### Data

| Study | Records | Centres | Observers | Luminance | Role |
|---|---|---|---|---|---|
| MacAdam 1942 | 25 (2D) | 25 | PGN | 48 cd/m² | training |
| Brown & MacAdam 1949 | 75 | 38 | WRJB, DLM | 1.1–37 cd/m², dark surround | training |
| Wyszecki & Fielder 1971 | 84 | 28 | GF, AR, GW | 12 cd/m² | training, shape only |
| Brown 1957 | 22 | 22 | mean of 12 | 10–22 cd/m², 10° field | final test |

Brown 1957 uses the weighted variant at 10°. Centre 13 at 2° is left out.

### Noise floors

How much two observers of the same study disagree at shared centres, after one free scale per pair of observers. Median with interquartile range in brackets. Orientation is only counted where the cross-section's axis ratio exceeds 1.15.

| Measure | Brown & MacAdam (WRJB vs DLM, 37 centres) | Wyszecki & Fielder (3 pairs, 28 centres each) |
|---|---|---|
| Affine-invariant distance | 1.12 [0.97, 1.30] | 1.30 [1.06, 1.58] |
| Orientation of the constant-luminance cross-section | 11.5° [6.1, 15.9] | 7.8° [2.9, 16.4] |
| \|log axis ratio\| of the cross-section | 0.17 [0.09, 0.34] | 0.25 [0.12, 0.36] |
| \|log size\| | 0.12 [0.09, 0.19] | 0.11 [0.06, 0.21] |
| Difference in luminance angle θ | 10.2° [3.8, 14.1] | 9.2° [4.1, 18.4] |

**Reading:**
- Within a study, observers agree closely in overall scale: the fitted scale ratios lie between 0.98 and 1.11.
- In shape, they disagree considerably. An affine-invariant distance of 1.1–1.3 means axis lengths typically differ by 30–50 % in some direction. Orientations differ by about 10°.
- These floors bound what any model of a "standard observer" can reach on held-out observers or studies.

### The luminance direction

- **The ellipsoids are tilted.** The median luminance angle θ is 16° (Brown & MacAdam) and 21° (Wyszecki & Fielder). A pure luminance step is not perceptually perpendicular to the plane of constant luminance. The difference between observers is about 10°, so part of the tilt is real, and G needs its off-diagonal luminance terms.
- **Weber's law holds for the luminance axis.** The luminance step in log Y doesn't change with luminance level for either Brown & MacAdam observer (×1.02 and ×0.98 per tenfold luminance).
- **Chromatic ellipses shrink with luminance for WRJB only:** the mean radius of the cross-section is 0.76× per tenfold luminance (r = −0.32). For DLM it's 0.99×. The luminance term S₁ of the amendment is meant to capture this.

### Criterion C1, made precise before fitting

The protocol says the best model must beat A0 in leave-one-study-out validation "by more than the noise floor". Read literally, that would require an improvement larger than the floor itself (an affine-invariant distance of about 1.1), which no model could show. The intended reading is set here, before any fit:

- **C1:** in leave-one-study-out, the best model's median affine-invariant distance is lower than A0's by more than 2 standard errors (bootstrap over centres).
- **Also reported:** what fraction of the gap between A0 and the noise floor the model closes.
