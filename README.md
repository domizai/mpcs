# MPCS: Modulated Perceptual Color Space

Research project for a device-independent perceptual colour space built from human colour-discrimination data. It has three configurable priorities: hue, chroma and lightness. The intended application is a perceptually uniform hue/chroma/lightness colour picker.

Status: **Milestone 2 (dataset pipeline) complete.** No colour space has been fitted yet.

## Documents

| Document | Content |
|---|---|
| [BRIEF.md](BRIEF.md) | Project brief |
| [docs/proposal-milestone-1.md](docs/proposal-milestone-1.md) | Research and architecture proposal, decisions, gates, plan |
| [docs/datasets/register.md](docs/datasets/register.md) | Datasets, their verification, problems found, licences |
| [docs/datasets/pipeline.md](docs/datasets/pipeline.md) | How data are fetched, verified, loaded and tested |
| [docs/theory/](docs/theory/) | Colorimetric reference, metric model, weights and risks |
| [docs/experiments/](docs/experiments/) | Protocols of the first experiments (E01, E02) |

## Layout

```
research/             research code (not published)
  datasets/           sources.yaml, lock file, raw/ (git-ignored)
  src/mpcs_research/  loaders, record types, colorimetry
  data-processing/    check and figure scripts
  tests/              pytest suite for the pipeline
  results/            figures and experiment outputs
scripts/fetch_data.py fetch and verify all upstream data
docs/                 proposal, register, theory, experiments
```

## Getting started

Requires [uv](https://docs.astral.sh/uv/). From the repository root:

```bash
uv run --group research python -I scripts/fetch_data.py
```
```bash
uv run --group research python -I -m pytest research/tests
```

The first command fetches and verifies the data (about 10 MB plus a 335 MB git clone of the dataset pool). The second runs the tests.

## Licence

To be decided before publication. Until then, research use only. Third-party data are not redistributed; see the register, section 6.
