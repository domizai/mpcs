# mHSL for Python

The mHSL colour space (modulated HSL; HSL: hue, saturation, lightness) and its base space aLCh26 (appearance LCh; LCh: lightness, chroma, hue) as a Python package. It depends only on NumPy. What the two spaces are and how they are built is in the [main README](../README.md) and in [colour-space.md](../colour-space.md).

Some examples:

```python
import mhsl

col = mhsl.color(h=238, s=1.0, l=50)                    # weights (hue, chroma, lightness) default to (1, 1, 1)
col = mhsl.color(h=238, s=1.0, l=50, weights=(1, 0, 0))
col.value    # Hsl(h=238.0, s=1.0, l=50.0)
col.hex      # '#3780a6'
col.rgb      # (55, 128, 166)
col.srgb     # (0.216, 0.501, 0.652)
col.linear   # (0.038, 0.215, 0.383)
col.alch     # Alch(l=…, c=…, h=…), the aLCh26 coordinates

col = col.replace(l=30)              # change coordinates ("with" is a Python keyword)
col = col.reweight((0, 1, 0))        # the same colour, under other weights

# supported input formats
col = mhsl.color("#0000ff")
col = mhsl.color("rgb(0, 0, 255)")
col = mhsl.color("hsl(240, 100%, 50%)")      # read as classic HSL, the way a browser reads it
col = mhsl.color([0, 0, 255])
col = mhsl.color({"h": 238, "s": 1.0, "l": 50})

# from_srgb is the only way in for 0–1 values
col = mhsl.from_srgb([1.0, 0.0, 1.0])
col.reachable                        # False if these weights can't reach the colour (s is then clamped to 1)
```

Install it from this folder, with [uv](https://docs.astral.sh/uv/) or pip:

```bash
uv pip install ./py
```


# Coordinates and weights

| | Range | Meaning |
|---|---|---|
| h | 0–360 | hue in degrees, spaced by the Munsell hue circle; 0 is Munsell 5R, 90 is 10Y, 180 is 5BG |
| s | 0–1 | saturation: 0 is grey, 1 is the most colourful colour these weights allow at that hue and lightness |
| l | 0–100 | lightness: the CIE L* of the grey with the same CAM16 lightness (CAM16: colour appearance model 2016) |
| weights | three values, each 0–1 | (hue, chroma, lightness); only their ratios matter, (0, 0, 0) counts as (1, 1, 1) |

Out-of-range s and l are clamped, and h wraps around. How to choose the weights is in the [main README](../README.md#choosing-the-weights).


# The colour object

`mhsl.color(value, *, h, s, l, weights)` makes a colour from mHSL coordinates (as keywords or a mapping with `h`, `s`, `l`), 8-bit RGB as a sequence of three values from 0 to 255, a hex code, or CSS `rgb()` and `hsl()`. Every way in raises `ValueError` if the input can't be read.

```python
mhsl.color(h=…, s=…, l=…, weights=None) -> Color
mhsl.from_srgb(srgb, weights=None) -> Color     # gamma-encoded sRGB, 0–1, kept exactly
mhsl.from_linear(linear, weights=None) -> Color # linear-light sRGB, 0–1
mhsl.from_rgb(rgb, weights=None) -> Color       # 8-bit, 0–255
mhsl.from_hex(code, weights=None) -> Color      # '#rrggbb' or '#rgb', the # optional
mhsl.from_css(css, weights=None) -> Color       # rgb() with 0–255 channels, or hsl() as classic HSL
```

sRGB is the standard RGB (red, green, blue) colour space of most displays. The colour never changes. Each of its forms is worked out the first time it's read, and a colour made from RGB, sRGB or a hex code keeps those exact values.

```python
color.value      # Hsl(h, s, l) under the colour's weights
color.weights    # (hue, chroma, lightness)
color.rgb        # 8-bit sRGB, 0–255
color.srgb       # gamma-encoded sRGB, 0–1, unrounded
color.linear     # linear-light sRGB, 0–1
color.hex        # '#rrggbb', also what str(color) gives
color.alch       # Alch(l, c, h): aLCh26 lightness, colourfulness and hue
color.reachable  # False if the colour lies beyond what the weights reach

color.replace(h=None, s=None, l=None, weights=None)   # a new colour with some coordinates changed
color.reweight(weights)                                # the same colour, expressed under other weights
```

`replace(weights=…)` keeps the coordinates, so the colour changes. `reweight(…)` keeps the colour, so s changes, while h and l stay the same.


# Functions for many colours

`mhsl.array` works on NumPy arrays of any shape, with RGB on a last axis of length 3. It's the faster choice for many colours at once, for example a whole plane pixel by pixel: about 0.1 s for 100'000 colours.

```python
from mhsl import array as mx

mx.to_srgb(h, s, l, weights=(1, 1, 1))        # -> (..., 3) gamma-encoded sRGB
mx.to_linear(h, s, l, weights=(1, 1, 1))      # -> (..., 3) linear-light sRGB
mx.from_srgb(srgb, weights=(1, 1, 1), clamp=True)    # -> (h, s, l); greys give h 0 and s 0
mx.from_linear(linear, weights=(1, 1, 1), clamp=True)
mx.decode(srgb), mx.encode(linear)            # the sRGB transfer function and its inverse
```

With `clamp=False`, s may exceed 1 for colours beyond what the weights reach. The S = 1 surface is built once per weight setting, in about 0.1 s, and then cached.


# The base space aLCh26

`mhsl.alch26` converts between colours and aLCh26 coordinates: lightness l (CAM16 J, 0–100), colourfulness c (CAM16 M) and hue h (the OKLab hue angle in degrees; OKLab is Björn Ottosson's perceptual colour space). aLCh26 has no gamut and no weights.

```python
from mhsl import alch26

l, c, h = alch26.from_xyz(xyz)      # CIE XYZ, white Y = 1, D65
xyz = alch26.to_xyz(l, c, h)        # NaN where no real colour has these coordinates
l, c, h = alch26.from_linear(rgb)
rgb = alch26.to_linear(l, c, h)     # unclipped: values outside 0–1 lie outside sRGB
```


# Accuracy

The package reproduces the research implementation (`research/src/mpcs_research`) to within 10⁻⁶ in s and h and 10⁻⁹ in l. Its sRGB output differs by at most 2 × 10⁻⁴, because the package inverts the sRGB matrix exactly while the research code used the rounded inverse from the sRGB standard (IEC 61966-2-1, of the International Electrotechnical Commission). That makes round trips through sRGB exact to about 10⁻⁷ here. Run the tests with:

```bash
cd py && uv run --group dev pytest
```
