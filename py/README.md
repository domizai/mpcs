# mHSL for Python

The mHSL colour space (modulated HSL) and its base space aLCh26 (appearance LCh) as a Python package. It depends only on NumPy. What the two spaces are and how they are built is in the [main README](../README.md) and in [colour-space.md](../colour-space.md); the ranges of h, s and l and the meaning of the weights are in [Coordinates and weights](../README.md#coordinates-and-weights).

Examples:

```python
import mhsl

# weights (hue, chroma, lightness) default to (0, 1, 0)
col = mhsl.color(h=238, s=1.0, l=50)
col = mhsl.color(h=238, s=1.0, l=50, weights=(1, 0, 0))
col.value    # Hsl(h=238.0, s=1.0, l=50.0)
col.hex      # '#3780a6'
col.rgb      # (55, 128, 166)
col.srgb     # (0.216, 0.501, 0.652)
col.linear   # (0.038, 0.215, 0.383)
col.alch     # Alch(l=…, c=…, h=…), the aLCh26 coordinates

col = col.replace(l=30) # change coordinates
# under other weights: the same colour if they reach it, otherwise the
# most colourful one they reach at its hue and lightness (reachable is False)
col = col.reweight((1, 1, 0))

# supported input formats
col = mhsl.color("#0000ff")
col = mhsl.color("rgb(0, 0, 255)")
col = mhsl.color("hsl(240, 100%, 50%)") # read as classic HSL
col = mhsl.color([0, 0, 255])
col = mhsl.color({"h": 238, "s": 1.0, "l": 50})

# from_srgb is the only way in for 0–1 values
col = mhsl.from_srgb([1.0, 0.0, 1.0])
# False if these weights can't reach the colour, see Reach below
col.reachable
```

Install it from this folder, with [uv](https://docs.astral.sh/uv/) or pip:

```bash
uv pip install ./py
```

# The colour object

`mhsl.color(value, *, h, s, l, weights)` makes a colour from mHSL coordinates (as keywords or a mapping with `h`, `s`, `l`), 8-bit RGB as a sequence of three values from 0 to 255, a hex code, or CSS `rgb()` and `hsl()`. Every way in raises `ValueError` if the input can't be read.

```python
mhsl.color(h=…, s=…, l=…, weights=None) -> Color
mhsl.from_srgb(srgb, weights=None) -> Color     # gamma-encoded sRGB, 0–1
mhsl.from_linear(linear, weights=None) -> Color # linear-light sRGB, 0–1
mhsl.from_rgb(rgb, weights=None) -> Color       # 8-bit, 0–255
mhsl.from_hex(code, weights=None) -> Color      # '#rrggbb' or '#rgb', the # optional
mhsl.from_css(css, weights=None) -> Color       # rgb() with 0–255 channels, or hsl() as classic HSL
```

sRGB is the standard RGB (red, green, blue) colour space of most displays. A colour never changes once made. Each of its forms is worked out the first time it's read, and a colour made from RGB, sRGB or a hex code keeps those exact values, as long as its weights reach it (see [Reach](#reach)). The default weights (0, 1, 0) reach every sRGB colour.

```python
color.value      # Hsl(h, s, l) under the colour's weights
color.weights    # (hue, chroma, lightness)
color.rgb        # 8-bit sRGB, 0–255
color.srgb       # gamma-encoded sRGB, 0–1, unrounded
color.linear     # linear-light sRGB, 0–1
color.hex        # '#rrggbb', also what str(color) gives
color.alch       # Alch(l, c, h): aLCh26 lightness, colourfulness and hue
color.reachable  # False if the input lay beyond what the weights reach

color.replace(h=None, s=None, l=None, weights=None)   # a new colour with some coordinates (or the weights) changed
color.reweight(weights)                                # the same colour, expressed under other weights
```


# Changing the weights

There are two ways to change a colour's weights, and they keep different things. `replace(weights=…)` keeps the coordinates, so the colour changes. `reweight(…)` keeps the colour, so s changes, while h and l stay the same:

```python
col = mhsl.color(h=238, s=0.5, l=50)    # default weights (0, 1, 0)
col.hex      # '#5a7c91'

a = col.replace(weights=(1, 0, 0))      # keep the coordinates
a.value      # Hsl(h=238.0, s=0.5, l=50.0)
a.hex        # '#617b8b', another colour

b = col.reweight((1, 0, 0))             # keep the colour
b.value      # Hsl(h=238.0, s=0.611, l=50.0)
b.hex        # '#5a7c91', the same colour
```

Use `replace(weights=…)` when the weights are a setting, as in a picker: the sliders stay where they are and the colour follows the new weights. Use `reweight()` when the colour is given, for example as a hex code, and you want its coordinates under other weights. `reweight()` keeps the colour only if the new weights reach it; if not, the colour moves (see [Reach](#reach)).


# Reach

The weights trade evenness for reach: the more even saturation is kept, the less of sRGB lies within s ≤ 1. At the default (0, 1, 0) every sRGB colour is reachable; at (1, 0, 1), only about 11 % are, mostly greys, pastels and muted colours.

A colour is always what its coordinates and weights describe. If the weights can't reach the input, the colour moves to s = 1 at the same hue and lightness, the most colourful colour these weights allow there, and `reachable` is `False`:

```python
blue = mhsl.from_srgb([0, 0, 1])   # pure blue, default weights (0, 1, 0)
blue.reachable     # True
blue.value         # Hsl(h=257.1, s=1.0, l=34.2)
blue.hex           # '#0000ff'

even = blue.reweight((1, 0, 1))    # even across hue and lightness
even.reachable     # False: pure blue would need s = 2.97
even.value         # Hsl(h=257.1, s=1.0, l=34.2)
even.hex           # '#3d5078', a muted blue

even.replace(l=30).hex             # '#35466b', a darker version of it
even.reweight((0, 1, 0)).hex       # '#3d5078', the move is not undone
```

To keep the original colour, keep the original object. With clamping turned off, the array functions show how far out of reach a colour is: `mx.from_srgb(rgb, weights, clamp=False)` returns s > 1 for such colours.


# Functions for many colours

`mhsl.array` works on NumPy arrays of any shape, with RGB on a last axis of length 3. It's the faster choice for many colours at once, for example a whole plane pixel by pixel: 100'000 colours take about 0.03 s from sRGB and 0.08 s to sRGB, against about 40–50 µs per colour object.

```python
from mhsl import array as mx

mx.to_srgb(h, s, l, weights=(0, 1, 0))   # -> (..., 3) gamma-encoded sRGB
mx.to_linear(h, s, l, weights=(0, 1, 0)) # -> (..., 3) linear-light sRGB
# -> (h, s, l); greys give h 0 and s 0
mx.from_srgb(srgb, weights=(0, 1, 0), clamp=True)
mx.from_linear(linear, weights=(0, 1, 0), clamp=True)
# the sRGB transfer function and its inverse
mx.decode(srgb), mx.encode(linear) 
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

The tests compare the package with reference values from the implementation mHSL was developed with (`tests/data/golden.npz`). It matches them to within 10⁻⁶ in s and h and 10⁻⁹ in l. Its sRGB output differs by at most 2 × 10⁻⁴, because the package inverts the sRGB matrix exactly, while the reference values used the rounded inverse from the sRGB standard (IEC 61966-2-1, of the International Electrotechnical Commission). With it, and with the hue of CAM16 solved to 10⁻¹⁰°, a round trip from sRGB to mHSL and back returns every colour the weights reach to within 2 × 10⁻¹¹. Run the tests with:

```bash
cd py && uv run --group dev pytest
```
