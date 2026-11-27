# aLCh26 and mHSL

This document defines aLCh26 (appearance LCh, version 2026) and mHSL (modulated HSL): how they are built, how to convert to and from RGB (red, green, blue), and why each part is the way it is. What the two spaces are for and how to choose the weights is in the [README](README.md). How mHSL compares with other picker spaces is in [comparison.md](comparison.md).

- [aLCh26](#alch26)
  - [Lightness ℓ](#lightness-ℓ)
  - [Colourfulness c and hue θ](#colourfulness-c-and-hue-θ)
  - [The inverse](#the-inverse)
- [mHSL](#mhsl)
  - [The hue axis](#the-hue-axis)
  - [The lightness axis](#the-lightness-axis)
  - [Saturation and the weights](#saturation-and-the-weights)
  - [Reach](#reach)
- [mHSL to RGB](#mhsl-to-rgb)
- [RGB to mHSL](#rgb-to-mhsl)
- [Design decisions](#design-decisions)
- [Constants and tables](#constants-and-tables)
- [References](#references)

## aLCh26

aLCh26 is CAM16 (Li et al. 2017) at one reference viewing condition, with the hue angle taken from OKLab (Björn Ottosson's perceptual colour space). aLCh26 is fixed and has no weights, it describes every colour by its lightness ℓ, colourfulness c and hue angle θ. Its colourfulness c is absolute, the same quantity at every hue and lightness, so aLCh26 is not bounded by any gamut.

| Viewing condition | Value |
|---|---|
| White | D65 |
| Adapting luminance L_A | 20 cd/m² |
| Background Y_b | 20 |
| Surround | average |
| Adaptation | complete (D = 1, illuminant discounted) |

With complete adaptation, greys of the display have colourfulness exactly 0, and white has lightness exactly 100.

### Lightness ℓ

ℓ is CAM16 lightness J. aLCh26 deliberately makes no correction for the Helmholtz–Kohlrausch effect, the extra lightness that saturated colours appear to have, compared with a grey of the same luminance. A correction was built and tested, and on a display it made things worse. Why it was dropped, and why the data behind it weren't used are in [Design decisions](#no-helmholtzkohlrausch-correction).

### Colourfulness c and hue θ

- **c** is CAM16 colourfulness M.
- **θ** is the OKLab hue angle, atan2(b, a) in degrees, computed from the same colour's XYZ (CIE 1931 tristimulus values). Why OKLab's hue and not CAM16's: see [Design decisions](#hue). With complete adaptation, OKLab hue is monotone in CAM16 hue at every fixed J and M, so aLCh26 stays invertible.

### The inverse

From (ℓ, c, θ) back to XYZ, J = ℓ and M = c, and one quantity is found numerically: the **CAM16 hue h** such that the colour (J, M, h) has OKLab hue θ. It is found by the secant method on h: each step inverts CAM16 once and takes the slope of OKLab hue against CAM16 hue from the step before, with steps limited to 60°. The libraries start from a table of the offset between the two hues and its slope, made at J 50 and M 30, which lands within about 2°, and stop at 10⁻¹⁰ degrees, usually after four or five inversions. The shader starts from the neighbouring pixel's solution and stops at 0.001°, less closely for weak colours, where single precision can't resolve the hue. Then CAM16's inverse gives XYZ. A grey (c = 0) needs no search.

## mHSL

In this document H, S and L are each in [0, 1], which keeps the formulas simple. The implementations, and the [README](README.md#coordinates-and-weights), use h = 360 H in degrees, s = S and l = 100 L.

mHSL maps H to θ and L to ℓ, the same at every weight setting. S scales colourfulness from grey (S = 0) to a surface c₁(θ, ℓ) at S = 1, which comes from the gamut and is shaped by the weights. So S is saturation in the HSL sense: a share of what the space reaches at that hue and lightness, not colourfulness relative to brightness.

### The hue axis

H follows the Munsell hue circle. Each of the 40 Munsell hue pages (2.5R, 5R, … 10RP) is a knot: its OKLab hue angle is the circular mean over the Munsell renotation chips of that page with value 3–8 and chroma ≥ 4, adapted to D65 with CAT02 (the chromatic adaptation transform of the CIE's 2002 colour appearance model). Its H is

```math
H = \frac{(\text{hue index} - 5) \bmod 100}{100}
```

so that H = 0 is 5R (OKLab 21.8°), H = 0.25 is 10Y, H = 0.5 is 5BG, and so on. Between knots, H is linear in θ. The map is monotone in both directions and the same at every lightness and saturation, so a line of constant H is a line of constant OKLab hue. The red of sRGB (standard RGB) lies at H = 0.026. 

### The lightness axis

L is the CIE L* of the grey with the same lightness ℓ, divided by 100. For a colour with lightness ℓ, take the grey (on the D65 axis) whose ℓ is the same; its luminance Y gives L* by the CIE formula, and L = L*/100. In the other direction, L gives L*, L* gives the grey's Y, and the grey's ℓ is the target lightness. This is a one-dimensional table of CAM16 J against L*, here with 2001 points.

So L = 0 is black, L = 1 is white, and [equal L steps are equal L* steps for greys](#lightness-scale). A chromatic colour gets the L of the grey with the same CAM16 lightness.

### Saturation and the weights

**The gamut.** S refers to an RGB gamut, given by its linear RGB to XYZ matrix and its gamut edge c_max (below): sRGB by default, or Display P3. sRGB uses the matrix of the sRGB standard (IEC 61966-2-1, of the International Electrotechnical Commission). Display P3's matrix is worked out from its primaries and the white of the sRGB matrix, so that greys are the same in both. Both use the sRGB transfer function. H and L don't depend on the gamut; only c₁ does.

**What the weights change.** mHSL is a cylinder mapped into aLCh26. H and L map to θ and ℓ the same way under every weight setting. Only the radial part depends on the weights, through c₁. So the weights decide where the cylinder's wall, S = 1, lies inside the gamut. On its surface at (0, 1, 0), evened out around the hue circle at (1, 0, 0), levelled across lightness at (0, 0, 1). Between the wall and the surface lie the colours those weights can't reach.

The weights never touch hue or lightness. Those stay perceptual at every setting. The weights only decide where the 100 % mark of S sits, so the S slider never changes hue or lightness, and the price of evenness is reach.


![The S = 1 surface for the three corner weights, in mHSL and in aLCh26](assets/design-weight-solids.png)

S scales colourfulness from grey to a surface c₁(θ, ℓ):

```math
c = S \cdot c_1(\theta, \ell), \qquad S \in [0, 1]
```

c₁ starts from the edge of the gamut and is lowered by two operations. The weights set their strengths.

**The gamut edge.** c_max(θ, ℓ) is the largest colourfulness at hue θ and lightness ℓ that is still inside the gamut. It is precomputed by bisection on a table: θ in 0.25° steps, and ℓ in steps of 0.1 below 20, 0.5 from 20 to 90, and 0.05 above 90 (1440 × 541 cells). For Display P3 the 0.05 steps start at 80 (1440 × 721 cells; see [Viewing condition and gamut edge](#viewing-condition-and-gamut-edge)). A colour counts as inside the gamut if every linear channel is at least −0.001 times its brightest channel and at most 1.001. This tolerance lets S = 1 reach the edge colours such as pure blue (see [Viewing condition and gamut edge](#viewing-condition-and-gamut-edge)).

**Evenness across hue,** strength s_θ. c₁ may change around the circle by at most k_θ in log colourfulness per degree. It is computed as a soft lower envelope over all hues θ′ at the same lightness:

```math
\log c_\theta(\theta, \ell) = \operatorname{softmin}_{\theta'} \left[ \log c_{max}(\theta', \ell) + k_\theta\, |\theta - \theta'| \right], \qquad k_\theta = K\,\frac{1 - s_\theta}{s_\theta}
```

and then never above the gamut: log c_θ ≤ log c_max. At s_θ = 0, k_θ is infinite and c_θ is the gamut edge, so every hue reaches as far as the gamut allows. At s_θ = 1, k_θ = 0 and c_θ is flat around the circle, at the level of the least colourful hue at that lightness. K = 0.004 per degree (see [Saturation controls](#saturation-controls)).

**Evenness across lightness,** strength s_ℓ, for each hue. Within ℓ 25–75, let P_top(θ) and P*(θ) be the largest and smallest of c_θ(θ, ℓ) at that hue. c₁ is capped at a level P(θ) between them:

```math
\log P(\theta) = (1 - s_\ell)\,\log P_{top}(\theta) + s_\ell\,\log P^{*}(\theta), \qquad \log c_1 = \operatorname{softmin}\left(\log c_\theta,\ \log P(\theta)\right)
```

At s_ℓ = 0 the cap has no effect. At s_ℓ = 1, S = 1 means the same colourfulness for that hue over the whole middle of the lightness range. Strictly constant colourfulness at every lightness is impossible, because the gamut narrows to a point at black and white.

The soft minimum, with temperature τ = 0.01 in log colourfulness, keeps c₁ smooth where two limits meet. It never exceeds the hard minimum:

```math
\operatorname{softmin}(x_i) = \min_i x_i - \tau \log \sum_i e^{-(x_i - \min_j x_j)/\tau}
```

**White at the top.** So that L = 1 is white at every H and S, c₁ is multiplied by a smoothstep that falls from 1 to 0 over the last 0.5 units of ℓ below 100.

**The weights.** w = (w_H, w_C, w_L), each input in [0, 1], normalised to sum 1 (all zero gives ⅓ each). How to choose them is in the [README](README.md#choosing-the-weights). Each evenness is traded against the chroma weight:

```math
s_\theta = \frac{w_H}{\max(w_H + w_C,\ w_L)}, \qquad s_\ell = \frac{w_L}{\max(w_L + w_C,\ w_H)}
```

When the other evenness weight is at most ½, this is the plain trade w_H / (w_H + w_C). The max keeps both strengths continuous over the whole [triangle of weights](#saturation-controls).

### Reach

A colour that the current weights can't reach converts to S = 1, the most colourful reachable colour at its hue and lightness. A colour counts as reachable up to S = 1.01: the gamut's narrow peaks at the primaries come out a little above S = 1, because c₁ is interpolated from its table, and they stay reachable.

How much of the gamut the settings reach, measured on sRGB in 64 steps per channel (262'144 colours) with that tolerance:

| Weights | Share of sRGB reached |
|---|---|
| (0, 1, 0) | 100 % |
| (0, 1, 1) | 51 % |
| (1, 1, 0) | 35 % |
| (1, 1, 1) | 26 % |
| (0, 0, 1) | 24 % |
| (1, 0, 0) | 20 % |
| (1, 0, 1) | 11 %, mostly greys, pastels and muted colours |


## mHSL to RGB

Given H, S, L and the weights (with c₁ built once per weight setting):

1. **Clamp.** S and L to [0, 1]; H is periodic.
2. **Hue.** θ from H through the Munsell knots, linear between them.
3. **Lightness.** ℓ is the lightness of the grey with L* = 100 L.
4. **Colourfulness.** c = S · c₁(θ, ℓ). c₁ is read from its table bilinearly in θ and ℓ. Before interpolating in θ, each cell takes the larger of itself and its neighbour, so that the narrow peaks of the gamut at the primaries, narrower than a cell, aren't flattened.
5. **Inverse of aLCh26.** (ℓ, c, θ) → XYZ, as in [the inverse](#the-inverse), then XYZ → linear RGB with the gamut's matrix.
6. **Rare points outside the gamut.** If the result lies outside the gamut beyond the tolerance (this happens near black and at the peaks of the primaries), c is lowered at the same θ and ℓ by bisection on a factor, keeping the hue within 1°, until it fits. Channels are not clipped one by one, because that would change the hue.
7. **Output.** Clip to [0, 1] and encode with the sRGB transfer function, which every gamut here uses.

## RGB to mHSL

1. **Linear light.** Decode the channels with the sRGB transfer function and convert to XYZ with the gamut's matrix.
2. **aLCh26.** CAM16 J, C, h and M; ℓ by the formula above, c = M, θ the OKLab hue.
3. **Hue.** H from θ through the Munsell knots.
4. **Lightness.** L is the L* of the grey with the same ℓ, divided by 100. The few near-white colours whose ℓ lies slightly above white's get L = 1.
5. **Saturation.** S = c / c₁(θ, ℓ), clamped to [0, 1]. Unclamped, S > 1 means the colour lies beyond what the current weights reach. A grey has S = 0 and an undefined hue.

## Design decisions

The choices above rest on a series of experiments whose protocols were fixed before they ran. The main findings:

### Why CAM16

The project started by trying to learn the geometry of colour space directly from human discrimination data, as a local metric fitted to open colour-matching studies (MacAdam 1942; Brown & MacAdam 1949; Brown 1957; Wyszecki & Fielder 1971) and to modern threshold data (Hong et al. 2026).

- **Learning works where data are dense.** In one plane with modern data, the learnt metric reproduced the measured threshold ellipses within their own uncertainty.
- **In three dimensions it doesn't beat CAM16-UCS (the uniform colour space of CAM16).** On studies held out from fitting, CAM16-UCS was slightly better (1.32 against 1.40 in median distance between predicted and measured ellipsoids, not significant). Corrections learnt on top of CAM16-UCS helped on one study and hurt on another.
- **At larger differences CAM16-UCS comes close to the best.** On COMBVD (the combined visual data set behind CIEDE2000, the CIE's colour-difference formula of 2000), its STRESS (standardised residual sum of squares, lower is better) was 31.8, against 29.2 for CIEDE2000, which was fitted to these data, 42.9 for CIELAB (the CIE 1976 L*a*b* colour space) and 47.4 for OKLab. It was second best on the equal-step scales of OSA-UCS (Uniform Color Scales of the Optical Society of America) and Munsell value.
- **The original CAM16, not the revised one.** The revised CAM16 of Hellwig & Fairchild (2022) was worse than the original on the ellipsoids and on COMBVD.

So aLCh26 builds on CAM16 instead of a learnt geometry: the open data come from too few observers for a learnt model to carry over to new data.

### No Helmholtz–Kohlrausch correction

Saturated colours look lighter than a grey of the same luminance. aLCh26 was first built with a correction for it, the published formula of Hellwig, Stolitzka & Fairchild (2022) on CAM16's lightness, scaled and faded out near black, and then without. The version without was kept.

**What the correction does on the data.** Three classic sets of lightness matches pair a chromatic colour with the grey that observers judged equally light. Error = predicted lightness of the colour minus that of its grey, in CAM16 J; bias / RMS (root mean square):

| | Fairchild & Pirrotta | Wyszecki 1967 | Sanders & Wyszecki |
|---|---|---|---|
| CAM16 J, no correction (used) | −4.4 / 6.9 | −5.8 / 6.3 | −4.8 / 5.5 |
| published formula | +1.1 / 4.2 | −0.3 / 1.6 | +1.5 / 2.3 |

![Predicted against observed Helmholtz–Kohlrausch effect for three data sets](assets/design-hk-scatter.png)

Each point is one test colour: across, how much lighter observers saw it than a grey of the same CAM16 lightness; up, what the published correction predicts. The diagonal would be perfect; the dashed line is no correction, which aLCh26 uses.

**Why these data weren't used:**
- **Conditions unlike a screen.** The three sets are matches made between 1964 and 1991: Munsell papers under an illuminant (Fairchild & Pirrotta 1991), ceramic tiles (Wyszecki 1967) and coloured light fields of 10° at 20 cd/m² (Sanders & Wyszecki 1964). Two of them are surface colours, and all compare separate patches side by side, not colours on a self-luminous display within a picker.
- **The one recent data set doesn't fit sRGB.** Zhang et al. (2023) measured on a laser display, but most of its 30 colours lie outside sRGB and its white luminance isn't given. Even the published formula misses its effect by 15 units, so it can't calibrate a correction for sRGB colours.
- **The data don't agree on a correction.** Fitted to each set separately, the best strength of the published formula is 0.88, 0.99 and 0.74, and the sets disagree about which hues need more or less. None of them is darker than J ≈ 21, so near black any correction is an extrapolation; there it made dark saturated colours far too dark and had to be faded out by hand.
- **On a display the correction made things worse.** With it, saturated colours in the renderings looked darker than greys of the same L: the grey centre of the hue–saturation discs looked lighter than the rim, at every strength between the published one and 0.5. Without it, discs and ramps looked the most even. This is the judgement of one observer on one display (the author of this project on his laptop), not a measurement, and it is the reason for the choice.

![Hue–saturation discs at L = 0.5, mHSL without and with the Helmholtz–Kohlrausch correction](assets/design-hk-discs-L50.png)

Hue–saturation discs at L = 0.5. The last two are mHSL at (1, 1, 0): without the correction, as used, and with the published correction applied unchanged. With it, the saturated rim is darker than the grey centre, so the centre stands out; without it, the disc is even.

![Hue–saturation discs at L = 0.1, mHSL without and with the Helmholtz–Kohlrausch correction](assets/design-hk-discs-L10.png)

The same at L = 0.1. Near black the published correction makes the rim almost black: its mean L* is about 3, against the grey's 10. Fading the correction out near black and lowering its strength to 0.87 reduced this but didn't remove it; the grey centre still stood out at every lightness.

![Saturation ramps at L = 0.5 for several Helmholtz–Kohlrausch strengths](assets/design-hk-strength-ramps.png)

Saturation ramps from S = 1 to grey at L = 0.5, with the correction at strength 1 (published) and 0.87 (tried), and without it (strength 0, used), with HCT (hue, chroma, tone) for reference. The stronger the correction, the darker the saturated end.

**What dropping it changes.** L becomes the L* of the grey with the same CAM16 lightness. Lightness steps become as even as in the spaces built on L* (CV, coefficient of variation, on Munsell value 0.12 → 0.026; on OSA-UCS 0.156 → 0.143), and the steps of the L slider in CAM16-UCS become about twice as even. On the three lightness-match sets, mHSL's error rises to the level of HSLuv, Okhsl and HCT, none of which corrects for the effect either ([comparison](comparison.md#measures)).

### Hue

- **OKLab's hue stays more constant than CAM16's** on all three constant-hue data sets tested (Hung & Berns 1995; Ebner & Fairchild 1998; Xiao et al. 2011). On the first two, OKLab has a home advantage, because its hue was fitted to them; the third has only four hues.
- **A fitted correction of CAM16's hue didn't transfer.** With 14 parameters fitted to 43 hue families, it captured the drift within the data it was fitted to, but helped on one data set, hardly on another and hurt on the third.

### Viewing condition and gamut edge

- **Complete adaptation** makes the display's greys exactly neutral (c = 0) and white exactly ℓ = 100.
- **The tolerance.** Rays of constant OKLab hue graze the RGB cube near its edges; every gamut uses the same tolerance. In sRGB, for pure blue, the ray leaves sRGB at c = 64.0 and reaches pure blue itself at 71.2. The colours in between lie outside sRGB by at most 0.0007 in one linear channel; clipping changes them by at most ΔE′ 0.08 (colour difference in CAM16-UCS; a just-noticeable difference is about 2). The tolerance lets S = 1 reach the edge colours.
- **The fine gamut table** (0.25° in hue, read with peak-keeping interpolation) keeps the gamut's narrow peaks at the primaries. With the earlier 1° table, 78.9 % of the colours on the edges of the RGB cube below L = 0.99 were reachable; with the fine table, 1'522 of 1'536 in 8-bit steps along the edges. The other 14 lie on the edge between yellow and green at ℓ 86–90, where the ridge of the gamut crosses the 0.5 steps of ℓ at a steep angle; they come out at S up to 1.015, just beyond reach. In Display P3 the same happened to more colours, so its table steps by 0.05 from ℓ 80 instead of 90, and then every colour on its cube's edges below L = 0.99 is reachable.

![The sRGB gamut edge over mHSL hue and lightness](assets/design-gamut-edge.png)

The gamut edge c_max over hue and lightness: how colourful sRGB can get. It is lopsided: reds and magentas peak in the middle, yellows near white, blues low, and all of it narrows to zero at black and white. The sharp ridges are the primaries. This shape is why S can't be both even and reach the whole gamut.

### Hue spacing

The spacing only decides how H is numbered: how far apart equal H steps lie around the circle. Which colours share a hue is set by the OKLab angle under every spacing (see [Hue](#hue)). Four ways of spacing H were compared. Each is favoured by one measure, by construction:

| Spacing | Munsell hue steps, CV | Unique hues off from ¼ steps | Hue circle at L = 0.6, CV of steps in CAM16-UCS |
|---|---|---|---|
| equal OKLab angle | 0.40 | 16°–58° | 0.057 |
| unique hues at ¼ steps | 0.33 | 0 | 0.26 |
| **Munsell hue (used)** | **0.15** | 11°–40° | 0.39 |
| equal CAM16 angle | 0.43 | 8°–27° | 0.013 |

Munsell hue was chosen because its steps come from direct judgements of equal hue differences, and because L is spaced like L*, which also comes from Munsell. The price: equal H steps differ in colour difference, so along a hue slider some stretches of the circle change visibly faster than others. Equal OKLab angle would be even in colour difference, but would give some hue regions more of the circle than others. The two measures stand for two meanings of even hue steps; mHSL follows how the hue itself looks.

![Hue strips for the four hue spacings](assets/design-hue-spacing.png)

The same equally colourful hue circle at L = 0.6, spaced four ways. The dots are the unique red, yellow, green and blue that observers chose (Xiao et al. 2011). The spacings differ in where the unique hues fall and in how much of the circle each hue region gets; only the second puts the unique hues at quarter steps, by construction.

### Lightness scale

With L = ℓ / 100, equal L steps were uneven on Munsell value. Spacing L like the L* of the grey with the same ℓ makes them as even as in the spaces built on L* (CV 0.026). The taper at the top of c₁ makes L = 1 white at every H and S; before, S = 1 at L = 1 gave a pale tint.

### Saturation controls

- **K** is calibrated so that the evenness of the hue circle (least over most colourful hue, in log) rises in equal steps with s_θ, from the gamut's own unevenness at s_θ = 0 to an even circle at s_θ = 1.
- **The plateau** moves log-linearly from no effect to the least colourful level in ℓ 25–75. It has no constant to calibrate.
- **The weight mapping** names the quantities the user works with. It reproduces the earlier corner settings exactly (largest difference in c₁: 0), and both strengths change by at most 0.02 between neighbouring weights 0.01 apart.

![The two evenness strengths over the triangle of weights](assets/design-weight-strengths.png)

The strengths s_θ and s_ℓ over all weight settings. Evenness across hue is full at the hue corner and stays full along the edge towards lightness as far as (1, 0, 1); evenness across lightness, likewise from the lightness corner. Both are full at (1, 0, 1) and zero at the chroma corner; the balanced setting (1, 1, 1) gets half of each.

## Constants and tables

| Constant | Value | Source |
|---|---|---|
| Viewing condition | D65, 100 cd/m², L_A 20, Y_b 20, average, D = 1 | [Viewing condition](#viewing-condition-and-gamut-edge) |
| Lightness correction | none (no Helmholtz–Kohlrausch correction) | [Design decisions](#no-helmholtzkohlrausch-correction) |
| Evenness across hue K | 0.004 per degree | [Saturation controls](#saturation-controls) |
| Lightness band of the plateau | ℓ 25–75 | [Saturation controls](#saturation-controls) |
| Soft-minimum temperature τ | 0.01 (log colourfulness) | design choice |
| White taper | last 0.5 units of ℓ | [Lightness scale](#lightness-scale) |
| Gamut tolerance | channels ≥ −0.001 × brightest, ≤ 1.001 | [Gamut edge](#viewing-condition-and-gamut-edge) |

| Table | Size | 
|---|---|
| Gamut edge c_max(θ, ℓ) | 1440 × 541 (sRGB), 1440 × 721 (Display P3) | 
| Munsell hue knots | 40 angles | 
| Grey lightness, ℓ against L* | 2001 points | 

Each gamut table depends on aLCh26 and on its gamut. It has to be rebuilt whenever the viewing condition changes.

## References

- **CAM16:** Li, C., Li, Z., Wang, Z., Xu, Y., Luo, M. R., Cui, G., Melgosa, M., Brill, M. H. & Pointer, M. (2017). Comprehensive color solutions: CAM16, CAT16, and CAM16-UCS. *Color Res. Appl.* 42(6), 703–718.
- **Helmholtz–Kohlrausch correction (tested, not used):** Hellwig, L., Stolitzka, D. & Fairchild, M. D. (2022). *Color Res. Appl.* Implementation: [colour-science](https://colour.readthedocs.io/en/latest/_modules/colour/appearance/hellwig2022.html).
- **OKLab:** Ottosson, B. (2020). [A perceptual color space for image processing](https://bottosson.github.io/posts/oklab/).
- **Munsell renotation:** Newhall, S. M., Nickerson, D. & Judd, D. B. (1943). Final report of the O.S.A. subcommittee on the spacing of the Munsell colors. *JOSA* 33(7), 385–418.
- **Helmholtz–Kohlrausch data:** Fairchild, M. D. & Pirrotta, E. (1991). *Color Res. Appl.* 16(6), 385–393. Wyszecki, G. (1967) and Sanders, C. L. & Wyszecki, G. (1964), as tabulated in Wyszecki & Stiles (1982), *Color Science*, 2nd ed. Zhang, S. et al. (2023). *Micromachines* 14(10), 1850.
- **Constant hue:** Hung, P.-C. & Berns, R. S. (1995). *Color Res. Appl.* 20(5), 285–295. Ebner, F. & Fairchild, M. D. (1998). *Proc. SPIE* 3300, 107–117. Xiao, K., Wuerger, S., Fu, C. & Karatzas, D. (2011). *Color Res. Appl.* 36(5), 316–323.
- **CIEDE2000:** Melgosa, M. et al. (2016). *JOSA A* 33(12), 2289.
- **Colour-matching studies:** MacAdam, D. L. (1942). *JOSA* 32(5), 247–274. Brown, W. R. J. & MacAdam, D. L. (1949). *JOSA* 39(10), 808–834. Brown, W. R. J. (1957). *JOSA* 47(2), 137–143. Wyszecki, G. & Fielder, G. H. (1971). *JOSA* 61(9), 1135–1152.
- **Threshold data:** Hong et al. (2026), data on OSF (Open Science Framework), project k27js.
- **STRESS:** García, P. A., Huertas, R., Melgosa, M. & Cui, G. (2007). *JOSA A* 24(7), 1823–1829.
- **Revised CAM16:** Hellwig, L. & Fairchild, M. D. (2022). *Color Res. Appl.*
