# Modulated Perceptual Colour Space

This is a research project on colour spaces for colour pickers that follow perception. It defines a colour space and a family of colour spaces built on it:

- **aLCh26** (appearance LCh, version 2026): a device-independent colour space. A hybrid of the lightness and colourfulness of CAM16 and the hue of OKLab.

- **mHSL** (modulated HSL): a family of HSL-like spaces for colour pickers, built on aLCh26 and bounded by a gamut. Hue h in degrees (0–360), saturation s from 0 to 1 and lightness l from 0 to 100, and three weights that choose the member, by deciding how saturation behaves across hue, lightness and the gamut.

The full definition, with every formula and constant is in [colour-space.md](colour-space.md). How mHSL compares with HSL, HSLuv, HPLuv, Okhsl and HCT is in [comparison.md](comparison.md).

Try the [mHSL colour picker](https://domizai.github.io/mpcs/), with palettes, visualisations and more.

- [Motivation](#motivation)
- [Coordinates](#coordinates)
- [Weights and reach](#weights-and-reach)
- [Choosing the weights](#choosing-the-weights)
- [Implementations and gamut support](#implementations-and-gamut-support)

# Motivation

Colour pickers make you choose between two flaws. HSL is always in gamut but ignores perception. Perceptual spaces get lightness and hue right, but make a trade-off for you. Spaces with absolute chroma keep colourfulness even, but many of their coordinates lie outside the screen's gamut and have to be clipped or mapped back. HSLuv and Okhsl stay in gamut by putting S = 1 at the gamut edge, and since that edge is lopsided, the same S means very different colourfulness from hue to hue. HPLuv stays in gamut and evens out colourfulness, so it reaches only pale colours. mHSL lets you make that trade-off yourself. No earlier colour space makes this adjustable.

Hue and lightness can follow perception inside any gamut. Saturation can't. A gamut's edge is irregular, so saturation either fills the gamut or means the same colourfulness everywhere, never both. mHSL makes this a choice: **three weights (H, C, L)** decide whether saturation stays even across hue, even across lightness, or reaches the gamut edge. 

The weights are a picker feature. They help to pick perceptually even colours in a cylindrical, HSL-like space, which on its own isn't perceptually uniform. Together they set a gamut-aware limit on colourfulness, so colours you pick together stay comparable across hue, across lightness, or both. 

mHSL is especially practical for building palettes, as it represents a more perceptually uniform subspace, which results in more uniform palettes.

![The same palette blended in mHSL with weights (1, 0, 0) and in aLCh26, with its swatches inside the shape of all screen colours](assets/palette-interpolation.png)

The same palette, blended two ways: left in mHSL with weights (1, 0, 0), right in aLCh26. Try it in the [colour picker](https://mhsl.space/#UQCkp9PoDg8CwKKH0-iX59PoAgD06bAdNVciISEiISE). On the left, each column fades evenly into the next. On the right, a few colours jump out, like the bright yellow and cyan near the top.

# Coordinates

In addition to the main coordinates H, S and L, mHSL introduces three weights that control how saturation behaves across hue, lightness and the gamut.

| | Range | Meaning |
|---|---|---|
| H | 0–360 | hue in degrees, spaced by the Munsell hue circle; 0 is Munsell 5R, 90 is 10Y, 180 is 5BG |
| S | 0–1 | saturation: 0 is grey, 1 is the most colourful colour these weights allow at that hue and lightness |
| L | 0–100 | lightness: the CIE L* of the grey with the same CAM16 lightness |
| Weights | three values, each 0–1 | hue, chroma, lightness (see [Choosing the weights](#choosing-the-weights)) |


# Weights and reach

H and L can follow perception exactly, because neither depends on the gamut. S can't. It runs from grey (S = 0) to full saturation at a 100 % mark (S = 1), and that mark has to be set at every hue and lightness. The gamut makes the 100 % mark a trade-off. An HSL-like box would ideally have three properties:

- **Reach:** S = 1 is the gamut edge, so every colour of the gamut has coordinates and every coordinate is a colour.
- **Even across hue:** at a fixed L, equal S means equal colourfulness for every hue.
- **Even across lightness:** for a fixed H, equal S means equal colourfulness at every L.

Reach together with evenness across hue would need a gamut edge that is equally colourful all around the hue circle. Reach together with evenness across lightness would need an edge that is equally colourful at every lightness. No real gamut has that shape. The edge is far more colourful at some hues than at others. So any choice of the 100 % mark gives up at least one of the three properties. Existing pickers choose reach. HSLuv, Okhsl and HCT set S = 1 at the gamut edge. Their S is relative to that edge, so at the same S and L some hues are far more colourful than others.

Visually, mHSL makes the trade-off explicit. The three weights are the three goals: the hue weight pushes towards evenness across hue, the lightness weight towards evenness across lightness, and the chroma weight towards reach. Each evenness is traded against reach. The weights form a barycentric coordinate system. Setting C = 0 gives up reach entirely, so S = 1 will never correspond to the gamut edge.

mHSL is a cylinder mapped into aLCh26, and the weights decide where its wall, S = 1, lies inside the gamut. For a visual representation, see [Saturation and the weights](colour-space.md#saturation-and-the-weights). At the default (0, 1, 0), S = 1 is the gamut edge. Every other setting pulls S = 1 inside the gamut. See [Reach](colour-space.md#reach) for how much of the gamut each setting reaches, measured in sRGB.


# Choosing the weights

The weights are a triple (H, C, L): hue, chroma, lightness. Each is in [0, 1]. Only their ratios matter, because they are normalised to sum 1: (1, 1, 0) and (½, ½, 0) are the same setting, and (0, 0, 0) counts as (⅓, ⅓, ⅓). The implementations default to (0, 1, 0). The easiest way to choose the weights is to ask which HSL dimensions you work in:

| What you work with | Weights | What S = 1 means | Picker |
|---|---|---|---|
| Saturation | (0, 1, 0) | edge of the gamut | Saturation ramp for a single hue |
| Hue | (1, 0, 0) | perceptually even across hue | Hue circle at fixed S and L |
| Lightness | (0, 0, 1) | perceptually even across L for that hue | Lightness ramp for a single hue |
| Hue and lightness | (1, 0, 1) | same colourfulness everywhere the gamut allows | Hue-lightness field at fixed S |
| Hue and Saturation | (1, 1, 0) | half-way between an even circle and the gamut edge | Colour disc at fixed L |
| Saturation and Lightness | (0, 1, 1) | half-way between the same colourfulness across L and the gamut edge | Saturation-lightness field at fixed H |
| All three | (1, 1, 1) | half-way to the same colourfulness across hue and lightness, with moderate reach | Free picking in all three directions |

In practice, (1, 0, 0) suits colours that should carry equal weight, such as chart categories or tags. (0, 0, 1) suits tints and shades of one colour. (0, 1, 0) suits picking freely, up to the most vivid colours the screen can show.

# Implementations and gamut support

[Python](py/README.md), [JavaScript](js/README.md) and [GLSL](glsl/README.md). Each supports sRGB (default) and Display P3.
