# Dataset pipeline

Milestone 2 deliverable. Status 14 November 2026.

The pipeline fetches all upstream data at pinned versions, verifies every file and converts the discrimination data into one common internal form in the model coordinates. 88 tests check the result. The [dataset register](register.md) explains which data are used and why; this document explains how the data get from the source to the model.

## Quick start

All commands run from the repository root.

```bash
uv run --group research python -I scripts/fetch_data.py
```
```bash
uv run --group research python -I -m pytest research/tests
```
```bash
uv run --group research python -I research/data-processing/plot_datasets.py
```

The first fetches or verifies the data, the second runs the tests, the third regenerates the figures. `-I` runs Python in isolated mode, so no module can be picked up from a data folder by accident.

## 1. Fetching and verifying

| File | Role |
|---|---|
| `research/datasets/sources.yaml` | Declares every source: URL or OSF project, pinned commit, files, terms |
| `research/datasets/sources.lock.json` | SHA-256 of every fetched file, written on the first run (`--update-lock`) |
| `scripts/fetch_data.py` | Downloads what is missing and verifies everything against the lock |
| `research/datasets/raw/` | The fetched files. Git-ignored and never edited. |

Rules built into the script:

- **Integrity.** A file whose hash differs from the lock is an error, never silently accepted. OSF downloads must also match the hash OSF publishes.
- **Untouched data.** The dataset pool must sit at its pinned commit with an unmodified working tree.
- **No pickles.** Python pickle files are never downloaded, because loading them can run code.
- **Independent sources.** Each source is fetched on its own, so an outage at one server doesn't block the others.
- **Offline check.** `--verify-only` checks everything on disk without network access.

| Source | Version | Content |
|---|---|---|
| color-perception-datasets | commit `9d5c315` (8 Nov 2026) | Index and transcriptions of the classic data |
| Hong et al. 2026, OSF k27js | 31 files, hash-locked | Trials, threshold ellipses, calibration (about 10 MB). Optional groups: raw sessions (152 MB), noise ellipses. |
| CIE data tables | 7 files, hash-locked | 1931 2° and 1964 10° colour-matching functions, 2006 cone fundamentals, 2015 XYZ, MacLeod–Boynton, D65, Illuminant C |

## 2. Common internal form

Research code lives in the package `mpcs_research` (`research/src/`), a separate uv workspace member that is not part of the published library.

**`LocalMetric`** (`records.py`): one measured ellipse or ellipsoid at one reference stimulus.

| Field | Meaning |
|---|---|
| `x`, `y`, `Y`, `Y_unit` | Reference stimulus: CIE 1931 chromaticity; luminance in cd/m², as a luminance factor in %, or unknown |
| `Q`, `dim` | Metric in the model coordinates u = (x, y, log₁₀ Y), with duᵀ Q du = 1 on the published contour. 3×3 for ellipsoids; 2×2 in (x, y) for ellipses measured in a plane. |
| `basis` | For 2D records: du/d(x, y) along the measured plane. None means constant luminance. The model prediction is basisᵀ G basis. This matters for Hong, whose plane is slightly tilted in CIE 1931 Y. |
| `evidence` | M (matching), T (threshold), A (adjustment), S (small suprathreshold) |
| `adaptation`, `white_xy`, `field_deg` | Adaptation group, adapting white, field size |
| `scale_reliable` | False if the absolute size is in doubt (Wyszecki & Fielder) |
| `native` | The source row, for tracing each record back |

**Suprathreshold records** (`suprathreshold.py`): `ColorPair` (two stimuli and a visual difference), `ScaleSample` (a sample of an equal-step system with its scale coordinates), `EqualStepPair` (two samples one defined step apart). Tristimulus values are relative (white Y = 1), and the colorimetric observer is recorded per record.

**Hong trials** (`loaders/hong2026.py`, `HongTrials`): every trial with reference, comparison (in the authors' model plane), response and type. `is_fit` selects the trials the authors used for fitting, `is_validation` the held-out validation trials.

## 3. Loaded datasets

| Loader | Records | Evidence | Coordinates in the source | Notes |
|---|---|---|---|---|
| `macadam_1942` | 25 | M, 2D | xy ellipses | 48 cd/m², bright surround at Illuminant C |
| `brown_macadam_1949` | 75 | M, 3D | (x, y, l), g × 10⁴ | WRJB and DLM; PGN copies dropped; dark surround |
| `brown_1957` | 46 | M, 3D | (x, y, l), g × 10⁴ | 12-observer means, two averaging variants |
| `wyszecki_fielder_1971` | 84 | M, 3D | (x, y, l₃) | Absolute scale uncertain (factor 1.28) |
| `hong_2026` | 392 | T, 2D | model plane → linear RGB → XYZ | Threshold ellipses, 8 observers × 7×7 grid; trials separately |
| `regan_1994` | 15 | T, 2D | u′v′ ellipses | Normal observers only |
| `luo_rigg_1986` | 132 | S, 2D | xy ellipses | Surface colours, shape checks only |
| `alder_1982` | 81 | S, 2D | xy ellipses | Under D65 and A |
| `suprathreshold.combvd` | 3,813 pairs | D | relative XYZ | Observer per pair: 10°, 2° or unknown |
| `suprathreshold.osa_ucs` | 558 samples, 344 equal-step pairs | D | x₁₀ y₁₀ Y₁₀ | D65, CIE 1964 10° |
| `suprathreshold.munsell` | 2,734 chips | D | xyY | Illuminant C; research only |

**Not loaded yet:** Huang 2012, RIT-DuPont, Koenderink 2026 and Wright 1941. They are shape and validation sets, not needed for E01, E02 or the suprathreshold gate, and will be added when an experiment needs them.

## 4. What the tests check

`research/tests/` holds 88 tests; they run in about 4 seconds.

| File | Checks |
|---|---|
| `test_colorimetry.py` | Conversions round-trip; the u′v′ Jacobian and the (x, y, l) conversion match numerical derivatives; the D65 white from the CIE tables is x 0.31273, y 0.32902 |
| `test_datasets.py` | Record counts, unique IDs, finite positive-definite matrices, references inside the spectrum locus, luminance units and ranges, evidence types; round trips to the published ellipses |
| `test_hong2026.py` | Calibration (grey 95.3, white 190.7 cd/m²), trial counts per type and observer, exact round trip of the threshold matrices, and the threshold definition on held-out validation trials (66.7 % at d ≈ 1) |
| `test_suprathreshold.py` | Counts, whites against the CIE tables (Illuminant C within 2·10⁻⁵ of the official value), observer assignment, OSA-UCS lattice steps, spectrum locus for the right observer |
| `test_raw_data.py` | Pool at its pinned commit and untouched, all files match the lock, no pickle files |

**Known deviations are listed by name in the tests,** not hidden in tolerances. Any new deviation fails, for example after an upstream change. They are:
- the 10 Brown & MacAdam rows and 6 Brown 1957 rows whose printed ellipses disagree with their g-matrices
- the constant factor of the Wyszecki & Fielder data
- one Munsell chip on the spectrum locus

## 5. Findings during Milestone 2

All are also recorded in the [register](register.md), sections 4 and 5.

1. **Hong:** the authors' threshold contour wᵀΣ⁻¹w = 1 predicts their held-out validation trials at about 66 % correct for d ≈ 1. The pool's ellipses are the noise ellipses, 2.55 times smaller (range 2.49–2.61 over 392 points).
2. **Brown 1957:** exactly the six documented book misprints deviate.
3. **Brown & MacAdam:** besides the five documented inconsistencies, five rows deviate by 11–18 %, consistent with rounding of small printed axes. The fit uses the g-matrices, which are not affected.
4. **COMBVD:** the pool says CIE 1931 2°, but 3,065 of 3,813 pairs use the CIE 1964 10° observer, 200 use 2°, and 548 use a non-standard white.
5. **Luminance direction:** Brown & MacAdam's luminance scatter stays at about 1 % of Y from 1 to 37 cd/m², which is Weber-like. The bright-surround studies lie 2–7 % higher (figure f3). This supports log Y as the model coordinate and the separate group for dark-surround data.
6. **CIE 1964 table:** the CIE leaves z̄₁₀ blank above 559 nm, where it is zero. Readers must treat the blanks as zero.

## 6. Figures

`research/results/m2-figures/`, generated by `research/data-processing/plot_datasets.py`:

| Figure | Content |
|---|---|
| `f1_coverage.png` | Reference colours of the threshold-level data in xy; luminance covered per dataset |
| `f2_ellipses_xy.png` | Ellipses per dataset (constant-luminance sections), enlarged by the factor given in each title |
| `f3_luminance_direction.png` | Luminance matching scatter as a percentage of Y against luminance |
| `f4_hong_validation.png` | Proportion correct on Hong's validation trials against distance under the authors' thresholds |

## 7. Other scripts

The scripts in `research/data-processing/` were used for checks during Milestones 1 and 2. They remain runnable for reproducibility:

| Script | Purpose |
|---|---|
| `inventory.py` | Summary of every metadata file in the pool |
| `check_units.py` | Derives the scaling of the g-matrices from the printed ellipses |
| `coverage.py` | Chromaticity and luminance coverage |
| `domain_uniformity.py` | How uniform G is in different coordinate systems |
| `check_loaders.py` | Counts and round trips of all loaders |
| `check_hong.py` | Hong validation trials and pool comparison |
| `osf_listing.py` | Lists an OSF project's files without downloading them |
