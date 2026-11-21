# mHSL compared with HSL, HSLuv, Okhsl and HCT

How mHSL (modulated HSL, built on the base space aLCh26, appearance LCh) compares with classic HSL (hue, saturation, lightness), which most tools offer, and with three perceptual picker spaces: [HSLuv](https://www.hsluv.org/), [Okhsl](https://bottosson.github.io/posts/colorpicker/) and [HCT](https://github.com/material-foundation/material-color-utilities) (hue, chroma, tone), the colour space of Google's Material Design. How mHSL works is in [colour-space.md](colour-space.md).

- [Overview](#overview)
- [How they are compared](#how-they-are-compared)
- [Hue strips](#hue-strips)
- [Hue–lightness fields](#huelightness-fields)
- [Saturation–lightness field](#saturationlightness-field)
- [Hue–saturation discs](#huesaturation-discs)
- [Colour differences](#colour-differences)
- [Lightness ramps](#lightness-ramps)
- [Saturation ramps](#saturation-ramps)
- [Measures](#measures)
- [Summary](#summary)
- [References](#references)

## Overview

HSLuv, Okhsl and mHSL give an HSL-like interface with perceptually meaningful lightness and saturation limited to the gamut of sRGB (the standard RGB colour space of most displays; RGB: red, green, blue). HCT gives hue, chroma and tone instead, with no saturation, so here it's given one in the way HSLuv has it. They differ in where hue and saturation come from, and how much work the gamut boundary takes. They build on CIELUV (the CIE 1976 L*u*v* colour space; CIE: the International Commission on Illumination), OKLab (Björn Ottosson's perceptual colour space) and CAM16 (colour appearance model 2016):

| | HSL | HSLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|
| Built on | sRGB, gamma-encoded | CIELUV | OKLab | CAM16 and CIE L* | aLCh26: CAM16 lightness and colourfulness, OKLab hue |
| Lightness | mean of largest and smallest channel | CIE L* | OKLab lightness with a toe, close to L* | CIE L* (tone) | L* of the grey with the same CAM16 lightness |
| Hue | HSV (hue, saturation, value) hue | CIELUV hue angle | OKLab hue | CAM16 hue angle | OKLab hue, spaced by the Munsell hue circle |
| Saturation | share of the channel range at that lightness | CIELUV chroma as a share of the gamut's maximum | OKLab chroma, mapped through fitted functions to look even | none (absolute chroma); here as a share of the gamut's maximum | CAM16 colourfulness as a share of a surface set by the weights, from the gamut edge to fully even |
| Gamut boundary | built in | ray against six lines per lightness | fitted functions | searched numerically | precomputed table |
| Greys | exact | exact | exact | slightly chromatic (incomplete adaptation) | exact (complete adaptation) |

## How they are compared

Each space is used with its own coordinates, scaled to H, S and L in [0, 1]: HSLuv's and HCT's 0–100 divided by 100, and hue angles divided by 360. HSLuv, Okhsl and HCT come from [ColorAide](https://github.com/facelessuser/coloraide) 8.16. HCT has no saturation, so here its S is its chroma as a share of the most sRGB allows at that hue and tone, as in HSLuv. Where HCT's S matters, its results say as much about this choice as about HCT.

Each figure shows mHSL at two weight settings, given as (hue, chroma, lightness): the one that fits the figure's task, weighting the quantities the figure moves, and the balanced setting (1, 1, 1) for reference. The hue–lightness fields add the default (0, 1, 0) in place of HSL.

Where spaces are compared at the same hue (the ramps), each space uses the hue of the same pure sRGB colour. Elsewhere each uses its own H scale, so H = 0.25 is a different hue in each space.

## Hue strips

![Hue strips at L = 0.1, 0.5 and 0.9, S = 1, for all spaces](assets/hue-strips.png)

H from 0 to 1 at full saturation, with marks at ¼, ½ and ¾. Only H moves, so mHSL is shown with the hue weight (1, 0, 0). In HSL, yellow and cyan stand out as much lighter than blue at the same L. HSLuv, Okhsl and HCT keep the lightness, but their colourfulness follows the gamut: vivid where sRGB reaches far (yellow at L = 0.9, blue at 0.5), dull elsewhere. mHSL (1, 0, 0) gives an even, quieter strip, with every hue equally colourful; the balanced setting lies between. The marks also show the hue spacing: in mHSL, H = 0 is Munsell's 5R, H = 0.25 is 10Y and H = 0.5 is 5BG.

## Hue–lightness fields

![Hue–lightness fields at S = 1 for HCT, HSLuv, Okhsl and mHSL at three weight settings](assets/hue-lightness-field.png)

Hue across, lightness up, at full saturation. H and L move, so mHSL is shown with both weights, (1, 0, 1), next to the default (0, 1, 0) and the balanced setting. HSL is left out here; its fields show the same gamut shape on a lightness scale that doesn't follow perception. HCT, HSLuv and Okhsl show the gamut's shape: bright peaks at yellow and cyan, a dark trough at blue. mHSL (0, 1, 0) shows the same shape, since its S = 1 is the sRGB edge. mHSL (1, 0, 1) loses the peaks: the field is equally colourful across each row and, in the middle range, up each column. The balanced setting keeps some of the peaks in exchange for more colour.

![Hue–lightness fields at S = 0.25 for HCT, HSLuv, Okhsl and mHSL at three weight settings](assets/hue-lightness-field-s025.png)

The same at S = 0.25. Because their S is a share of the gamut, HCT, HSLuv and mHSL (0, 1, 0) keep the gamut's peaks even at low saturation: yellow and pink stand out. Okhsl evens out low saturations by design and looks calmer. mHSL (1, 0, 1) gives the evenest field.

## Saturation–lightness field

![Saturation–lightness fields at H = 238/360 for all spaces](assets/saturation-lightness-field.png)

Saturation across, lightness up, at H = 238/360 of each space's own scale, so the hue differs between spaces (HSL's is a violet-blue, the others' a sky blue). This shows one hue page, where S and L move, so mHSL is shown with (0, 1, 1). HSLuv and HCT reach the gamut edge at every lightness, with a vivid band where the gamut is widest. In mHSL (0, 1, 1), S keeps more of its colourfulness up the page, so the band is softer, and S = 1 still reaches far.

## Hue–saturation discs

![Hue–saturation discs at L = 0.5](assets/hue-saturation-discs-L50.png)

Angle H, radius S, at L = 0.5. H and S move, so mHSL is shown with (1, 1, 0). HSL is the most vivid but uneven in lightness. HSLuv, Okhsl and HCT reach the gamut edge, so some sectors (red, blue, magenta) are much more colourful than others. mHSL (1, 1, 0) evens the rim half-way: the strong sectors are toned down, the weak ones keep their colour.

![Hue–saturation discs at L = 0.1](assets/hue-saturation-discs-L10.png)

At L = 0.1. Near black the gamut holds little colour. mHSL's discs are duller than HSLuv's or HCT's here, because evenness lowers the strong hues towards the weak ones.

![Hue–saturation discs at L = 0.9](assets/hue-saturation-discs-L90.png)

At L = 0.9. sRGB reaches far only for yellow and cyan, so HSLuv and HCT show vivid sectors there and pastels elsewhere. mHSL's discs are more even pastels.

## Colour differences

![Ellipses of ΔE00 = 2 in the hue–saturation disc at L = 0.5](assets/colour-difference-ellipses.png)

Where a colour difference of ΔE00 = 2 (colour difference by CIEDE2000, the CIE's colour-difference formula of 2000) reaches in each space's disc at L = 0.5. Equal circles would mean a disc that is uniform in colour difference. No space comes close, and none is designed to be. HSL's ellipses vary most, long and thin along its green, red and blue edges. Okhsl's blow up in its blue sector. mHSL's are the most even around the rim, because its rim is more evenly colourful; near grey they are larger relative to the disc, because S = 1 there is less colourful than in the other spaces.

## Lightness ramps

![Lightness ramps from black to white at S = 1, six hues](assets/lightness-ramps.png)

Each ramp runs from black to white at full saturation, at the hue of the same pure sRGB colour. Each space reaches that hue at its own angle, given on the right of each ramp (mHSL's on its Munsell-spaced scale, as H × 360°). Only L moves, so mHSL is shown with the lightness weight (0, 0, 1). HSL puts the pure colour in the middle of every ramp. HSLuv, Okhsl and HCT put it at its own lightness, with a bend where the ramp meets the gamut's cusp. mHSL (0, 0, 1) gives smooth ramps without a bend: S = 1 keeps the same colourfulness up the middle of each ramp, at a lower level.

## Saturation ramps

![Saturation ramps from S = 1 to grey at L = 0.5](assets/saturation-ramps-L50.png)

From S = 1 (left) to grey (right) at L = 0.5, at the same hues and angles as the lightness ramps. Only S moves, so mHSL is shown with the chroma weight (0, 1, 0), which reaches the gamut edge like the others. HSL's ramps change lightness along the way. In HSLuv, Okhsl, HCT and mHSL the saturated end keeps the grey's lightness; none of them corrects for the Helmholtz–Kohlrausch effect (for mHSL, see [colour-space.md](colour-space.md#no-helmholtzkohlrausch-correction)). The balanced setting starts less colourful, so its ramps are short.

![Saturation ramps at L = 0.3](assets/saturation-ramps-L30.png)

At L = 0.3.

![Saturation ramps at L = 0.7](assets/saturation-ramps-L70.png)

At L = 0.7.

## Measures

Medians over a grid of 360 hues, 20 saturations and 19 lightnesses. mHSL is given as the range over its seven weight settings, or for the setting named. Units: lightness in L × 100; colour differences ΔE′ in CAM16-UCS (the uniform colour space of CAM16); CV is the coefficient of variation, lower is more even. Best values in bold.

**Against human data that weren't used to build mHSL:**

| | HSL | HSLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|
| Helmholtz–Kohlrausch: L(test) − L(grey), RMS (root mean square); Fairchild & Pirrotta / Wyszecki 1967 / Sanders & Wyszecki | 11.7 / 13.0 / 12.7 | 7.2 / 5.5 / 6.0 | 7.1 / 5.6 / 5.2 | 7.2 / 5.5 / 6.0 | 7.3 / 5.6 / 5.3 |
| Constant hue, median drift: Hung & Berns / Ebner & Fairchild | 8.1° / 3.7° | 6.1° / 3.6° | **3.8° / 2.9°** | 5.9° / 4.3° | **3.8° / 2.9°** |
| Constant hue, median drift: Xiao 2011 (independent of all)† | 2.8° | 2.9° | 3.5° | 3.5° | 3.6° |
| Munsell value steps, CV | 0.31 | **0.03** | 0.04 | **0.03** | **0.03** |
| Munsell chroma steps, CV | 0.61 | 0.66 | 6.4 | 0.60 | **0.41** (1, 0, 1) – 0.62 (0, 1, 0) |
| OSA-UCS (Uniform Color Scales of the Optical Society of America) lightness steps, CV | 0.16 | 0.14 | **0.14** | 0.14 | 0.14 |

None of the five spaces corrects for the Helmholtz–Kohlrausch effect, so all of them treat saturated colours as no lighter than greys of the same L; the first row shows how far that is from the classic lightness-match data. mHSL leaves the correction out deliberately ([why](colour-space.md#no-helmholtzkohlrausch-correction)). OKLab's hue was fitted to Hung & Berns and Ebner & Fairchild, so Okhsl and mHSL have a home advantage there. HSLuv, HCT and mHSL have one on Munsell value, because L* comes from it.

† Drift is the spread, in each space's own hue angle, of the colours that observers set to the same hue. A degree is a different perceived step in each space, so the spaces' numbers aren't strictly comparable. On Xiao's data the value is the median over only four unique hues, the differences are under one degree, and they weren't tested for significance. HSL's lowest value doesn't show that it keeps hue better.

**Slider behaviour,** measured in aLCh26. Where a space's own lightness or hue differs from aLCh26's, it scores worse here partly by definition, so these rows mainly show what each space keeps constant:

| | HSL | HSLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|
| Lightness range around the hue circle, at fixed S and L | 37.2 | 3.7 | 0.5 | 3.7 | **0.0** |
| Lightness range along S | 9.4 | 1.0 | 0.1 | 1.0 | **0.0** |
| Hue drift along S | 4.5° | 2.4° | 0.06° | 5.8° | **≤ 0.03°** |
| Colourfulness at S = 1 around the circle, least / most | 0.49 | 0.35 | 0.50 | 0.35 | 0.37 (0, 1, 0) – **1.00** (1, 0, 0), (1, 0, 1) |
| Colourfulness at S = 1 across L 0.25–0.75, least / most | 0.64 | 0.51 | 0.51 | 0.51 | 0.51 (0, 1, 0) – **0.86** (1, 0, 1) |
| Hue steps along H, CV of ΔE′ | 0.36 | 0.49 | **0.17** | 0.31 | 0.40 (1, 0, 0) – 0.58 (0, 1, 0) |
| Lightness steps along L, CV of ΔE′ | 0.28 | **0.04** | 0.05 | **0.04** | **0.04** (1, 0, 1) – 0.07 (1, 1, 0) |

**Reach and mathematics:**

| | HSL | HSLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|
| sRGB reachable with S ≤ 1.02 | 0.97* | **1.00** | **1.00** | 0.98 | **1.00** (0, 1, 0) – 0.11 (1, 0, 1) |
| Largest step between neighbouring hues, ΔE′ | 1.8 | 4.9 | 4.7 | 4.7 | 0.9 (1, 0, 1) – 8.7 (0, 1, 0) |
| Round trip, largest S error | 0.0017 | 0.0005 | 0.0017 | 0.0004 | 0.0001 – 0.033 (0, 1, 0) |
| S = 0 is an exact sRGB grey | yes | yes | yes | no | yes |

\* 1.00 by construction; the measure gives 0.97 because colour libraries differ slightly.

## Summary

mHSL's strength is its weights: they let saturation be even across hue and lightness instead of always reaching the gamut edge, while hue and lightness stay perceptual at every setting. Its main weakness is the other side of that: evenness costs reach. On lightness it is level with the spaces built on L*, and on hue with Okhsl, whose hue it shares.

Where mHSL does better:
- **Saturation that means the same colourfulness, if you want it.** With the hue weight, every hue at the same S and L is equally colourful (ratio of least to most colourful hue 1.00, against 0.35–0.50 for the others). With the lightness weight, S keeps its colourfulness along L (0.86 against 0.50–0.64).
- **Even saturation steps on Munsell chroma.** With weight on lightness, equal S steps follow Munsell's equal chroma steps more evenly than any other space tested (CV 0.41 at (1, 0, 1) and (0, 0, 1), against 0.60–0.66 for HSL, HSLuv and HCT; Okhsl's mapping near grey gives 6.4).
- **Even lightness steps,** level with the spaces built on L*: CV 0.03 on Munsell value, like HSLuv and HCT.
- **A choice of trade-off.** At (0, 1, 0), mHSL reaches all of sRGB, as HSLuv and Okhsl do. The other settings give up reach for evenness, by an amount the user sets.
- **Pure sliders and exact greys.** Moving S changes neither hue nor lightness at any weight setting, and S = 0 is an exact sRGB grey.

Where it does worse:
- **No Helmholtz–Kohlrausch correction.** Like HSLuv, Okhsl and HCT, mHSL treats saturated colours as no lighter than greys of the same L. The classic lightness-match data disagree (RMS 5.3–7.3 in units of L × 100), but on a display the correction made the renderings look worse, so it was left out ([why](colour-space.md#no-helmholtzkohlrausch-correction)).
- **Hue constancy:** mHSL uses OKLab's hue, so it keeps hue as well as Okhsl and no better, with some lightness-dependent drift in yellow, green and blue. On the one data set that none of the spaces was built from, no space shows a clear advantage.
- **Even hue steps in colour difference:** mHSL spaces H by Munsell's equal-appearing hue steps, which differ from equal colour-difference steps (CV 0.40 against 0.17 for Okhsl).
- **Reach, when weighted:** evenness costs reach, down to 11 % of sRGB at (1, 0, 1).
- **Sharp steps at the primaries.** At (0, 1, 0), S = 1 follows sRGB's narrow peaks at the primaries, with the largest hue step of all spaces (ΔE′ 8.7) and, at the blue primary, a round-trip error in S of up to 0.03 at a few points. Any weight on hue smooths this.
- **Computation:** a numerical inverse and a 1440 × 541 table, against closed forms for HSL and HSLuv.
- **One viewing condition, one gamut:** aLCh26 is defined for D65 (the CIE's standard daylight illuminant) at one reference condition, mHSL for sRGB only.

## References

- **HSLuv:** [hsluv.org](https://www.hsluv.org/math/).
- **Okhsl:** Ottosson, B. (2021). [Okhsv and Okhsl](https://bottosson.github.io/posts/colorpicker/).
- **HCT:** [Material Color Utilities](https://github.com/material-foundation/material-color-utilities), as implemented in [ColorAide](https://github.com/facelessuser/coloraide).
- **Human data:** see the [references in colour-space.md](colour-space.md#references).
