# E04 results: the suprathreshold gate

> **Correction, 17 November 2026.** Every CAM16-UCS result in this document was computed with a scale error (stimuli evaluated 100 times too bright) and is superseded by the section "Corrected results (17 November 2026)" at the end; see also [M4-1](M4-1-base-check.md). Results of the learnt models that don't use CAM16 (A0, A2) are not affected.

Protocol: [E04-suprathreshold-gate.md](E04-suprathreshold-gate.md), fixed before running. Run on 15 November 2026 in 50 seconds. Script: `research/experiments/e04/run_e04.py`; helpers in `research/src/mpcs_research/metric/suprathreshold_eval.py` (tests in `research/tests/test_suprathreshold_eval.py`; 131 tests in total pass). Output: `research/results/e04/results.txt` and `results.json`.

The data: COMBVD 3,813 pairs; OSA-UCS 344 equal-step pairs; Munsell 2,281 value steps, 2,374 chroma steps and 2,594 hue steps.

## COMBVD

STRESS: 0 is perfect, lower is better. White 100 cd/m².

| Candidate | Pooled | BFD-P | Leeds | RIT-DuPont | Witt | 2° pairs only |
|---|---|---|---|---|---|---|
| CIEDE2000 (fitted to these data) | **29.2** | 29.6 | **19.3** | **19.5** | 30.2 | **29.1** |
| CIEDE2000-G (its local metric, integrated) | **29.2** | 29.5 | 19.3 | 19.4 | 30.2 | 29.1 |
| CAM16-UCS (built on these data) | 30.6 | 30.1 | 27.8 | 31.8 | 39.7 | 32.1 |
| K0 correction on CAM16-UCS (post hoc) | 30.7 | 30.7 | 23.5 | 27.8 | 33.6 | 33.1 |
| K3 correction on CAM16-UCS (E03) | 31.3 | 31.3 | 25.3 | 25.7 | 34.9 | 31.6 |
| A2 (learnt from ellipsoids only) | 36.7 | 36.8 | 30.6 | 27.6 | 39.8 | 38.2 |
| CIELAB | 42.9 | 42.5 | 40.1 | 33.4 | 51.7 | 54.4 |
| A0 (constant G) | 45.8 | 45.6 | 38.0 | 39.9 | 54.7 | 54.8 |
| OKLab | 47.4 | 47.7 | 45.0 | 31.8 | 45.2 | 41.6 |

**Compression** (d^γ, γ fitted on three subsets and tested on the fourth):
- The fitted γ is 0.53–0.84, so the data favour some compression.
- On held-out subsets, it makes CAM16-UCS (30.6 → 37.0), A2 (36.7 → 38.9) and the corrections worse.
- It helps only CIEDE2000 (29.2 → 28.2) and OKLab.
- γ is unstable: it is much lower whenever BFD-P (73 % of the pairs) is held out.

**Sensitivity to the white's luminance** (30 and 300 cd/m²): pooled STRESS changes by at most 1.8 for any candidate. No conclusion depends on it.

**Straight line vs shortest path:** for A2 (300 pairs) and for CAM16-UCS (all pairs), the shortest path is at most 0.1 % shorter than the straight line in u, for 95 % of pairs. At COMBVD's scale the straight line is effectively the geodesic.

## Equal steps

| Candidate | OSA-UCS CV | Munsell value CV | Munsell chroma CV | Munsell hue CV (per circle) |
|---|---|---|---|---|
| CIELAB | **0.09** | 0.10 | **0.20** | **0.33** |
| OKLab | 0.25 | **0.03** | 0.28 | 0.37 |
| A0 | 0.14 | 0.42 | 0.63 | 0.35 |
| CIEDE2000 | 0.18 | 0.15 | 0.47 | 0.34 |
| A2 | 0.19 | 0.37 | 0.41 | 0.34 |
| K3 | 0.20 | 0.20 | 0.47 | 0.41 |
| CAM16-UCS | 0.23 | 0.21 | 0.48 | 0.38 |
| K0 | 0.25 | 0.19 | 0.50 | 0.43 |

Coefficient of variation of the distances of steps that the system defines as equal (lower is more uniform). 95 % bootstrap intervals over series are in `results.json`.

## Gate decisions (as fixed in advance)

- **Rule 1: no compression layer.** Compression does not improve held-out STRESS for CAM16-UCS or A2; it makes both worse.
- **Rule 2:** only CIEDE2000-G is not significantly worse than CIEDE2000. The critical F at n = 3,813 is 1.066:

  | Candidate | F |
  |---|---|
  | CAM16-UCS | 1.10 |
  | K0 | 1.10 |
  | K3 | 1.15 |
  | A2 | 1.58 |
  | CIELAB | 2.16 |
  | A0 | 2.46 |
  | OKLab | 2.63 |

- **Outcome by the letter of the protocol: (a), G as it is.** The only G that passes is CIEDE2000's own local metric, on CIEDE2000's own training data. No learnt G passes, and neither does CAM16-UCS; CAM16-UCS and the two corrections miss narrowly.

## Reading

- **No sign that colour space stops being Riemannian at these scales.**
  - Integrating CIEDE2000's local metric along the path reproduces ΔE00 almost exactly (29.18 vs 29.20).
  - The shortest path is the straight line.
  - Compression does not survive held-out testing.
  - Caveat: COMBVD's differences are mostly small to medium. Risk 1 concerns larger differences, and these data do not test it. The fitted γ < 1 is a hint, but not a robust one.
- **A G learnt only from four threshold-level ellipsoid studies predicts suprathreshold differences better than CIELAB and OKLab.**
  - A2 reaches STRESS 36.7, against 42.9 and 47.4, on data it never saw. CIELAB and OKLab are not fitted to COMBVD either.
  - It does not reach the formulas built on COMBVD: CIEDE2000 29.2, CAM16-UCS 30.6.
- **The corrections on top of CAM16-UCS help on three of the four COMBVD subsets** (Leeds, RIT-DuPont, Witt; by 3–6 STRESS units), but not on BFD-P, which dominates the pooled number. Pooled, they are level with CAM16-UCS.
- **Equal-step scales disagree with colour-difference data, especially for chroma.**
  - The formulas fitted to small differences (CIEDE2000, CAM16-UCS and the corrections) shrink high-chroma steps, so Munsell's equal chroma steps come out very unequal (CV 0.47–0.50).
  - CIELAB is the most uniform on OSA-UCS and on Munsell chroma and hue. It has a home advantage on Munsell, though: it descends from the Adams–Nickerson space, whose lightness follows Munsell value.
  - This tension between small-difference data and equal-appearing scales is not resolved by any G here.
- **The luminance direction learnt from thresholds does not give equal lightness steps.**
  - A2 and A0 are worst on Munsell value (CV 0.37, 0.42). Threshold data follow Weber's law in log Y, while Munsell value steps follow a compressive lightness scale close to a cube root.
  - For a lightness slider, the scale has to come from lightness appearance (Munsell value, OSA-UCS L), not from integrating threshold G along luminance.

## Consequences for Milestone 4

1. **The only passing G is CIEDE2000's metric.** Using it as MPCS's G would mean deriving the space from an existing formula, which the brief rules out (section 12). The closest alternatives are CAM16-UCS and the corrections on it (F 1.10–1.15, just above the critical 1.066), with the same concern. A2 is the only G learnt purely from data, and it is clearly behind.
2. **No compression layer** at the scales tested.
3. **The slider scales probably need appearance data,** at least for lightness and chroma. Threshold- and difference-based G do not give equal Munsell steps. That points to a combination: G for local uniformity (small steps), appearance scales for the slider axes. This is close to the protocol's outcome (c) for lightness and chroma. Weighing the two is what the preference weights in Milestone 4 are for.
4. **A decision for the user:** which G (or combination with appearance scales) goes into Milestone 4, given the brief's rule.

Sources for the lineage of CIELAB:
- [Springer Encyclopedia of Color Science and Technology, CIELAB entry](https://link.springer.com/referenceworkentry/10.1007/978-1-4419-8071-7_11)
- [Glasser et al., The CIE 1976 Color-Difference Formulae](https://literature.wolkersdorfer.info/literature/The%20CIE%201976%20Color-Difference%20Formulae.pdf)
- [Seymour, TAGA 2022](https://library-files.taga.org/2022-proceedings/T20220135.pdf)

## Corrected results (17 November 2026)

Rerun after fixing the CAM16-UCS scale error (see [M4-1](M4-1-base-check.md)). The E03 corrections were refitted on the correct base. The rows for CAM16-UCS, K0 and K3 above are superseded. The earlier output is kept in `research/results/e04/cam16_scale_error/`.

| Candidate | COMBVD STRESS | F vs CIEDE2000 | Compression, held out | OSA CV | Munsell value | chroma | hue |
|---|---|---|---|---|---|---|---|
| CIEDE2000 | 29.2 | – | 28.2, better | 0.18 | 0.15 | 0.47 | 0.34 |
| CAM16-UCS | 31.8 | 1.19, fails | 31.1, no significant difference | **0.14** | **0.07** | 0.39 | 0.36 |
| K0 (post hoc) | 31.2 | 1.14, fails | 34.1, worse | 0.22 | 0.07 | 0.44 | 0.40 |
| K3 | 32.3 | 1.23, fails | 34.1, worse | 0.18 | 0.13 | 0.38 | 0.40 |
| A2 | 36.7 | 1.58, fails | 38.9, worse | 0.19 | 0.37 | 0.41 | 0.34 |

CIELAB (OSA 0.09; Munsell 0.10 / 0.20 / 0.33) and OKLab (Munsell value 0.03) are unchanged.

**Gate decisions, unchanged:**
- **No compression layer.** Compression does not help CAM16-UCS significantly and makes A2 worse.
- **Outcome (a):** only CIEDE2000's own metric passes.

**Changed readings:**
- **CAM16-UCS is a little further from CIEDE2000 on COMBVD** than reported (31.8 against 30.6).
- **On equal steps it is much better than reported:**
  - OSA-UCS CV 0.14, second only to CIELAB
  - Munsell value 0.07, second only to OKLab
- **"Formulas fitted to small differences make Munsell chroma steps uneven"** still holds for CIEDE2000 (0.47). For CAM16-UCS it is weaker (0.39), against CIELAB's 0.20.
