# mHSL for Python

The mHSL colour space (modulated HSL) and its base space aLCh26 (appearance LCh) as a Python package. It depends only on NumPy. s refers to the sRGB gamut by default. Other gamuts, such as Display P3, come with the package (see [Gamuts](#gamuts)). What the two spaces are and how they are built is in the [main README](../README.md) and in [colour-space.md](../colour-space.md). The ranges of h, s and l and the meaning of the weights are in [Coordinates and weights](../README.md#coordinates-and-weights).

```python
import mhsl

# weights (hue, chroma, lightness) default to (0, 1, 0)
col = mhsl.color(h=238, s=1.0, l=50)
col = mhsl.color(h=238, s=1.0, l=50, weights=(1, 0, 0))
col.value  # Hsl(h=238.0, s=1.0, l=50.0)
col.hex    # '#3780a6'
col.rgb    # (55, 128, 166)
col.srgb   # (0.216, 0.501, 0.652)
col.linear # (0.038, 0.215, 0.383)
col.alch   # Alch(l=…, c=…, h=…), the aLCh26 coordinates

col = col.replace(l=30) # change coordinates
# under other weights: the same colour if they reach it, otherwise the
# most colourful one they reach at its hue and lightness (reachable is False)
col = col.reweight((1, 1, 0))

# supported input formats
col = mhsl.color("#0000ff")
col = mhsl.color("rgb(0, 0, 255)")
col = mhsl.color("hsl(240, 100%, 50%)") # classic HSL
col = mhsl.color([0, 0, 255])
col = mhsl.color({"h": 238, "s": 1.0, "l": 50})

# from_srgb is the only way in for 0–1 values
col = mhsl.from_srgb([1.0, 0.0, 1.0])
# False if these weights can't reach the colour, see Reach below
col.reachable

# s = 1 on the edge of Display P3 instead of sRGB, see Gamuts below
from mhsl.gamuts import p3
col = mhsl.color(h=30, s=1.0, l=60, gamut=p3)
col.css # 'color(display-p3 0.8532 0.42 0)'
col.hex # '#e06b00', brought into sRGB
```

Install it from this folder, with [uv](https://docs.astral.sh/uv/) or pip:

```bash
uv pip install ./py
```

# The colour object

`mhsl.color(value, *, h, s, l, weights, gamut)` makes a colour from mHSL coordinates (as keywords, a mapping with `h`, `s`, `l`, or an `Hsl` such as another colour's `value`), 8-bit RGB as a sequence of three values from 0 to 255, a hex code, or CSS (Cascading Style Sheets) `rgb()`, `hsl()` and `color()`. `gamut` is the gamut whose edge s refers to, sRGB if left out (see [Gamuts](#gamuts)). Given a colour, `mhsl.color()` returns the same colour under new weights or in a new gamut. Every way in raises `ValueError` if the input can't be read.

```python
mhsl.color(h=…, s=…, l=…, weights=None, gamut=None) -> Color
# gamma-encoded sRGB, 0–1
mhsl.from_srgb(srgb, weights=None, *, gamut=None) -> Color 
# linear-light sRGB, 0–1    
mhsl.from_linear(linear, weights=None, *, gamut=None) -> Color 
# 8-bit, 0–255
mhsl.from_rgb(rgb, weights=None, *, gamut=None) -> Color     
 # '#rrggbb' or '#rgb', the # optional  
mhsl.from_hex(code, weights=None, *, gamut=None) -> Color     
# rgb() with 0–255 channels, hsl() as classic HSL, color(srgb r g b),
# or color(display-p3 r g b) with gamut=p3
mhsl.from_css(css, weights=None, *, gamut=None) -> Color
 # gamma-encoded RGB of the gamut, 0–1
mhsl.from_channels(channels, weights=None, *, gamut=None) -> Color  
```

sRGB is the standard RGB (red, green, blue) colour space of most displays. A colour never changes once made. Each of its forms is worked out the first time it's read, and a colour made from RGB, sRGB or a hex code keeps those exact values, as long as its weights reach it (see [Reach](#reach)). `channels` and `css` give the colour in its own gamut; `srgb`, `linear`, `rgb` and `hex` are always sRGB. In the sRGB gamut, both describe the same values.

```python
color.value     # Hsl(h, s, l) under the colour's weights
color.weights   # (hue, chroma, lightness)
color.gamut     # the gamut whose edge s refers to: mhsl.gamuts.srgb, or another such as mhsl.gamuts.p3
color.channels  # gamma-encoded RGB of the colour's gamut, 0–1, unrounded
color.css       # '#rrggbb' for sRGB, 'color(display-p3 r g b)' for Display P3; also what str(color) gives
color.in_srgb   # False if the colour lies outside sRGB, only possible in a wider gamut
color.rgb       # 8-bit sRGB, 0–255
color.srgb      # gamma-encoded sRGB, 0–1, unrounded
color.linear    # linear-light sRGB, 0–1
color.hex       # '#rrggbb', sRGB
color.alch      # Alch(l, c, h): aLCh26 lightness, colourfulness an hue
color.reachable # False if the input lay beyond what the weights reach in the gamut

# a new colour with some coordinates 
# (or the weights, or the gamut) changed
color.replace(h=None, s=None, l=None, weights=None, gamut=None)
color.reweight(weights) # the same colour, expressed under other weights
color.regamut(gamut)    # the same colour, expressed in another gamut
```


# Changing the weights

There are two ways to change a colour's weights, and they keep different things. `replace(weights=…)` keeps the coordinates, so the colour changes. `reweight(…)` keeps the colour, so s changes, while h and l stay the same:

```python
col = mhsl.color(h=238, s=0.5, l=50) # default weights (0, 1, 0)
col.hex # '#5a7c91'

a = col.replace(weights=(1, 0, 0)) # keep the coordinates
a.value # Hsl(h=238.0, s=0.5, l=50.0)
a.hex   # '#617b8b', another colour

b = col.reweight((1, 0, 0)) # keep the colour
b.value # Hsl(h=238.0, s=0.611, l=50.0)
b.hex   # '#5a7c91', the same colour
```

Use `replace(weights=…)` when the weights are a setting, as in a picker: the sliders stay where they are and the colour follows the new weights. Use `reweight()` when the colour is given, for example as a hex code, and you want its coordinates under other weights. `reweight()` keeps the colour only if the new weights reach it; if not, the colour moves (see [Reach](#reach)).


# Reach

The weights trade evenness for reach. How much each setting reaches, and why, is in [Weights and reach](../README.md#weights-and-reach) in the main README.

A colour is always what its coordinates and weights describe. If the weights can't reach the input, the colour moves to s = 1 at the same hue and lightness, the most colourful colour these weights allow there, and `reachable` is `False`:

```python
blue = mhsl.from_srgb([0, 0, 1]) # pure blue, default weights (0, 1, 0) 
blue.reachable # True
blue.value     # Hsl(h=257.1, s=1.0, l=34.2)
blue.hex       # '#0000ff'

even = blue.reweight((1, 0, 1)) # even across hue and lightness
even.reachable # False: pure blue would need s = 2.97
even.value     # Hsl(h=257.1, s=1.0, l=34.2)
even.hex       # '#3d5078', a muted blue

even.replace(l=30).hex       # '#35466b', a darker version of it
even.reweight((0, 1, 0)).hex # '#3d5078', the move is not undone
```

To keep the original colour, keep the original object. With clamping turned off, the array functions show how far out of reach a colour is: `mx.from_srgb(rgb, weights, clamp=False)` returns s > 1 for such colours.


# Gamuts

s = 1 lies on the edge of a gamut, sRGB by default. `mhsl.gamuts` holds `srgb` and `p3`, Display P3, the wider gamut of many recent displays. Each loads its table the first time it's used, Display P3 in about 10 ms. Pass it as `gamut`:

```python
import mhsl
from mhsl.gamuts import p3

col = mhsl.color(h=30, s=1.0, l=60, weights=(0, 1, 0), gamut=p3)
col.channels # (0.853, 0.42, 0.0), Display P3
col.css      # 'color(display-p3 0.8532 0.42 0)'
col.in_srgb  # False
col.hex      # '#e06b00', brought into sRGB
```

The gamut only changes s. h and l mean the same in every gamut, and the weights work the same way, relative to the gamut's edge.

**Inputs.** Hex codes, 8-bit RGB, CSS `rgb()` and `hsl()`, `from_srgb()` and `from_linear()` are always read as sRGB, then expressed in the gamut. An sRGB colour keeps its h and l in P3 but has a lower s: pure sRGB red has s 1 in sRGB and 0.82 in P3. Values in the gamut itself go through `mhsl.from_channels()` or CSS `color(display-p3 r g b)`.

**Outputs.** `channels` and `css` give the colour in its gamut; `srgb`, `linear`, `rgb` and `hex` are always sRGB. A colour outside sRGB isn't clipped channel by channel. It's brought into sRGB at the same hue and lightness, with less colourfulness, and `in_srgb` is `False`. Pure P3 red, `color(display-p3 1 0 0)`, becomes `#ff3025` this way, not `#ff0000`, which would shift its hue and lightness. Together the two give a CSS fallback for screens without P3:

```css
color: #ff3025;                 /* col.hex */
color: color(display-p3 1 0 0); /* col.css */
```

**Changing the gamut** works like [changing the weights](#changing-the-weights): `replace(gamut=…)` keeps the coordinates, `regamut()` keeps the colour.

```python
# sRGB, Hsl(h=237.5, s=0.82, l=50.1)
col = mhsl.color("#3780a6")      
# Hsl(h=237.5, s=0.674, l=50.1), the same colour 
col.regamut(p3).value             
# '#0082b4', the same coordinates, another colour
col.replace(gamut=p3).hex         
```

A colour that lies outside the new gamut, or beyond what the weights reach there, moves to s = 1 at the same hue and lightness, as in [Reach](#reach). `gamut` is a keyword-only argument everywhere, and anything that isn't a `Gamut` raises `TypeError`.

**The P3 data.** Its table is 3.7 MB in the package. Its lightness grid is finer than the sRGB one above l 80 (steps of 0.05 instead of 0.5 up to 90): with the sRGB grid, colours near the edge between yellow and green came out just above s = 1. With the finer grid, every colour on the edges of the P3 cube below l 99 is reachable at the default weights. Its matrix is worked out from the Display P3 primaries and the white of the sRGB matrix, so that greys are the same in both gamuts. It differs from the matrix in the CSS specification by about 10⁻⁴. The table is made by [build-gamut.py](../js/tools/build-gamut.py), together with the one of the JavaScript module. Every gamut uses the sRGB transfer curve, which Display P3 shares.


# Functions for many colours

`mhsl.array` works on NumPy arrays of any shape, with RGB on a last axis of length 3. It's the faster choice for many colours at once, for example a whole plane pixel by pixel: 100'000 colours take about 0.03 s from sRGB and 0.08 s to sRGB, against about 40–50 µs per colour object. Into Display P3 it's as fast; from Display P3 coordinates into sRGB about 0.3 s, since colours outside sRGB need the fit described in [Gamuts](#gamuts).

`to_srgb`, `to_linear`, `from_srgb` and `from_linear` always work in sRGB values; `gamut` only decides what s refers to. `to_channels` and `from_channels` work in the values of the gamut itself.

```python
from mhsl import array as mx

mx.to_srgb(h, s, l, weights=(0, 1, 0), *, gamut=None)     
# -> (..., 3) gamma-encoded sRGB

mx.to_linear(h, s, l, weights=(0, 1, 0), *, gamut=None)   
# -> (..., 3) linear-light sRGB

mx.to_channels(h, s, l, weights=(0, 1, 0), *, gamut=None) 
# -> (..., 3) gamma-encoded RGB of the gamut
# -> (h, s, l); greys give h 0 and s 0

mx.from_srgb(srgb, weights=(0, 1, 0), clamp=True, *, gamut=None)
mx.from_linear(linear, weights=(0, 1, 0), clamp=True, *, gamut=None)
mx.from_channels(channels, weights=(0, 1, 0), clamp=True, *, gamut=None)

# the sRGB transfer function and its inverse
mx.decode(srgb), mx.encode(linear)
```

With `clamp=False`, s may exceed 1 for colours beyond what the weights reach. The S = 1 surface is built once per weight setting and gamut, in about 0.1 s, and then cached.


# The base space aLCh26

`mhsl.alch26` converts between colours and aLCh26 coordinates: lightness l (CAM16 J, 0–100), colourfulness c (CAM16 M) and hue h (the OKLab hue angle in degrees; OKLab is Björn Ottosson's perceptual colour space). aLCh26 has no gamut and no weights.

```python
from mhsl import alch26

# CIE XYZ, white Y = 1, D65
l, c, h = alch26.from_xyz(xyz)      
# NaN where no real colour has these coordinates
xyz = alch26.to_xyz(l, c, h)        
l, c, h = alch26.from_linear(rgb)
# unclipped: values outside 0–1 lie outside sRGB
rgb = alch26.to_linear(l, c, h)     
```


# Accuracy

The tests compare the package with reference values from the implementation mHSL was developed with (`tests/data/golden.npz`). It matches them to within 10⁻⁶ in s and h and 10⁻⁹ in l, except for s at the six corners of the gamut, which the package makes exact. Its sRGB output differs by at most 2 × 10⁻⁴, because the package inverts the sRGB matrix exactly, while the reference values used the rounded inverse from the sRGB standard (IEC 61966-2-1, of the International Electrotechnical Commission). With it, and with the hue of CAM16 solved to 10⁻¹⁰°, a round trip from sRGB to mHSL and back returns every colour the weights reach to within 2 × 10⁻¹¹. In Display P3, the package and the JavaScript module agree to within 2 × 10⁻⁴ in RGB and 10⁻⁴ in s. Run the tests with:

```bash
cd py && uv run --group dev pytest
```

The package also prints the [reference values](../reference-values.md) of the definition, for checking other implementations against: aLCh26 in both directions, and mHSL in both directions at each named weight setting. [tools/make-reference-values.py](./tools/make-reference-values.py) writes them, with `--check` fails if they are out of date, and the tests run that check:

```bash
uv run --project py python py/tools/make-reference-values.py
```
