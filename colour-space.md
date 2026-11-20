# aLCh26 and mHSL

The MPCS project (Modulated Perceptual Color Space) defines two colour spaces:

- **aLCh26** ("appearance LCh", version 2026) is a device-independent space. It describes how light, how colourful and which hue a colour looks, at one reference viewing condition: lightness ℓ, colourfulness c and hue angle θ. It's a hybrid of CAM16's lightness and colourfulness, OKLab's hue and a Helmholtz–Kohlrausch correction of lightness. It has no weights.
- **mHSL** ("modulated HSL") is an HSL-like space for colour pickers, built on aLCh26 and bounded by the sRGB gamut. H, S and L are each in [0, 1]. Three weights decide what the saturation slider is kept even across, and how much of sRGB it can reach in return.

This document defines both and explains how they are built. The research behind each choice is in the [report](report-e01-e04.md) and the [experiment protocols](experiments/). The current implementation is research code in Python: aLCh26 in [`perceptual.py`](../research/src/mpcs_research/perceptual.py), mHSL in [`picker.py`](../research/src/mpcs_research/picker.py).

- [Motivation](#motivation)
- [Overview](#overview)
- [aLCh26](#alch26)
  - [Lightness ℓ](#lightness-ℓ)
  - [Colourfulness c and hue θ](#colourfulness-c-and-hue-θ)
  - [The inverse](#the-inverse)
- [mHSL](#mhsl)
  - [The hue axis](#the-hue-axis)
  - [The lightness axis](#the-lightness-axis)
  - [Saturation and the weights](#saturation-and-the-weights)
- [mHSL to sRGB](#mhsl-to-srgb)
- [sRGB to mHSL](#srgb-to-mhsl)
- [Constants and tables](#constants-and-tables)
- [Comparison](#comparison)
- [Limitations](#limitations)
- [References](#references)

## Motivation

In an HSL picker, colours at the same L don't look equally light, equal steps in H don't look like equal hue steps, and the same S is far more colourful for some hues than for others. Perceptual pickers such as HSLuv, Okhsl and HCT fix lightness and hue, but they all make the same trade-off for saturation: S = 1 is the edge of the sRGB gamut. That gives full reach, but at the same S and L a blue or a yellow is much more colourful than a cyan or a pink, because the gamut reaches further there.

Whether that is right depends on the task. A designer picking one brand colour wants all of sRGB. Someone building a categorical palette wants every hue equally colourful at the same S. Someone building a sequential scale wants S to keep its meaning as L changes. mHSL lets the user choose with three weights. It offers:

- **Perceived lightness.** Colours at the same L look equally light, including the extra lightness that saturated colours appear to have (the Helmholtz–Kohlrausch effect). L is spaced like CIE L*, so equal L steps look equal.
- **Perceptually spaced hue.** H follows the Munsell hue circle, whose 100 hues were designed as equal-appearing steps. A line of constant H keeps its hue through every lightness and saturation.
- **Saturation by choice.** The weights decide whether S is even across hue, even across lightness, or reaches the whole gamut. H and L mean the same at every weight setting; only the reach of S changes.
- **Invertible.** Every coordinate converts to sRGB and back. The inverse is numerical in two places, both monotone and fast to converge.

![Hue–lightness fields at full saturation: HSL, HSLuv, Okhsl, HCT and mHSL at two weight settings](assets/hue-lightness-field.png)

Hue across, lightness up, S = 1. HSLuv, Okhsl and HCT follow the gamut's shape. mHSL at (1, 0, 1) is equally colourful across hue and lightness; the balanced setting (1, 1, 1) trades some of that evenness for colour.

## Overview

1. **aLCh26,** fixed and with no weights, describes every colour by its lightness ℓ, colourfulness c and hue angle θ. Its colourfulness c is absolute, the same quantity at every hue and lightness, so aLCh26 is not bounded by any gamut.
2. **mHSL** maps H to θ and L to ℓ, the same at every weight setting. S scales colourfulness from grey (S = 0) to a surface c₁(θ, ℓ) at S = 1, which comes from the sRGB gamut and is shaped by the weights. So S is saturation in the HSL sense: a share of what the space reaches at that hue and lightness, not colourfulness relative to brightness.

There are not three colour spaces blended by the weights. There is one base space, and the weights move the 100 % mark of mHSL's saturation scale, separately for each hue and lightness. Another gamut, such as Display P3, would need only a new gamut table; aLCh26, H and L would stay the same.

In formulas, aLCh26's coordinates are written ℓ, c and θ, to keep them apart from CAM16's own J, C and h and from mHSL's L.

## aLCh26

aLCh26 is CAM16 (Li et al. 2017) at one reference viewing condition, with a corrected lightness and the hue angle taken from OKLab:

| Viewing condition | Value |
|---|---|
| White | D65, 100 cd/m² |
| Adapting luminance L_A | 20 cd/m² |
| Background Y_b | 20 |
| Surround | average |
| Adaptation | complete (D = 1, illuminant discounted) |

With complete adaptation, greys of the display have colourfulness exactly 0, and white has lightness exactly 100.

### Lightness ℓ

ℓ is CAM16 lightness J plus a correction for the Helmholtz–Kohlrausch effect: saturated colours look lighter than a grey of the same luminance. The correction is the published formula of Hellwig, Stolitzka & Fairchild (2022), applied to CAM16's J, chroma C and hue angle h (in degrees), scaled by a strength s_HK and faded out near black:

```math
\ell = J + s_{HK}\, g\!\left(\tfrac{J}{J_0}\right) f(h)\, C^{0.587}
```

```math
f(h) = -0.160\cos h + 0.132\cos 2h - 0.405\sin h + 0.080\sin 2h + 0.792
```

```math
g(x) = \begin{cases} x^2\,(3 - 2x) & x < 1 \\ 1 & x \ge 1 \end{cases}
```

with s_HK = 0.87 and J₀ = 30.

- **The formula itself** removes most of the underestimate of chromatic colours' lightness on three classic data sets: without it, CAM16 rates them 4.4–5.8 units too dark ([M4-3](experiments/M4-3-hk-lightness.md)).
- **The strength 0.87** is the mean of the best fits to those three sets. The published formula overpredicts on two of them ([M5-7](experiments/M5-7-hk-dark-fade.md)).
- **The fade g** removes the correction smoothly towards black. Below J ≈ 21 none of the data exist, and the additive formula made dark saturated colours far too dark. g is a smoothstep, so ℓ has no kink at J₀, and ℓ still rises strictly with J (its slope is at least 1). J₀ = 30 was chosen by eye, starting a little above the darkest data ([M5-7](experiments/M5-7-hk-dark-fade.md)).

### Colourfulness c and hue θ

- **c** is CAM16 colourfulness M.
- **θ** is the OKLab hue angle, atan2(b, a) in degrees, computed from the same colour's XYZ. OKLab's hue stays more constant than CAM16's on all three constant-hue data sets tested, although on two of them OKLab has a home advantage, and a fitted correction of CAM16's hue didn't transfer between data sets ([M4-2](experiments/M4-2-hue-correction.md)). With complete adaptation, OKLab hue is monotone in CAM16 hue at every fixed J and M, so aLCh26 stays invertible ([M4-4](experiments/M4-4-layer-and-gamut.md)).

### The inverse

From (ℓ, c, θ) back to XYZ, two quantities are found numerically:

1. **CAM16 hue h** such that the colour (J, M = c, h) has OKLab hue θ. Newton's method on h, with a numerical derivative and steps limited to 60°, to a tolerance of 10⁻⁷ degrees.
2. **J from ℓ,** given C = c / F_L^0.25 and h. With k = s_HK f(h) C^0.587: where ℓ − k ≥ J₀, J = ℓ − k exactly. Below, J solves J + k g(J/J₀) = ℓ on [0, J₀], by Newton's method with bisection as a safeguard. The function is strictly increasing, so the solution is unique.

Then CAM16's inverse gives XYZ. A grey (c = 0) needs neither step.

## mHSL

### The hue axis

H follows the Munsell hue circle. Each of the 40 Munsell hue pages (2.5R, 5R, … 10RP) is a knot: its OKLab hue angle is the circular mean over the Munsell renotation chips of that page with value 3–8 and chroma ≥ 4, adapted to D65 with CAT02. Its H is

```math
H = \frac{(\text{hue index} - 5) \bmod 100}{100}
```

so that H = 0 is 5R (OKLab 21.8°), H = 0.25 is 10Y, H = 0.5 is 5BG, and so on. Between knots, H is linear in θ. The map is monotone in both directions and the same at every lightness and saturation, so a line of constant H is a line of constant OKLab hue. sRGB red lies at H = 0.026. The knots are stored in [`hue_spacing_munsell.json`](../research/results/m5/hue_spacing_munsell.json) ([M5-6](experiments/M5-6-hue-spacing.md)).

### The lightness axis

L is the CIE L* of the grey with the same lightness ℓ, divided by 100. For a colour with lightness ℓ, take the grey (on the D65 axis) whose ℓ is the same; its luminance Y gives L* by the CIE formula, and L = L*/100. In the other direction, L gives L*, L* gives the grey's Y, and the grey's ℓ is the target lightness. Greys have no Helmholtz–Kohlrausch increment, so this is a one-dimensional table of CAM16 J against L*, here with 2001 points.

So L = 0 is black, L = 1 is white, and equal L steps are equal L* steps for greys ([M5-5](experiments/M5-4-evaluation.md#m5-5-the-three-fixes-17-november-2026)). A chromatic colour gets the L of the grey that looks equally light to it.

### Saturation and the weights

S scales colourfulness from grey to a surface c₁(θ, ℓ):

```math
c = S \cdot c_1(\theta, \ell), \qquad S \in [0, 1]
```

c₁ starts from the edge of the sRGB gamut and is lowered by two operations. The weights set their strengths.

**The gamut edge.** c_max(θ, ℓ) is the largest colourfulness at hue θ and lightness ℓ that is still inside sRGB. It is precomputed by bisection on a table: θ in 0.25° steps, and ℓ in steps of 0.1 below 20, 0.5 from 20 to 90, and 0.05 above 90 (1440 × 541 cells). A colour counts as inside sRGB if every linear channel is at least −0.001 times its brightest channel and at most 1.001. Rays of constant OKLab hue graze the RGB cube near its edges, and this tolerance lets S = 1 reach the edge colours such as pure blue. The colours in between differ from their clipped versions by less than a tenth of a just-noticeable difference ([M4-4](experiments/M4-4-layer-and-gamut.md)).

**Evenness across hue,** strength s_θ. c₁ may change around the circle by at most k_θ in log colourfulness per degree. It is computed as a soft lower envelope over all hues θ′ at the same lightness:

```math
\log c_\theta(\theta, \ell) = \operatorname{softmin}_{\theta'} \left[ \log c_{max}(\theta', \ell) + k_\theta\, |\theta - \theta'| \right], \qquad k_\theta = K\,\frac{1 - s_\theta}{s_\theta}
```

and then never above the gamut: log c_θ ≤ log c_max. At s_θ = 0, k_θ is infinite and c_θ is the gamut edge, so every hue reaches as far as sRGB allows. At s_θ = 1, k_θ = 0 and c_θ is flat around the circle, at the level of the least colourful hue at that lightness. K = 0.004 per degree is calibrated so that the circle's evenness rises log-linearly with s_θ ([M5-2](experiments/M5-1-picker-prototype.md)).

**Evenness across lightness,** strength s_ℓ, for each hue. Within ℓ 25–75, let P_top(θ) and P*(θ) be the largest and smallest of c_θ(θ, ℓ) at that hue. c₁ is capped at a level P(θ) between them:

```math
\log P(\theta) = (1 - s_\ell)\,\log P_{top}(\theta) + s_\ell\,\log P^{*}(\theta), \qquad \log c_1 = \operatorname{softmin}\left(\log c_\theta,\ \log P(\theta)\right)
```

At s_ℓ = 0 the cap has no effect. At s_ℓ = 1, S = 1 means the same colourfulness for that hue over the whole middle of the lightness range. Strictly constant colourfulness at every lightness is impossible, because the gamut narrows to a point at black and white ([M5-3](experiments/M5-1-picker-prototype.md), per hue since [M5-8](experiments/M5-8-weight-mapping.md)).

The soft minimum, with temperature τ = 0.01 in log colourfulness, keeps c₁ smooth where two limits meet. It never exceeds the hard minimum:

```math
\operatorname{softmin}(x_i) = \min_i x_i - \tau \log \sum_i e^{-(x_i - \min_j x_j)/\tau}
```

**White at the top.** So that L = 1 is white at every H and S, c₁ is multiplied by a smoothstep that falls from 1 to 0 over the last 0.5 units of ℓ below 100.

**The weights.** w = (w_H, w_C, w_L), each input in [0, 1], normalised to sum 1 (all zero gives ⅓ each). Each weight names a quantity the user works with: the hue weight keeps S comparable as H moves, the lightness weight as L moves, and the chroma weight keeps the range of S. Each evenness is traded against the chroma weight:

```math
s_\theta = \frac{w_H}{\max(w_H + w_C,\ w_L)}, \qquad s_\ell = \frac{w_L}{\max(w_L + w_C,\ w_H)}
```

When the other evenness weight is at most ½, this is the plain trade w_H / (w_H + w_C). The max keeps both strengths continuous over the whole triangle of weights ([M5-8](experiments/M5-8-weight-mapping.md)).

| What you work with | Weights | s_θ | s_ℓ | What S = 1 means |
|---|---|---|---|---|
| Saturation of one colour | (0, 1, 0) | 0 | 0 | the gamut edge at every hue and lightness; all of sRGB is reachable |
| Hue, at fixed S and L | (1, 0, 0) | 1 | 0 | the same colourfulness for every hue at that lightness |
| Lightness of one hue | (0, 0, 1) | 0 | 1 | the same colourfulness along L for that hue; hues keep their own levels |
| Hue and lightness (multi-hue scales) | (1, 0, 1) | 1 | 1 | the same colourfulness everywhere, as far as the gamut allows |
| A disc at fixed L | (1, 1, 0) | ½ | 0 | half-way between an even circle and the gamut edge |
| Saturation and lightness of one hue | (0, 1, 1) | 0 | ½ | half-way between the gamut edge and constant colourfulness along L |
| Everything | (1, 1, 1) | ½ | ½ | half of each evenness |

Evenness costs reach: at (1, 0, 1), 9 % of sRGB is reachable with S ≤ 1; at (0, 1, 0), all of it. A colour that the current weights can't reach converts to S = 1, the most colourful reachable colour at its hue and lightness.

![Hue–saturation discs at L = 0.5](assets/hue-saturation-discs-L50.png)

Hue–saturation discs at L = 0.5 (angle H, radius S). HSLuv, Okhsl and HCT reach the gamut edge, so some sectors are much more colourful than others. mHSL at (1, 1, 0) evens the rim half-way.

## mHSL to sRGB

Given H, S, L and the weights (with c₁ built once per weight setting):

1. **Clamp.** S and L to [0, 1]; H is periodic.
2. **Hue.** θ from H through the Munsell knots, linear between them.
3. **Lightness.** ℓ is the lightness of the grey with L* = 100 L.
4. **Colourfulness.** c = S · c₁(θ, ℓ). c₁ is read from its table bilinearly in θ and ℓ. Before interpolating in θ, each cell takes the larger of itself and its neighbour, so that the narrow peaks of the gamut at the primaries, narrower than a cell, aren't flattened.
5. **Inverse of aLCh26.** (ℓ, c, θ) → XYZ, as in [the inverse](#the-inverse), then XYZ → linear sRGB with the sRGB matrix.
6. **Rare points outside sRGB.** If the result lies outside sRGB beyond the tolerance (this happens near black and at the peaks of the primaries), c is lowered at the same θ and ℓ by bisection on a factor, keeping the hue within 1°, until it fits. Channels are not clipped one by one, because that would change the hue.
7. **Output.** Clip to [0, 1] and encode with the sRGB transfer function.

## sRGB to mHSL

1. **Linear light.** Decode the sRGB channels and convert to XYZ.
2. **aLCh26.** CAM16 J, C, h and M; ℓ by the formula above, c = M, θ the OKLab hue.
3. **Hue.** H from θ through the Munsell knots.
4. **Lightness.** L is the L* of the grey with the same ℓ, divided by 100. The few near-white colours whose ℓ lies slightly above white's get L = 1.
5. **Saturation.** S = c / c₁(θ, ℓ), clamped to [0, 1]. Unclamped, S > 1 means the colour lies beyond what the current weights reach. A grey has S = 0 and an undefined hue.

## Constants and tables

| Constant | Value | Source |
|---|---|---|
| Viewing condition | D65, 100 cd/m², L_A 20, Y_b 20, average, D = 1 | [M4-4](experiments/M4-4-layer-and-gamut.md) |
| H–K formula | Hellwig, Stolitzka & Fairchild (2022) | [M4-3](experiments/M4-3-hk-lightness.md) |
| H–K strength s_HK | 0.87 | [M5-7](experiments/M5-7-hk-dark-fade.md) |
| H–K fade J₀ | 30 (CAM16 J) | [M5-7](experiments/M5-7-hk-dark-fade.md) |
| Evenness across hue K | 0.004 per degree | [M5-2](experiments/M5-1-picker-prototype.md) |
| Lightness band of the plateau | ℓ 25–75 | [M5-3](experiments/M5-1-picker-prototype.md) |
| Soft-minimum temperature τ | 0.01 (log colourfulness) | [M5-1](experiments/M5-1-picker-prototype.md) |
| White taper | last 0.5 units of ℓ | [M5-5](experiments/M5-4-evaluation.md) |
| sRGB tolerance | channels ≥ −0.001 × brightest, ≤ 1.001 | [M4-4](experiments/M4-4-layer-and-gamut.md) |

| Table | Size | Built by |
|---|---|---|
| Gamut edge c_max(θ, ℓ) | 1440 × 541 | [`gamut_fine.py`](../research/experiments/m5/gamut_fine.py) |
| Munsell hue knots | 40 angles | [`hue_spacing.py`](../research/experiments/m5/hue_spacing.py) |
| Grey lightness, ℓ against L* | 2001 points | computed when mHSL is set up |

The gamut table depends on aLCh26. It has to be rebuilt whenever the viewing condition or the Helmholtz–Kohlrausch constants change.

## Comparison

The full comparison, with all renderings, is in [comparison.md](comparison.md). In short: mHSL against HSL, HSLuv, Okhsl and HCT on the same grid, with human data that weren't used to build it ([M5-4](experiments/M5-4-evaluation.md), rerun after [M5-8](experiments/M5-8-weight-mapping.md)). H–K is in units of L × 100; the coefficients of variation (CV) are lower when more even.

| | HSL | HSLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|
| H–K: L(test) − L(grey), RMS, Fairchild & Pirrotta / Wyszecki 1967 / Sanders & Wyszecki | 11.7 / 13.0 / 12.7 | 7.2 / 5.5 / 6.0 | 7.1 / 5.6 / 5.2 | 7.2 / 5.5 / 6.0 | **4.2 / 1.7 / 1.4** |
| Constant hue (Xiao 2011), median drift, in each space's own hue angle (not strictly comparable; see [comparison](comparison.md#measures)) | 2.8° | 2.9° | 3.5° | 3.5° | 3.6° |
| Hue drift along S | 4.5° | 2.4° | 0.06° | 5.8° | **≤ 0.03°** |
| Munsell value steps, CV | 0.31 | **0.03** | 0.04 | **0.03** | 0.12 |
| Munsell chroma steps, CV | 0.61 | 0.66 | 6.4 | 0.60 | **0.49** (0, 0, 1) – 0.80 (1, 0, 0) |
| OSA-UCS lightness steps, CV | 0.16 | 0.14 | 0.14 | 0.14 | 0.16 |
| Hue circle at S = 1, colourfulness ratio min/max | 0.49 | 0.35 | 0.50 | 0.35 | 0.37 (0, 1, 0) – **1.00** (1, 0, 0) |
| sRGB reachable (S ≤ 1.02) | 0.97* | 1.00 | 1.00 | 0.98 | 1.00 (0, 1, 0) – 0.09 (1, 0, 1) |

\* 1.00 by construction; the measure gives 0.97 because colour libraries differ slightly.

**What the comparison supports:**
- mHSL is the only space tested in which colours that look equally light get about the same L.
- The S slider changes neither hue nor lightness at any weight setting.
- The weights produce the intended trade-offs between evenness and reach.

**What it doesn't support:** better hue constancy than Okhsl, whose hue mHSL shares, or more even lightness steps than the spaces built on L*, which have a home advantage on Munsell value.

![Lightness ramps from black to white at S = 1](assets/lightness-ramps.png)

Lightness ramps from black to white at S = 1, for the hues of the sRGB primaries and secondaries.

![Saturation ramps at L = 0.5](assets/saturation-ramps-L50.png)

Saturation ramps from S = 1 to grey at L = 0.5. mHSL darkens the saturated end so that, according to the Helmholtz–Kohlrausch data, it looks as light as the grey; HSLuv, Okhsl and HCT keep its luminance, so it looks lighter. On a display the difference can look smaller than the data predict (see [Limitations](#limitations)).

![Colour differences in the hue–saturation disc at L = 0.5](assets/colour-difference-ellipses.png)

Where a colour difference of ΔE00 = 2 (CIEDE2000) reaches in each space's hue–saturation disc at L = 0.5. Equal circles would mean a uniform disc.

## Limitations

- **One viewing condition and one gamut.** aLCh26 is defined for D65 at the reference condition above, and mHSL for sRGB only.
- **The Helmholtz–Kohlrausch correction is uncertain.** Its strength and its fade were chosen after seeing the data and the renderings. The fade makes the L steps of dark chromatic colours about 30 % larger than in the mid range (Munsell value CV 0.067 → 0.12). Viewed on a display, the uncorrected version can look more even; the data say otherwise, and they come from surface colours, not displays.
- **Hue.** aLCh26 uses OKLab's hue and has no advantage in hue constancy; some lightness-dependent drift remains in yellow, green and blue. With Munsell spacing, equal H steps differ in colour difference (CV 0.40 at the hue corner).
- **Steps at the primaries.** At full reach (0, 1, 0), S = 1 follows sRGB's narrow peaks at the primaries: the largest change between hues 1° apart is ΔE′ 8.4, against 4.9 for HSLuv. Any weight on hue smooths it.
- **Numerical parts.** The inverse needs two iterative solves and a 1440 × 541 table. Near the blue primary, a few grid points round-trip with an S error of up to 0.03.
- **Research code only.** There is no library yet.

## References

- **CAM16:** Li, C., Li, Z., Wang, Z., Xu, Y., Luo, M. R., Cui, G., Melgosa, M., Brill, M. H. & Pointer, M. (2017). Comprehensive color solutions: CAM16, CAT16, and CAM16-UCS. *Color Res. Appl.* 42(6), 703–718.
- **Helmholtz–Kohlrausch correction:** Hellwig, L., Stolitzka, D. & Fairchild, M. D. (2022). *Color Res. Appl.* Implementation: [colour-science](https://colour.readthedocs.io/en/latest/_modules/colour/appearance/hellwig2022.html).
- **OKLab:** Ottosson, B. (2020). [A perceptual color space for image processing](https://bottosson.github.io/posts/oklab/).
- **Munsell renotation:** Newhall, S. M., Nickerson, D. & Judd, D. B. (1943). Final report of the O.S.A. subcommittee on the spacing of the Munsell colors. *JOSA* 33(7), 385–418.
- **Helmholtz–Kohlrausch data:** Fairchild, M. D. & Pirrotta, E. (1991). *Color Res. Appl.* 16(6), 385–393. Wyszecki, G. (1967) and Sanders, C. L. & Wyszecki, G. (1964), as tabulated in Wyszecki & Stiles (1982), *Color Science*, 2nd ed.
- **Constant hue:** Hung, P.-C. & Berns, R. S. (1995). *Color Res. Appl.* 20(5), 285–295. Ebner, F. & Fairchild, M. D. (1998). *Proc. SPIE* 3300, 107–117. Xiao, K., Wuerger, S., Fu, C. & Karatzas, D. (2011). *Color Res. Appl.* 36(5), 316–323.
- **CIEDE2000:** Melgosa, M. et al. (2016). *JOSA A* 33(12), 2289.
- **Comparison spaces:** HSLuv, Okhsl and HCT as implemented in [ColorAide](https://github.com/facelessuser/coloraide); [Ottosson, Okhsv and Okhsl](https://bottosson.github.io/posts/colorpicker/).
