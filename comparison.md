# mHSL compared with HSL, HSLuv, HPLuv, Okhsl and HCT

This document compares mHSL with classic HSL and four other perceptual picker spaces: [HSLuv](https://www.hsluv.org/), its pastel variant [HPLuv](https://www.hsluv.org/comparison/), [Okhsl](https://bottosson.github.io/posts/colorpicker/) and [HCT](https://github.com/material-foundation/material-color-utilities) (Google's Material Design colour space). How mHSL works is in [colour-space.md](colour-space.md).

- [Overview](#overview)
- [How they are compared](#how-they-are-compared)
- [Hue strips](#hue-strips)
- [Hue spacing](#hue-spacing)
- [Hue–lightness fields](#huelightness-fields)
- [Saturation–lightness field](#saturationlightness-field)
- [Hue–saturation discs](#huesaturation-discs)
- [Colour differences](#colour-differences)
- [Lightness ramps](#lightness-ramps)
- [Saturation ramps](#saturation-ramps)
- [Measures](#measures)
- [Conclusion](#conclusion)
- [References](#references)

## Overview

HSLuv, HPLuv, Okhsl and mHSL give an HSL-like interface with perceptually meaningful lightness and saturation. HCT gives hue, chroma and tone instead, with no saturation. They differ in where hue and saturation come from, and how much work the gamut boundary takes.

| | HSL | HSLuv | HPLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|---|
| Built on | sRGB, gamma-encoded | CIELUV (CIE 1976 L*u*v*) | CIELUV | OKLab | CAM16 and CIE L* | aLCh26: CAM16 lightness and colourfulness, OKLab hue |
| Lightness | mean of largest and smallest channel | CIE L* | CIE L* | OKLab lightness with a toe, close to L* | CIE L* (tone) | L* of the grey with the same CAM16 lightness |
| Hue | HSV (hue, saturation, value) hue | CIELUV hue angle | CIELUV hue angle | OKLab hue | CAM16 hue angle | OKLab hue, spaced by the Munsell hue circle |
| Saturation | share of the channel range at that lightness | CIELUV chroma as a share of the gamut's maximum | CIELUV chroma as a share of the largest circle inside the gamut at that lightness | OKLab chroma, mapped through fitted functions to look even | none (absolute chroma); here as a share of the gamut's maximum | CAM16 colourfulness as a share of a surface set by the weights, from the gamut edge to fully even |
| Gamut boundary | built in | ray against six lines per lightness | distance to six lines per lightness | fitted functions | searched numerically | precomputed table |
| Greys | exact | exact | exact | exact | slightly chromatic (incomplete adaptation) | exact (complete adaptation) |

## How they are compared

Each space is used with its own coordinates, scaled to H, S and L in [0, 1]. HSLuv, HPLuv, Okhsl and HCT come from [ColorAide](https://github.com/facelessuser/coloraide). HCT has no saturation, so here its S is its chroma as a share of the most sRGB allows at that hue and tone, as in HSLuv. Where spaces are compared at the same hue (the ramps), each space uses the hue of the same pure sRGB colour. Elsewhere each uses its own H scale, so H = 0.25 is a different hue in each space.

## Hue strips

![Hue strips at L = 0.1, 0.5 and 0.9, S = 1, for all spaces](assets/hue-strips.png)

Only H moves, so mHSL is shown with the hue weight (1, 0, 0), next to the default (0, 1, 0) and the balanced setting (1, 1, 1). HSLuv, Okhsl, HCT and mHSL (0, 1, 0) keep the lightness, but their colourfulness follows the gamut. mHSL (1, 0, 0) gives an even, quieter strip, with every hue equally colourful. 

## Hue spacing

![Colour differences between neighbouring hues 10° apart at L = 0.5, S = 1 and 0.5, for HSL, HSLuv, HPLuv, Okhsl, HCT and mHSL at three weight settings](assets/hue-steps.png)

The plot (above) shows how different neighbouring hues look. The colour difference ΔE′ in CAM16-UCS between hues 10° apart on each space's own H axis. Each bar is drawn in the colour halfway between the two hues. The more even the bars, the more equal steps of H look equal. How much the steps vary, as the coefficient of variation (CV: standard deviation over mean), with the smallest and largest step in brackets:

| | HSL | HSLuv | HPLuv | Okhsl | HCT | mHSL (1, 0, 0) | mHSL (0, 1, 0) | mHSL (1, 1, 1) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| S 1, L 0.3 | 49 % (0.8–13.5) | 61 % (2.5–16.2) | **20 % (2.0–4.2)** | 36 % (3.3–12.9) | 30 % (3.4–9.5) | 37 % (1.7–7.4) | 69 % (2.1–22.9) | 41 % (1.9–9.0) |
| S 1, L 0.5 | 53 % (0.7–18.1) | 52 % (3.2–15.4) | **20 % (2.5–5.4)** | 26 % (4.2–11.6) | 25 % (4.3–10.9) | 37 % (2.2–9.4) | 51 % (2.6–16.8) | 38 % (2.4–10.2) |
| S 1, L 0.7 | 36 % (2.4–11.5) | 31 % (3.7–10.4) | 21 % (3.0–6.5) | 18 % (5.0–9.7) | **16 % (5.0–8.5)** | 38 % (2.6–11.1) | 40 % (3.1–11.5) | 38 % (2.4–10.3) |
| S 0.5, L 0.3 | 34 % (1.7–8.0) | 54 % (1.5–8.7) | 18 % (1.2–2.4) | **16 % (2.5–4.1)** | 34 % (1.9–6.2) | 38 % (0.9–4.2) | 71 % (1.2–13.1) | 42 % (1.0–5.1) |
| S 0.5, L 0.5 | 36 % (2.1–10.9) | 45 % (2.0–8.9) | 18 % (1.6–3.1) | **13 % (3.2–4.6)** | 29 % (2.4–7.4) | 38 % (1.2–5.4) | 54 % (1.5–9.9) | 39 % (1.3–5.9) |
| S 0.5, L 0.7 | 31 % (2.4–7.1) | 22 % (2.4–5.4) | 19 % (2.0–3.8) | **7 % (3.1–4.0)** | 20 % (2.9–5.5) | 38 % (1.4–6.5) | 42 % (1.8–6.9) | 39 % (1.4–5.9) |

At full saturation HPLuv is the most even. mHSL is mid-field at best here, for two different reasons:

- **The H axis:** H follows the Munsell hue circle, which comes from observers judging equal-looking steps of hue. Colour-difference formulas are fitted to other data, and the two disagree, most of all in the blues. mHSL gives up equal colour difference for equal-looking hue steps. HPLuv, Okhsl and HCT use the hue angle of CIELUV, OKLab and CAM16, which comes closer to equal colour difference. Measured in Munsell's own hue steps, the order turns round (see [Measures](#measures)). Why, and what the alternatives would cost, is in [Hue spacing](colour-space.md#hue-spacing) in the definition.

- **The gamut edge:** At (0, 1, 0), S = 1 follows the edge of sRGB, so neighbouring hues also differ in colourfulness, that adds to the steps. They are the most uneven of all spaces at five of the six levels. Weight on hue removes most of this part.

## Hue–lightness fields

![Hue–lightness fields at S = 1 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/hue-lightness-field.png)

HCT, HSLuv and Okhsl show the gamut's shape with bright peaks. mHSL (0, 1, 0) shows the same shape, since its S = 1 is the sRGB edge. HPLuv and mHSL (1, 0, 1) lose the peaks.

![Hue–lightness fields at S = 0.25 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/hue-lightness-field-s025.png)

At S = 0.25, HCT, HSLuv and mHSL (0, 1, 0) keep the gamut's peaks even at low saturation  because their S is a share of the gamut. HPLuv and mHSL (1, 0, 1) give the evenest fields.

## Saturation–lightness field

![Saturation–lightness fields at the hue of pure sRGB blue for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/saturation-lightness-field.png)

Each space is shown at its own hue of pure sRGB blue, as in the lightness ramps. Okhsl, HCT, HSLuv and mHSL (0, 1, 0) reach the gamut edge at every lightness. In Okhsl and mHSL (0, 1, 0), which share OKLab's hue, the pure blue is only a narrow peak at the edge. HCT and HSLuv reach it in a broader band, but turn lilac towards white. In mHSL (0, 1, 1), S keeps more of its colourfulness up the page, so the peak is gone. HPLuv stops well short of the edge, so the whole page stays muted.

## Hue–saturation discs

![Hue–saturation discs at L = 0.5 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/hue-saturation-discs-L50.png)

HSL's disc is the most vivid, with its pure hues on the rim at very different lightness. HCT, HSLuv, Okhsl and mHSL (0, 1, 0) reach the gamut edge, so some sectors (red, blue, magenta) are much more colourful than others. mHSL (1, 1, 0) evens the rim, the strong sectors are toned down, the weak ones keep their colour. HPLuv evens it fully, but its rim is the palest, as it reaches least.

![Hue–saturation discs at L = 0.1 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/hue-saturation-discs-L10.png)

mHSL (0, 1, 0) is as colourful as HSLuv and HCT. The other settings and HPLuv are duller, because evenness lowers the strong hues towards the weak ones.

![Hue–saturation discs at L = 0.9 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/hue-saturation-discs-L90.png)

At L = 0.9. sRGB reaches far only for yellow and cyan, so HCT, HSLuv and mHSL (0, 1, 0) show vivid sectors there and pastels elsewhere. HPLuv and the other mHSL settings give more even pastels.

## Colour differences

![Ellipses of ΔE00 = 2 in the hue–saturation disc at L = 0.5 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/colour-difference-ellipses.png)

Colour difference of ΔE00 = 2 (CIE's colour-difference formula of 2000): Equal circles would mean a disc that is uniform in colour difference. No space comes close, and none is designed to be. Okhsl's ellipses blow up in its blue sector. mHSL (0, 1, 0) has the gamut edge as its rim, like HCT and HSLuv. mHSL (1, 1, 0) and (1, 1, 1) are the most even around the rim, because their rim is more evenly colourful. HPLuv's rim is paler still, so its ellipses are the largest relative to the disc and the most alike in size.

How much the ellipses differ, over the 64 points of the grid (16 hues at S = 0.25, 0.5, 0.75 and 0.95). The size of an ellipse is its mean radius, the mean of its two semi-axes:

| | HSL | Okhsl | HCT | HSLuv | mHSL (0, 1, 0) | mHSL (1, 1, 0) | mHSL (1, 1, 1) | HPLuv |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Largest over smallest ellipse (mean radius) | ×8.5 | ×6.5 | ×3.3 | ×3.4 | ×3.8 | ×3.1 | ×2.9 | **×2.1** |
| Longest over shortest axis, median | 2.1 | 1.9 | 1.7 | 1.7 | 1.8 | **1.6** | **1.6** | **1.6** |

HPLuv varies the least in size, followed by mHSL (1, 1, 1) and (1, 1, 0). All three have a pale or evenly colourful rim, which makes the ellipses more alike. HCT and HSLuv come close behind, and mHSL (0, 1, 0) is a little less even. Okhsl's blue sector and HSL's lightness give them by far the largest spread in size.

## Lightness ramps

![Lightness ramps from black to white at S = 1, six hues](assets/lightness-ramps.png)

Each ramp runs from black to white at full saturation, at the hue of the same pure sRGB colour. Each space reaches that hue at its own angle. HSL puts the pure colour in the middle of every ramp. HSLuv, Okhsl, HCT and mHSL (0, 1, 0) put it at its own lightness. mHSL (0, 0, 1) gives smooth ramps. HPLuv's ramps are smooth too, but paler.

## Saturation ramps

![Saturation ramps from S = 1 to grey at L = 0.5](assets/saturation-ramps-L50.png)

From S = 1 (left) to grey (right), at the same hues and angles as the lightness ramps. HSL's ramps change lightness along the way. In HSLuv, HPLuv, Okhsl, HCT and mHSL the saturated end keeps the grey's lightness. The balanced setting, mHSL (1, 0, 0) and HPLuv start less colourful, so their ramps are short. HPLuv's are the shortest in red and magenta, as it reaches least.

![Saturation ramps at L = 0.3](assets/saturation-ramps-L30.png)

![Saturation ramps at L = 0.7](assets/saturation-ramps-L70.png)

## Measures

Medians over a grid of 360 hues, 20 saturations and 19 lightnesses. mHSL is given as the range over its seven weight settings, or for the setting named. Units: lightness in L × 100; colour differences ΔE′ in CAM16-UCS; a lower CV is more even.

**Against human data that weren't used to build mHSL:** None of the six spaces corrects for the Helmholtz–Kohlrausch effect, so all of them treat saturated colours as no lighter than greys of the same L. The first row shows how far that is from the classic lightness-match data. mHSL leaves the correction out deliberately (see [No Helmholtz-Kohlrausch correction](colour-space.md#no-helmholtzkohlrausch-correction)). OKLab's hue was fitted to Hung & Berns and Ebner & Fairchild, so Okhsl and mHSL have a home advantage there. HSLuv, HPLuv, HCT and mHSL have one on Munsell value, because L* comes from it.


| | HSL | HSLuv | HPLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|---|
| Helmholtz–Kohlrausch: L(test) − L(grey), RMS (root mean square); Fairchild & Pirrotta / Wyszecki 1967 / Sanders & Wyszecki | 11.7 / 13.0 / 12.7 | 7.2 / 5.5 / 6.0 | 7.2 / 5.5 / 6.0 | 7.1 / 5.6 / 5.2 | 7.2 / 5.5 / 6.0 | 7.3 / 5.6 / 5.3 |
| Constant hue, median drift: Hung & Berns / Ebner & Fairchild | 8.1° / 3.7° | 6.1° / 3.6° | 6.1° / 3.6° | **3.8° / 2.9°** | 5.9° / 4.3° | **3.8° / 2.9°** |
| Constant hue, median drift: Xiao 2011 (independent of all)† | **2.8°** | 2.9° | 2.9° | 3.5° | 3.5° | 3.6° |
| Munsell value steps, CV | 0.31 | **0.03** | **0.03** | 0.04 | **0.03** | **0.03** |
| Munsell chroma steps, CV | 0.61 | 0.66 | 0.55 | 6.4 | 0.60 | **0.41** (1, 0, 1) – 0.62 (0, 1, 0) |
| OSA-UCS (Uniform Color Scales of the Optical Society of America) lightness steps, CV | 0.16 | 0.14 | 0.14 | **0.14** | 0.14 | 0.14 |


A degree is a different perceived step in each space, so the spaces' numbers aren't strictly comparable. On Xiao's data the value is the median over only four unique hues, the differences are under one degree, and they weren't tested for significance.

**Against data used to build mHSL:** 
mHSL's H is fitted to the Munsell renotation chips with value 3–8 and chroma ≥ 4, so it leads on those by construction. The second row uses the other chips, with chroma 2 or value 1–2 and 9. They weren't part of the fit, but they come from the same system and the same observers, so they're only partly independent. Both rows use only chips inside sRGB and pairs 2.5 Munsell hue steps apart at the same value and chroma. The CV is that of the step in each space's own H.

| | HSL | HSLuv | HPLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|---|
| Munsell hue steps, CV: chips mHSL was fitted to (875 pairs) | 0.59 | 0.33 | 0.33 | 0.33 | 0.35 | **0.13** |
| Munsell hue steps, CV: other chips (527 pairs) | 0.61 | 0.32 | 0.32 | 0.36 | 0.38 | **0.23** |

mHSL's H doesn't depend on the weights, so it has one value per row.

**Slider behaviour,** measured in aLCh26. Where a space's own lightness or hue differs from aLCh26's, it scores worse here partly by definition, so these rows mainly show what each space keeps constant:

| | HSL | HSLuv | HPLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|---|
| Lightness range around the hue circle, at fixed S and L | 37.2 | 3.7 | 1.9 | 0.5 | 3.7 | **0.0** |
| Lightness range along S | 9.4 | 1.0 | 0.6 | 0.1 | 1.0 | **0.0** |
| Hue drift along S | 4.5° | 2.4° | 1.2° | 0.06° | 5.8° | **≤ 0.03°** |
| Colourfulness at S = 1 around the circle, least / most | 0.49 | 0.35 | 0.57 | 0.50 | 0.35 | 0.37 (0, 1, 0) – **1.00** (1, 0, 0), (1, 0, 1) |
| Colourfulness at S = 1 across L 0.25–0.75, least / most | 0.64 | 0.51 | 0.51 | 0.51 | 0.51 | 0.51 (0, 1, 0) – **0.86** (1, 0, 1) |
| Hue steps along H, CV of ΔE′ | 0.36 | 0.49 | 0.19 | **0.17** | 0.31 | 0.40 (1, 0, 0) – 0.58 (0, 1, 0) |
| Lightness steps along L, CV of ΔE′ | 0.28 | **0.04** | 0.06 | 0.05 | **0.04** | **0.04** (1, 0, 1) – 0.07 (1, 1, 0) |

**Reach and mathematics:**

| | HSL | HSLuv | HPLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|---|
| sRGB reachable with S ≤ 1.02 | 0.97* | **1.00** | 0.16 | **1.00** | 0.98 | **1.00** (0, 1, 0) – 0.11 (1, 0, 1) |
| Largest step between neighbouring hues, ΔE′ | 1.8 | 4.9 | **0.7** | 4.7 | 4.7 | 0.9 (1, 0, 1) – 8.7 (0, 1, 0) |
| Round trip, largest S error | 0.0017 | 0.0005 | 0.0004 | 0.0017 | 0.0004 | 0.0001 – 0.033 (0, 1, 0) |
| S = 0 is an exact sRGB grey | yes | yes | yes | yes | no | yes |

## Conclusion

mHSL's strength is its weights. They let saturation be even across hue and lightness instead of always reaching the gamut edge, while hue and lightness stay perceptual at every setting. Its main weakness is the other side of that: evenness costs reach.

Its practical weakness is aLCh26 itself. aLCh26 has no analytical inverse. Converting back to RGB needs a numerical search for CAM16's hue, and the gamut edge can't be solved in closed form either, so the edge has to be precomputed as a table. Converting aLCh26 to RGB also takes about seven times as long as converting OKLab, and every new weight setting costs a rebuild of the saturation surface. The table size and these costs make aLCh26 impractical as a colour space for pickers.

## References

- **HSLuv and HPLuv:** [hsluv.org](https://www.hsluv.org/math/), and the [comparison](https://www.hsluv.org/comparison/) that describes HPLuv.
- **Okhsl:** Ottosson, B. (2021). [Okhsv and Okhsl](https://bottosson.github.io/posts/colorpicker/).
- **HCT:** [Material Color Utilities](https://github.com/material-foundation/material-color-utilities), as implemented in [ColorAide](https://github.com/facelessuser/coloraide).
- **Human data:** see the [references in colour-space.md](colour-space.md#references).
