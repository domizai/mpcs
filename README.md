# MPCS: Modulated Perceptual Color Space

The project defines two colour spaces:

- **aLCh26** ("appearance LCh", version 2026): a device-independent space of lightness, colourfulness and hue, as a colour looks at a reference viewing condition. A hybrid of CAM16's lightness and colourfulness, OKLab's hue and a Helmholtz–Kohlrausch correction of lightness.
- **mHSL** ("modulated HSL"): an HSL-like space for colour pickers, built on aLCh26 and bounded by sRGB. H, S and L are each in [0, 1]. Three weights decide what the saturation slider is kept even across, hue or lightness, and how much of sRGB it can reach in return.

![Hue–saturation discs at L = 0.5: HSL, HSLuv, Okhsl, HCT and mHSL at five weight settings](docs/assets/hue-saturation-discs-L50.png)

mHSL offers:

- **Perceived lightness.** Colours at the same L look equally light, including the extra lightness of saturated colours (the Helmholtz–Kohlrausch effect). L steps like CIE L*.
- **Perceptually spaced hue.** H follows the Munsell hue circle, and a line of constant H keeps its hue through every lightness and saturation.
- **Saturation by choice.** The weights decide whether S is even across hue, even across lightness, or reaches the whole sRGB gamut. H and L mean the same at every setting.
- **Invertible.** Every coordinate converts to sRGB and back.

The full definition, with every formula and constant, is in **[docs/colour-space.md](docs/colour-space.md)**.

## Choosing the weights

Weight the quantities you're going to move. The hue weight keeps S comparable as H moves, the lightness weight as L moves, and the chroma weight keeps the full range of S.

| What you work with | Weights | What S = 1 means |
|---|---|---|
| Saturation of one colour | (0, 1, 0) | the edge of sRGB; every colour is reachable |
| Hue, at fixed S and L | (1, 0, 0) | the same colourfulness for every hue |
| Lightness of one hue | (0, 0, 1) | the same colourfulness along L for that hue |
| Hue and lightness (multi-hue scales) | (1, 0, 1) | the same colourfulness everywhere the gamut allows |
| A disc at fixed L | (1, 1, 0) | half-way between an even circle and the gamut edge |

Evenness costs reach: at (1, 0, 1), 9 % of sRGB lies within S ≤ 1. A colour the current weights can't reach converts to S = 1.

## Status

Both spaces are defined, and mHSL is evaluated against HSL, HSLuv, Okhsl and HCT (milestone 5). It exists as research code in Python; a library for JavaScript and Python is planned but not started.

```python
import numpy as np
from mpcs_research.picker import Picker

p = Picker((1, 0, 0))                                   # weights (hue, chroma, lightness)
rgb, out_of_gamut = p.to_srgb(np.array([0.6]), np.array([0.8]), np.array([0.5]))
H, S, L = p.from_srgb(rgb)
```

## Documents

| Document | Content |
|---|---|
| [docs/colour-space.md](docs/colour-space.md) | **aLCh26 and mHSL:** definition, construction, conversions, comparison, limitations |
| [docs/report-e01-e04.md](docs/report-e01-e04.md) | Research report: from the metric experiments to the picker, with all decisions |
| [BRIEF-v2.md](BRIEF-v2.md) | Current project brief, with dated amendments |
| [docs/experiments/](docs/experiments/) | Protocols and results of every experiment (E01–E04, M4-1 to M5-8) |
| [docs/datasets/register.md](docs/datasets/register.md) | Datasets, their verification, problems found, licences |
| [docs/datasets/pipeline.md](docs/datasets/pipeline.md) | How data are fetched, verified, loaded and tested |
| [docs/theory/](docs/theory/) | Colorimetric reference, metric model, weights and risks |
| [BRIEF.md](BRIEF.md), [docs/proposal-milestone-1.md](docs/proposal-milestone-1.md) | Original brief and research proposal |

## Layout

```
research/                 research code (not published)
  datasets/               sources.yaml, lock file, raw/ (git-ignored)
  src/mpcs_research/      loaders, colorimetry, aLCh26 (perceptual.py), mHSL (picker.py)
  experiments/            experiment scripts (e0x, m4, m5)
  results/                figures and experiment outputs; m5/gallery/ has the picker renderings
  tests/                  pytest suite
scripts/fetch_data.py     fetch and verify all upstream data
docs/                     colour space, report, experiments, datasets, theory
```

## Getting started

Requires [uv](https://docs.astral.sh/uv/). From the repository root:

```bash
uv run --group research python -I scripts/fetch_data.py
```
```bash
uv run --group research python -I -m pytest research/tests
```
```bash
uv run --group research python -I research/experiments/m5/gallery.py
```

The first command fetches and verifies the data (about 10 MB plus a 335 MB git clone of the dataset pool). The second runs the tests. The third renders the picker gallery into `research/results/m5/gallery/`.

## Licence

To be decided before publication. Until then, research use only. Third-party data are not redistributed; see the register, section 6.
