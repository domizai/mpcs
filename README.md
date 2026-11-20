# Modulated Perceptual Color Space

This is a research project on colour spaces for colour pickers that follow perception. It defines two colour spaces:

- **aLCh26** ("appearance LCh", version 2026): a device-independent space of lightness, colourfulness and hue, as a colour looks at a reference viewing condition. A hybrid of CAM16's lightness and colourfulness, OKLab's hue and a Helmholtz–Kohlrausch correction of lightness.
- **mHSL** ("modulated HSL"): an HSL-like space for colour pickers, built on aLCh26 and bounded by sRGB. H, S and L are each in [0, 1]. Three weights decide what the saturation slider is kept even across, hue or lightness, and how much of sRGB it can reach in return.

The full definition, with every formula and constant, is in **[documentation/colour-space.md](documentation/colour-space.md)**. How mHSL compares with HSL, HSLuv, Okhsl and HCT, with all renderings, is in **[documentation/comparison.md](documentation/comparison.md)**.

# Motivation

Hue and lightness can follow perception inside any gamut; saturation can't. A gamut's edge is irregular, so saturation either fills the gamut or means the same colourfulness everywhere, never both. mHSL makes this a choice: **three weights (H, C, L)** decide whether saturation stays even across hue, even across lightness, or reaches the whole gamut.

mHSL offers:

- **Perceived lightness.** Colours at the same L look equally light, including the extra lightness of saturated colours (the Helmholtz–Kohlrausch effect). L steps like CIE L*.
- **Perceptually spaced hue.** H follows the Munsell hue circle, and a line of constant H keeps its hue through every lightness and saturation.
- **Saturation by choice.** The weights decide whether S is even across hue, even across lightness, or reaches the whole sRGB gamut. H and L mean the same at every setting.
- **Invertible.** Every coordinate converts to sRGB and back.

# Why weights

**Hue and lightness are free; saturation isn't.** H and L can follow perception exactly: H the Munsell hue circle, L the lightness scale of greys, corrected for the Helmholtz–Kohlrausch effect. Neither depends on the gamut. S can't. It runs from grey (S = 0) to a 100 % mark, and that mark has to be set at every hue and lightness.

**The gamut makes the 100 % mark a trade-off.** An HSL-like box would ideally have three properties:

- **Reach:** S = 1 is the gamut edge, so every colour of the gamut has coordinates and every coordinate is a colour.
- **Even across hue:** at a fixed L, equal S means equal colourfulness for every hue.
- **Even across lightness:** for a fixed H, equal S means equal colourfulness at every L.

Reach together with evenness across hue would need a gamut edge that is equally colourful all around the hue circle. Reach together with evenness across lightness would need an edge that is equally colourful at every lightness. No real gamut has that shape. In perceptual terms every gamut is lopsided: vivid yellows are light and vivid blues dark, the edge is far more colourful at some hues than at others, and it narrows to a point at black and white. This holds for sRGB, Display P3 and Rec. 2020 alike. So any choice of the 100 % mark gives up at least one of the three properties.

**Existing pickers choose reach.** HSLuv, Okhsl and HCT set S = 1 at the gamut edge. Their S is relative to that edge, so at the same S and L some hues are far more colourful than others.

**mHSL makes the trade-off explicit.** The three weights are the three goals: the hue weight pushes towards evenness across hue, the lightness weight towards evenness across lightness, and the chroma weight towards reach. Each evenness is traded against reach. The weights form a barycentric coordinate system: any setting is a mix of the three goals, and the corners are the pure choices. (0, 1, 0) is the choice of HSLuv and Okhsl, with mHSL's hue and lightness; (1, 0, 1) gives up reach for evenness in both directions.

**The weights never touch hue or lightness.** Those stay perceptual at every setting. The weights only decide where the 100 % mark of S sits, so the S slider never changes hue or lightness, and the price of evenness is reach, never accuracy.

# Choosing the weights

The weights are a triple (H, C, L): hue, chroma, lightness. Each is in [0, 1]. Only their ratios matter, because they are normalised to sum 1: (1, 1, 0) and (0.5, 0.5, 0) are the same setting, and (0, 0, 0) counts as (1, 1, 1).

Weight the quantities you're going to move. The hue weight keeps S comparable as H moves, the lightness weight as L moves, and the chroma weight keeps the full range of S.

| What you work with | Weights | What S = 1 means | Example |
|---|---|---|---|
| Saturation of one colour | (0, 1, 0) | the edge of sRGB; every colour is reachable | Saturation ramp for a single hue |
| Hue, at fixed S and L | (1, 0, 0) | the same colourfulness for every hue | Hue circle at fixed S and L |
| Lightness of one hue | (0, 0, 1) | the same colourfulness along L for that hue | Lightness ramp for a single hue |
| Hue and lightness (multi-hue scales) | (1, 0, 1) | the same colourfulness everywhere the gamut allows | Hue-lightness field |
| A disc at fixed L | (1, 1, 0) | half-way between an even circle and the gamut edge | Colour disc at fixed L |
| All three | (1, 1, 1) | half-way to the same colourfulness across hue and lightness, with moderate reach | Free picking in all three directions |

Evenness costs reach: at (1, 0, 1), 9 % of sRGB lies within S ≤ 1. A colour the current weights can't reach converts to S = 1.

# Implementations

TODO: python, js, glsl

# Documents

| Document | Content |
|---|---|
| [documentation/colour-space.md](documentation/colour-space.md) | **aLCh26 and mHSL:** definition, construction, conversions, comparison, limitations |
| [documentation/comparison.md](documentation/comparison.md) | **mHSL compared** with HSL, HSLuv, Okhsl and HCT: where it is better, where it isn't, all renderings |
| [documentation/report-e01-e04.md](documentation/report-e01-e04.md) | Research report: from the metric experiments to the picker, with all decisions |
| [BRIEF-v2.md](BRIEF-v2.md) | Current project brief, with dated amendments |
| [documentation/experiments/](documentation/experiments/) | Protocols and results of every experiment (E01–E04, M4-1 to M5-8) |
| [documentation/datasets/register.md](documentation/datasets/register.md) | Datasets, their verification, problems found, licences |
| [documentation/datasets/pipeline.md](documentation/datasets/pipeline.md) | How data are fetched, verified, loaded and tested |
| [documentation/theory/](documentation/theory/) | Colorimetric reference, metric model, weights and risks |
| [BRIEF.md](BRIEF.md), [documentation/proposal-milestone-1.md](documentation/proposal-milestone-1.md) | Original brief and research proposal |

# Layout

```
research/                 research code (not published)
  datasets/               sources.yaml, lock file, raw/ (git-ignored)
  src/mpcs_research/      loaders, colorimetry, aLCh26 (perceptual.py), mHSL (picker.py)
  experiments/            experiment scripts (e0x, m4, m5)
  results/                figures and experiment outputs; m5/gallery/ has the picker renderings
  tests/                  pytest suite
scripts/fetch_data.py     fetch and verify all upstream data
documentation/                     colour space, report, experiments, datasets, theory
```

# Getting started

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

# Licence

To be decided before publication. Until then, research use only. Third-party data are not redistributed; see the register, section 6.
