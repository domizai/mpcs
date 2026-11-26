# mHSL compared with HSL, HSLuv, HPLuv, Okhsl and HCT

How mHSL (modulated HSL, built on the base space aLCh26, appearance LCh) compares with classic HSL and with four perceptual picker spaces: [HSLuv](https://www.hsluv.org/) and its pastel variant [HPLuv](https://www.hsluv.org/comparison/), [Okhsl](https://bottosson.github.io/posts/colorpicker/) and [HCT](https://github.com/material-foundation/material-color-utilities) (Google's Material Design colour space). How mHSL works is in [colour-space.md](colour-space.md).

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
- [Summary](#summary)
- [References](#references)

## Overview

HSLuv, HPLuv, Okhsl and mHSL give an HSL-like interface with perceptually meaningful lightness and saturation limited to the gamut of sRGB. HCT gives hue, chroma and tone instead, with no saturation, so here it's given one in the way HSLuv has it. They differ in where hue and saturation come from, and how much work the gamut boundary takes. They build on CIELUV (CIE 1976 L*u*v*), OKLab (Björn Ottosson's perceptual colour space) and CAM16 (colour appearance model 2016):

| | HSL | HSLuv | HPLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|---|
| Built on | sRGB, gamma-encoded | CIELUV | CIELUV | OKLab | CAM16 and CIE L* | aLCh26: CAM16 lightness and colourfulness, OKLab hue |
| Lightness | mean of largest and smallest channel | CIE L* | CIE L* | OKLab lightness with a toe, close to L* | CIE L* (tone) | L* of the grey with the same CAM16 lightness |
| Hue | HSV (hue, saturation, value) hue | CIELUV hue angle | CIELUV hue angle | OKLab hue | CAM16 hue angle | OKLab hue, spaced by the Munsell hue circle |
| Saturation | share of the channel range at that lightness | CIELUV chroma as a share of the gamut's maximum | CIELUV chroma as a share of the largest circle inside the gamut at that lightness | OKLab chroma, mapped through fitted functions to look even | none (absolute chroma); here as a share of the gamut's maximum | CAM16 colourfulness as a share of a surface set by the weights, from the gamut edge to fully even |
| Gamut boundary | built in | ray against six lines per lightness | distance to six lines per lightness | fitted functions | searched numerically | precomputed table |
| Greys | exact | exact | exact | exact | slightly chromatic (incomplete adaptation) | exact (complete adaptation) |

The trade-off behind mHSL's weights is well known. The colour spaces before it each settle it in one fixed way:

- **HSLuv and HPLuv** are its two ends, as two separate spaces on CIELUV. HSLuv stretches chroma so that S = 1 is the gamut edge at every hue and lightness, like mHSL at (0, 1, 0). HPLuv (HSLuv's pastel variant) takes "as many colors as it can from CIELUV LCh without distorting the chroma": at each lightness, S = 1 is the largest circle that fits inside the gamut, so all hues are equally colourful in CIELUV chroma and only pastels are reached, close to mHSL at (1, 0, 0). Measured in CAM16 colourfulness, its hues at S = 1 are less even (least / most 0.57, see [Measures](#measures)).

- **Okhsl** builds one compromise into its saturation. Chroma runs through three points: from a slope that is nearly the same for every hue at S = 0, through a smoothed level at S = 0.8, to the gamut edge at S = 1. Low saturations are fairly even across hue, high ones reach the edge, and the balance is fixed.

- **HCT, OKLCh (OKLab in lightness, chroma and hue) and CIE LCh** use absolute chroma: the same number means the same colourfulness everywhere, but many coordinates lie outside sRGB and have to be reduced to fit.

What mHSL adds is the choice itself: S = 1 can lie anywhere between the gamut edge and evenness, and evenness across hue and across lightness are set separately. As far as we know, no earlier colour space makes this adjustable. That is the result of a search of the web, the documentation of these spaces and patent summaries in November 2026; the colour-science journals and patent claims were not searched systematically.

## How they are compared

Each space is used with its own coordinates, scaled to H, S and L in [0, 1]: HSLuv's, HPLuv's and HCT's 0–100 divided by 100, and hue angles divided by 360. HSLuv, HPLuv, Okhsl and HCT come from [ColorAide](https://github.com/facelessuser/coloraide) 8.16. HPLuv shares HSLuv's lightness and hue, so it is shown only where its even saturation matters: in the hue strips, the hue spacing, the hue–lightness fields, the saturation–lightness field, the hue–saturation discs, the colour differences, the lightness and saturation ramps and the measures. HCT has no saturation, so here its S is its chroma as a share of the most sRGB allows at that hue and tone, as in HSLuv. Where HCT's S matters, its results say as much about this choice as about HCT.

Each figure shows mHSL at the weight settings, given as (hue, chroma, lightness), that fit the figure's task, weighting the quantities the figure moves, and at the balanced setting (1, 1, 1) for reference. Some figures also show the default (0, 1, 0): the hue strips, the hue spacing, the hue–lightness fields, the saturation–lightness field, the hue–saturation discs and the colour differences. In the hue strips, the hue spacing and the saturation ramps, HPLuv sits next to mHSL at (1, 0, 0), its counterpart.

Where spaces are compared at the same hue (the ramps), each space uses the hue of the same pure sRGB colour. Elsewhere each uses its own H scale, so H = 0.25 is a different hue in each space.

## Hue strips

![Hue strips at L = 0.1, 0.5 and 0.9, S = 1, for all spaces](assets/hue-strips.png)

H from 0 to 1 at full saturation, with marks at ¼, ½ and ¾. Only H moves, so mHSL is shown with the hue weight (1, 0, 0), next to the default (0, 1, 0) and the balanced setting. In HSL, yellow and cyan stand out as much lighter than blue at the same L. HSLuv, Okhsl, HCT and mHSL (0, 1, 0) keep the lightness, but their colourfulness follows the gamut: vivid where sRGB reaches far (yellow at L = 0.9, blue at 0.5), dull elsewhere. mHSL (1, 0, 0) gives an even, quieter strip, with every hue equally colourful; the balanced setting lies between. HPLuv is quiet too, but not quite even: at L = 0.5 its teal stands out, as its chroma is even in CIELUV rather than in CAM16 colourfulness. The marks also show the hue spacing: in mHSL, H = 0 is Munsell's 5R, H = 0.25 is 10Y and H = 0.5 is 5BG.

## Hue spacing

![Colour differences between neighbouring hues 10° apart at L = 0.5, S = 1 and 0.5, for HSL, HSLuv, HPLuv, Okhsl, HCT and mHSL at three weight settings](assets/hue-steps.png)

How different neighbouring hues look: the colour difference ΔE′ in CAM16-UCS (the uniform colour space of CAM16) between hues 10° apart on each space's own H axis, at L = 0.5. Each bar is drawn in the colour halfway between the two hues. The more even the bars, the more equal steps of H look equal. mHSL is shown with the hue weight (1, 0, 0), where only the hue changes from bar to bar, with the default (0, 1, 0) and with the balanced setting (1, 1, 1).

How much the steps vary, as the coefficient of variation (CV: standard deviation over mean), with the smallest and largest step in brackets:

| | HSL | HSLuv | HPLuv | Okhsl | HCT | mHSL (1, 0, 0) | mHSL (0, 1, 0) | mHSL (1, 1, 1) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| S 1, L 0.3 | 49 % (0.8–13.5) | 61 % (2.5–16.2) | **20 % (2.0–4.2)** | 36 % (3.3–12.9) | 30 % (3.4–9.5) | 37 % (1.7–7.4) | 69 % (2.1–22.9) | 41 % (1.9–9.0) |
| S 1, L 0.5 | 53 % (0.7–18.1) | 52 % (3.2–15.4) | **20 % (2.5–5.4)** | 26 % (4.2–11.6) | 25 % (4.3–10.9) | 37 % (2.2–9.4) | 51 % (2.6–16.8) | 38 % (2.4–10.2) |
| S 1, L 0.7 | 36 % (2.4–11.5) | 31 % (3.7–10.4) | 21 % (3.0–6.5) | 18 % (5.0–9.7) | **16 % (5.0–8.5)** | 38 % (2.6–11.1) | 40 % (3.1–11.5) | 38 % (2.4–10.3) |
| S 0.5, L 0.3 | 34 % (1.7–8.0) | 54 % (1.5–8.7) | 18 % (1.2–2.4) | **16 % (2.5–4.1)** | 34 % (1.9–6.2) | 38 % (0.9–4.2) | 71 % (1.2–13.1) | 42 % (1.0–5.1) |
| S 0.5, L 0.5 | 36 % (2.1–10.9) | 45 % (2.0–8.9) | 18 % (1.6–3.1) | **13 % (3.2–4.6)** | 29 % (2.4–7.4) | 38 % (1.2–5.4) | 54 % (1.5–9.9) | 39 % (1.3–5.9) |
| S 0.5, L 0.7 | 31 % (2.4–7.1) | 22 % (2.4–5.4) | 19 % (2.0–3.8) | **7 % (3.1–4.0)** | 20 % (2.9–5.5) | 38 % (1.4–6.5) | 42 % (1.8–6.9) | 39 % (1.4–5.9) |

At full saturation HPLuv is the most even at L 0.3 and 0.5, and HCT at L 0.7; at S = 0.5, Okhsl is. HPLuv's hues are all equally colourful in CIELUV chroma, and pale, so only the hue changes and the steps are small. Okhsl's S is a share of chroma, so at S = 0.5 all hues are about equally colourful too. HSL's steps nearly vanish between yellow and green and around blue. HSLuv has large steps in the reds and blues. HPLuv, with the same hue angle at an even colourfulness, shows only a small rise in the blues, so HSLuv's large steps come mostly from the gamut edge, where reds and blues reach far.

mHSL is mid-field at best here, for two different reasons:

- **The H axis.** At (1, 0, 0) all hues are equally colourful, so the bars show the spacing of H itself, with a CV of 37–38 % at every level, against 18–21 % for HPLuv, which is equally colourful too. H follows the Munsell hue circle, which comes from observers judging equal-looking steps of hue. Colour-difference formulas are fitted to other data, and the two disagree, most of all in the blues: mHSL's steps are largest at blue and smallest in the blue-greens. CIEDE2000 gives the same ranking as CAM16-UCS, so this doesn't depend on the formula. mHSL gives up equal colour difference for equal-looking hue steps. HPLuv, Okhsl and HCT use the hue angle of CIELUV, OKLab and CAM16, which comes closer to equal colour difference. Measured in Munsell's own hue steps, the order turns round: their CV along H is 0.13 for mHSL against 0.33–0.59 for the other spaces, and 0.23 against 0.32–0.61 on chips that weren't used to build mHSL (see [Measures](#measures)). Why, and what the alternatives would cost, is in [Hue spacing](colour-space.md#hue-spacing) in the definition. The balanced setting (1, 1, 1) stays close to (1, 0, 0), at 38–42 %.
- **The gamut edge.** At (0, 1, 0), S = 1 follows the edge of sRGB, so neighbouring hues also differ in colourfulness, as in HSLuv. That adds to the steps: they are the most uneven of all spaces at five of the six levels, with the largest step at blue (22.9 at S = 1, L = 0.3). Weight on hue removes most of this part.

## Hue–lightness fields

![Hue–lightness fields at S = 1 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/hue-lightness-field.png)

Hue across, lightness up, at full saturation. H and L move, so mHSL is shown with both weights, (1, 0, 1), next to the default (0, 1, 0) and the balanced setting. HSL puts its pure hues along the middle row, at very different perceived lightness: yellow and cyan glare, blue is dark. HCT, HSLuv and Okhsl show the gamut's shape: bright peaks at yellow and cyan, a dark trough at blue. mHSL (0, 1, 0) shows the same shape, since its S = 1 is the sRGB edge. HPLuv and mHSL (1, 0, 1) lose the peaks. HPLuv is even across each row in CIELUV chroma, though less so in CAM16 colourfulness (0.57), and not up the columns. mHSL (1, 0, 1) is equally colourful across each row and, in the middle range, up each column. The balanced setting keeps some of the peaks in exchange for more colour.

![Hue–lightness fields at S = 0.25 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/hue-lightness-field-s025.png)

The same at S = 0.25. Because their S is a share of the gamut, HCT, HSLuv and mHSL (0, 1, 0) keep the gamut's peaks even at low saturation: yellow and pink stand out. HSL still shows its uneven lightness. Okhsl evens out low saturations by design and looks calmer. HPLuv and mHSL (1, 0, 1) give the evenest fields.

## Saturation–lightness field

![Saturation–lightness fields at H = 238/360 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/saturation-lightness-field.png)

Saturation across, lightness up, at H = 238/360 of each space's own scale, so the hue differs between spaces (HSL's is a violet-blue, the others' a sky blue). This shows one hue page, where S and L move, so mHSL is shown with (0, 1, 1), next to the default (0, 1, 0) and the balanced setting. Okhsl, HCT, HSLuv and mHSL (0, 1, 0) reach the gamut edge at every lightness, with a vivid band where the gamut is widest. In mHSL (0, 1, 1), S keeps more of its colourfulness up the page, so the band is softer, and S = 1 still reaches far. HPLuv's S = 1 is the chroma that every hue reaches at that lightness, so at this blue it stops well short of the edge and the whole page stays muted.

## Hue–saturation discs

![Hue–saturation discs at L = 0.5 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/hue-saturation-discs-L50.png)

Angle H, radius S, at L = 0.5. H and S move, so mHSL is shown with (1, 1, 0), next to the default (0, 1, 0) and the balanced setting. HSL's disc is the most vivid, with its pure hues on the rim at very different lightness. HCT, HSLuv, Okhsl and mHSL (0, 1, 0) reach the gamut edge, so some sectors (red, blue, magenta) are much more colourful than others. mHSL (1, 1, 0) evens the rim half-way: the strong sectors are toned down, the weak ones keep their colour. HPLuv evens it fully in CIELUV chroma, though its teal still stands out a little; its rim is the palest, as it reaches least.

![Hue–saturation discs at L = 0.1 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/hue-saturation-discs-L10.png)

At L = 0.1. Near black the gamut holds little colour. mHSL (0, 1, 0) is as colourful as HSLuv and HCT. The other settings and HPLuv are duller, because evenness lowers the strong hues towards the weak ones.

![Hue–saturation discs at L = 0.9 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/hue-saturation-discs-L90.png)

At L = 0.9. sRGB reaches far only for yellow and cyan, so HCT, HSLuv and mHSL (0, 1, 0) show vivid sectors there and pastels elsewhere. HPLuv and the other mHSL settings give more even pastels.

## Colour differences

![Ellipses of ΔE00 = 2 in the hue–saturation disc at L = 0.5 for HSL, Okhsl, HCT, HSLuv, mHSL at three weight settings and HPLuv](assets/colour-difference-ellipses.png)

Where a colour difference of ΔE00 = 2 (colour difference by CIEDE2000, the CIE's colour-difference formula of 2000) reaches in each space's disc at L = 0.5. Equal circles would mean a disc that is uniform in colour difference. No space comes close, and none is designed to be. HSL's ellipses are tiny near grey and large and stretched at the rim, most of all in the greens and reds. Okhsl's ellipses blow up in its blue sector. mHSL (0, 1, 0) has the gamut edge as its rim, like HCT and HSLuv, so its ellipses get long and thin where the rim's colourfulness changes fast, at red and blue. mHSL (1, 1, 0) and (1, 1, 1) are the most even around the rim, because their rim is more evenly colourful; near grey their ellipses are larger relative to the disc, because S = 1 there is less colourful than in the other spaces. HPLuv's rim is paler still, so its ellipses are the largest relative to the disc and the most alike in size.

How much the ellipses differ, over the 64 points of the grid (16 hues at S = 0.25, 0.5, 0.75 and 0.95). The size of an ellipse is its mean radius, the mean of its two semi-axes:

| | HSL | Okhsl | HCT | HSLuv | mHSL (0, 1, 0) | mHSL (1, 1, 0) | mHSL (1, 1, 1) | HPLuv |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Largest over smallest ellipse (mean radius) | ×8.5 | ×6.5 | ×3.3 | ×3.4 | ×3.8 | ×3.1 | ×2.9 | **×2.1** |
| Longest over shortest axis, median | 2.1 | 1.9 | 1.7 | 1.7 | 1.8 | **1.6** | **1.6** | **1.6** |

HPLuv varies the least in size, followed by mHSL (1, 1, 1) and (1, 1, 0); the three are also the roundest. All three have a pale or evenly colourful rim, which makes the ellipses more alike. HCT and HSLuv come close behind, and mHSL (0, 1, 0) is a little less even than those two. Okhsl's blue sector and HSL's lightness give them by far the largest spread in size.

## Lightness ramps

![Lightness ramps from black to white at S = 1, six hues](assets/lightness-ramps.png)

Each ramp runs from black to white at full saturation, at the hue of the same pure sRGB colour. Each space reaches that hue at its own angle, given on the right of each ramp (mHSL's on its Munsell-spaced scale, as H × 360°). Only L moves, so mHSL is shown with the lightness weight (0, 0, 1). HSL puts the pure colour in the middle of every ramp. HSLuv, Okhsl and HCT put it at its own lightness, with a bend where the ramp meets the gamut's cusp. mHSL (0, 0, 1) gives smooth ramps without a bend: S = 1 keeps the same colourfulness up the middle of each ramp, at a lower level. HPLuv's ramps are smooth too, but paler: at each lightness its S = 1 is the chroma that every hue reaches there, so yellow, green and blue stay greyish, and only cyan shows a bend near white.

## Saturation ramps

![Saturation ramps from S = 1 to grey at L = 0.5](assets/saturation-ramps-L50.png)

From S = 1 (left) to grey (right) at L = 0.5, at the same hues and angles as the lightness ramps. Only S moves, so mHSL is shown with the chroma weight (0, 1, 0), which reaches the gamut edge like the others, and with the hue setting (1, 0, 0) next to HPLuv, which both start at an even level across hues. HSL's ramps change lightness along the way. In HSLuv, HPLuv, Okhsl, HCT and mHSL the saturated end keeps the grey's lightness; none of them corrects for the Helmholtz–Kohlrausch effect (for mHSL, see [colour-space.md](colour-space.md#no-helmholtzkohlrausch-correction)). The balanced setting, mHSL (1, 0, 0) and HPLuv start less colourful, so their ramps are short; HPLuv's are the shortest in red and magenta, as it reaches least.

![Saturation ramps at L = 0.3](assets/saturation-ramps-L30.png)

At L = 0.3.

![Saturation ramps at L = 0.7](assets/saturation-ramps-L70.png)

At L = 0.7.

## Measures

Medians over a grid of 360 hues, 20 saturations and 19 lightnesses. mHSL is given as the range over its seven weight settings, or for the setting named. Units: lightness in L × 100; colour differences ΔE′ in CAM16-UCS (the uniform colour space of CAM16); CV is the coefficient of variation, lower is more even. Best values in bold.

**Against human data that weren't used to build mHSL:**

| | HSL | HSLuv | HPLuv | Okhsl | HCT | mHSL |
|---|---|---|---|---|---|---|
| Helmholtz–Kohlrausch: L(test) − L(grey), RMS (root mean square); Fairchild & Pirrotta / Wyszecki 1967 / Sanders & Wyszecki | 11.7 / 13.0 / 12.7 | 7.2 / 5.5 / 6.0 | 7.2 / 5.5 / 6.0 | 7.1 / 5.6 / 5.2 | 7.2 / 5.5 / 6.0 | 7.3 / 5.6 / 5.3 |
| Constant hue, median drift: Hung & Berns / Ebner & Fairchild | 8.1° / 3.7° | 6.1° / 3.6° | 6.1° / 3.6° | **3.8° / 2.9°** | 5.9° / 4.3° | **3.8° / 2.9°** |
| Constant hue, median drift: Xiao 2011 (independent of all)† | **2.8°** | 2.9° | 2.9° | 3.5° | 3.5° | 3.6° |
| Munsell value steps, CV | 0.31 | **0.03** | **0.03** | 0.04 | **0.03** | **0.03** |
| Munsell chroma steps, CV | 0.61 | 0.66 | 0.55 | 6.4 | 0.60 | **0.41** (1, 0, 1) – 0.62 (0, 1, 0) |
| OSA-UCS (Uniform Color Scales of the Optical Society of America) lightness steps, CV | 0.16 | 0.14 | 0.14 | **0.14** | 0.14 | 0.14 |

None of the six spaces corrects for the Helmholtz–Kohlrausch effect, so all of them treat saturated colours as no lighter than greys of the same L; the first row shows how far that is from the classic lightness-match data. mHSL leaves the correction out deliberately ([why](colour-space.md#no-helmholtzkohlrausch-correction)). OKLab's hue was fitted to Hung & Berns and Ebner & Fairchild, so Okhsl and mHSL have a home advantage there. HSLuv, HPLuv, HCT and mHSL have one on Munsell value, because L* comes from it.

† Drift is the spread, in each space's own hue angle, of the colours that observers set to the same hue. A degree is a different perceived step in each space, so the spaces' numbers aren't strictly comparable. On Xiao's data the value is the median over only four unique hues, the differences are under one degree, and they weren't tested for significance. HSL's lowest value doesn't show that it keeps hue better.

**Against data used to build mHSL:** mHSL's H is fitted to the Munsell renotation chips with value 3–8 and chroma ≥ 4, so it leads on those by construction. The second row uses the other chips, with chroma 2 or value 1–2 and 9. They weren't part of the fit, but they come from the same system and the same observers, so they're only partly independent. Both rows use only chips inside sRGB and pairs 2.5 Munsell hue steps apart at the same value and chroma; the CV is that of the step in each space's own H.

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

\* 1.00 by construction; the measure gives 0.97 because colour libraries differ slightly.

## Summary

mHSL's strength is its weights: they let saturation be even across hue and lightness instead of always reaching the gamut edge, while hue and lightness stay perceptual at every setting. Its main weakness is the other side of that: evenness costs reach. On lightness it is level with the spaces built on L*, and on hue with Okhsl, whose hue it shares.

Where mHSL does better:
- **Saturation that means the same colourfulness, if you want it.** With the hue weight, every hue at the same S and L is equally colourful (ratio of least to most colourful hue 1.00, against 0.35–0.57 for the others; HPLuv, built to be even in CIELUV chroma, reaches 0.57). With the lightness weight, S keeps its colourfulness along L (0.86 against 0.50–0.64).
- **Even saturation steps on Munsell chroma.** With weight on lightness, equal S steps follow Munsell's equal chroma steps more evenly than any other space tested (CV 0.41 at (1, 0, 1) and (0, 0, 1), against 0.55–0.66 for HSL, HSLuv, HPLuv and HCT; Okhsl's mapping near grey gives 6.4).
- **Even lightness steps,** level with the spaces built on L*: CV 0.03 on Munsell value, like HSLuv, HPLuv and HCT.
- **Even hue steps on Munsell hue.** H follows Munsell's equal-appearing hue steps (CV 0.13, against 0.33–0.59 for the others). mHSL was fitted to these chips, so this holds by construction; on chips left out of the fit it is still the most even (0.23 against 0.32–0.61).
- **A choice of trade-off.** At (0, 1, 0), mHSL reaches all of sRGB, as HSLuv and Okhsl do. The other settings give up reach for evenness, by an amount the user sets. At (1, 0, 0) it is as even across hue as HPLuv aims to be, and reaches a little more of sRGB (20 % against 16 %).
- **Pure sliders and exact greys.** Moving S changes neither hue nor lightness at any weight setting, and S = 0 is an exact sRGB grey.

Where it does worse:
- **No Helmholtz–Kohlrausch correction.** Like HSLuv, HPLuv, Okhsl and HCT, mHSL treats saturated colours as no lighter than greys of the same L. The classic lightness-match data disagree (RMS 5.3–7.3 in units of L × 100), but on a display the correction made the renderings look worse, so it was left out ([why](colour-space.md#no-helmholtzkohlrausch-correction)).
- **Hue constancy:** mHSL uses OKLab's hue, so it keeps hue as well as Okhsl and no better, with some lightness-dependent drift in yellow, green and blue. On the one data set that none of the spaces was built from, no space shows a clear advantage.
- **Even hue steps in colour difference:** mHSL spaces H by Munsell's equal-appearing hue steps, which differ from equal colour-difference steps (CV 0.40 against 0.17 for Okhsl and 0.19 for HPLuv).
- **Reach, when weighted:** evenness costs reach, down to 11 % of sRGB at (1, 0, 1).
- **Sharp steps at the primaries.** At (0, 1, 0), S = 1 follows sRGB's narrow peaks at the primaries, with the largest hue step of all spaces (ΔE′ 8.7) and, at the blue primary, a round-trip error in S of up to 0.03 at a few points. Any weight on hue smooths this, but even at its smoothest, (1, 0, 1), mHSL's largest hue step (0.9) is a little above HPLuv's (0.7).
- **Computation:** a numerical inverse and a 1440 × 541 table, against closed forms for HSL and HSLuv.
- **One viewing condition, one gamut:** aLCh26 is defined for D65 (the CIE's standard daylight illuminant) at one reference condition, mHSL for sRGB only.

## References

- **HSLuv and HPLuv:** [hsluv.org](https://www.hsluv.org/math/), and the [comparison](https://www.hsluv.org/comparison/) that describes HPLuv.
- **Okhsl:** Ottosson, B. (2021). [Okhsv and Okhsl](https://bottosson.github.io/posts/colorpicker/).
- **HCT:** [Material Color Utilities](https://github.com/material-foundation/material-color-utilities), as implemented in [ColorAide](https://github.com/facelessuser/coloraide).
- **Human data:** see the [references in colour-space.md](colour-space.md#references).
