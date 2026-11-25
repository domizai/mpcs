# Modulated Perceptual Colour Space

This is a research project on colour spaces for colour pickers that follow perception. It defines two colour spaces:

- **aLCh26** (appearance LCh, version 2026): a device-independent colour space. A hybrid of the lightness and colourfulness of CAM16 (colour appearance model 2016) and the hue of OKLab (Björn Ottosson's perceptual colour space).

- **mHSL** (modulated HSL): an HSL-like space for colour pickers, built on aLCh26 and bounded by sRGB. Hue h in degrees (0–360), saturation s from 0 to 1 and lightness l from 0 to 100, plus three weights that decide how saturation behaves across hue, lightness and the gamut.

The full definition, with every formula and constant is in [colour-space.md](colour-space.md). How mHSL compares with HSL, HSLuv, Okhsl and HCT is in [comparison.md](comparison.md).

- [Motivation](#motivation)
- [Coordinates and weights](#coordinates-and-weights)
- [Why weights](#why-weights)
- [Choosing the weights](#choosing-the-weights)
- [Reach](#reach)
- [Implementations](#implementations)

# Motivation

Colour pickers make you choose between two flaws. HSL is always in gamut but ignores perception: yellow and blue at the same L differ widely in lightness, and its hue steps are uneven. Perceptual spaces get lightness and hue right, but make a trade-off for you. CIE LCh and OKLCh keep colourfulness even, but many of their coordinates lie outside sRGB and have to be clipped or mapped back. HSLuv and Okhsl stay in gamut by putting S = 1 at the gamut edge, and since that edge is lopsided, the same S means very different colourfulness from hue to hue. mHSL lets you make that trade-off yourself. No earlier colour space makes this adjustable.

Hue and lightness can follow perception inside any gamut. Saturation can't. A gamut's edge is irregular, so saturation either fills the gamut or means the same colourfulness everywhere, never both. mHSL makes this a choice: **three weights (H, C, L)** decide whether saturation stays even across hue, even across lightness, or reaches the whole gamut. mHSL offers:

- **Perceptual lightness.** L steps like CIE L*, and colours at the same L have the same CAM16 lightness.
- **Perceptually spaced hue.** H follows the Munsell hue circle, and a line of constant H keeps its hue through every lightness and saturation.
- **Never out of gamut.** Every combination of H, S and L is a valid sRGB colour (see [Reach](#reach)).
- **Saturation you choose.** Three weights decide whether S = 1 is even across hue, even across lightness, or the gamut edge.
- **Invertible.** Every coordinate converts to sRGB and back.
- **Three implementations,** in [JavaScript](js/README.md), [Python](py/README.md) and [GLSL](glsl/README.md), which agree with each other.

# Coordinates and weights

| | Range | Meaning |
|---|---|---|
| h | 0–360 | hue in degrees, spaced by the Munsell hue circle; 0 is Munsell 5R, 90 is 10Y, 180 is 5BG |
| s | 0–1 | saturation: 0 is grey, 1 is the most colourful colour these weights allow at that hue and lightness |
| l | 0–100 | lightness: the CIE L* of the grey with the same CAM16 lightness |
| weights | three values, each 0–1 | hue, chroma, lightness (see [Choosing the weights](#choosing-the-weights)) |

Out-of-range s and l are clamped, and h wraps around.

# Why weights

H and L can follow perception exactly, because neither depends on the gamut. S can't.It runs from grey (S = 0) to full saturation at a 100 % mark (S = 1), and that mark has to be set at every hue and lightness. The gamut makes the 100 % mark a trade-off. An HSL-like box would ideally have three properties:

- **Reach:** S = 1 is the gamut edge, so every colour of the gamut has coordinates and every coordinate is a colour.
- **Even across hue:** at a fixed L, equal S means equal colourfulness for every hue.
- **Even across lightness:** for a fixed H, equal S means equal colourfulness at every L.

Reach together with evenness across hue would need a gamut edge that is equally colourful all around the hue circle. Reach together with evenness across lightness would need an edge that is equally colourful at every lightness. No real gamut has that shape. In perceptual terms every gamut is lopsided. The edge is far more colourful at some hues than at others, and it narrows to a point at black and white. This holds for sRGB, Display P3 and Rec. 2020 alike. So any choice of the 100 % mark gives up at least one of the three properties.

Existing pickers choose reach. HSLuv, Okhsl and HCT set S = 1 at the gamut edge. Their S is relative to that edge, so at the same S and L some hues are far more colourful than others.

mHSL makes the trade-off explicit. The three weights are the three goals: the hue weight pushes towards evenness across hue, the lightness weight towards evenness across lightness, and the chroma weight towards reach. Each evenness is traded against reach. The weights form a barycentric coordinate system. Setting C = 0 gives up reach entirely, so S = 1 will never correspond to the gamut edge.

The weights never touch hue or lightness. Those stay perceptual at every setting. The weights only decide where the 100 % mark of S sits, so the S slider never changes hue or lightness, and the price of evenness is reach, never accuracy.

# Choosing the weights

The weights are a triple (H, C, L): hue, chroma, lightness. Each is in [0, 1]. Only their ratios matter, because they are normalised to sum 1: (1, 1, 0) and (½, ½, 0) are the same setting, and (0, 0, 0) counts as (1, 1, 1), which is (⅓, ⅓, ⅓) once normalised. The implementations default to (0, 1, 0), so every sRGB colour has coordinates and a hex code comes back unchanged. The easiest way to choose the weights is to ask which HSL dimensions you work in:

| What you work with | Weights | What S = 1 means | Picker |
|---|---|---|---|
| Saturation | (0, 1, 0) | edge of sRGB, every colour is reachable | Saturation ramp for a single hue |
| Hue | (1, 0, 0) | perceptually even across hue | Hue circle at fixed S and L |
| Lightness | (0, 0, 1) | perceptually even across L for that hue | Lightness ramp for a single hue |
| Hue and lightness | (1, 0, 1) | same colourfulness everywhere the gamut allows | Hue-lightness field at fixed S |
| Hue and Saturation | (1, 1, 0) | half-way between an even circle and the gamut edge | Colour disc at fixed L |
| Saturation and Lightness | (0, 1, 1) | half-way between the same colourfulness across L and the gamut edge | Saturation-lightness field at fixed H |
| All three | (1, 1, 1) | half-way to the same colourfulness across hue and lightness, with moderate reach | Free picking in all three directions |

In practice, (1, 0, 0) suits colours that should carry equal weight, such as chart categories or tags; (0, 0, 1) suits tints and shades of one colour, which then don't get duller or louder; (0, 1, 0) suits picking freely, up to the most vivid colours the screen can show.

# Reach

The weights trade evenness for reach. At the default (0, 1, 0), S = 1 is the gamut edge, so every sRGB colour has coordinates and a hex code comes back unchanged. Every other setting pulls S = 1 inside the gamut somewhere. The colours between it and the gamut edge are still valid sRGB colours, but. How much of sRGB each setting reaches is in [colour-space.md](colour-space.md#saturation-and-the-weights). A colour beyond reach converts to S = 1 at the same H and L: the most colourful colour those weights allow there.

# Implementations

[Python](py/README.md), [JavaScript](js/README.md) and [GLSL](glsl/README.md)
