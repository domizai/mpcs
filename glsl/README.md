# mHSL in GLSL

[mhsl.glsl](./mhsl.glsl) is the mHSL colour space (modulated HSL) and its base space aLCh26 (appearance LCh) for shaders in GLSL (OpenGL Shading Language). It is written for GLSL ES 3.00 (WebGL2) and desktop GLSL 1.30 and later. It needs `highp` floats. On Shadertoy, paste it into the Common tab. [mhsl-p3.glsl](./mhsl-p3.glsl) is the same for Display P3, the wider gamut of many recent displays, with the same functions, so swapping the file swaps the gamut (see [Gamuts](#gamuts)). What the two spaces are is in the [main README](../README.md) and in [colour-space.md](../colour-space.md). The ranges of h, s and l and the meaning of the weights are in [Coordinates and weights](../README.md#coordinates-and-weights). For the default weights alone, [mhsl-chroma.glsl](./mhsl-chroma.glsl) does without tables (see [Chroma only, without tables](#chroma-only-without-tables)).

Try it on [Shadertoy](https://www.shadertoy.com/view/fffcW2).

```glsl
// h, s, l
vec3 hsl = vec3(uv.x * 360.0, uv.y, 60.0); 

// weights (hue, chroma, lightness) default to (0, 1, 0)
vec3 srgb = mhslToSrgb(hsl); 

// a disc at fixed l
vec3 even = mhslToSrgb(hsl, vec3(1.0, 1.0, 0.0)); 

// the same in mhsl.glsl, Display P3 in mhsl-p3.glsl
vec3 rgb = mhslToChannels(hsl); 
```

# Functions

Coordinates are a `vec3(h, s, l)`, the same as `{ h, s, l }` in the JavaScript module: h in degrees, s from 0 to 1, l from 0 to 100. RGB is a `vec3` with channels from 0 to 1. The weights are a `vec3(hue, chroma, lightness)`, each from 0 to 1. Leave them out for the default (0, 1, 0). A `uniform vec3` works too, for switching the weights at runtime.

```glsl
// Gamma-encoded RGB of the file's gamut, the colour to show: sRGB in mhsl.glsl, Display P3 in mhsl-p3.glsl
vec3 mhslToChannels(vec3 hsl, vec3 weights)
vec3 mhslFromChannels(vec3 rgb, vec3 weights)

// Only in mhsl.glsl: gamma-encoded sRGB (the same as the channels there)
vec3 mhslToSrgb(vec3 hsl, vec3 weights)
vec3 mhslFromSrgb(vec3 rgb, vec3 weights)

// Only in mhsl.glsl: linear-light sRGB, for blending and lighting
vec3 mhslToLinear(vec3 hsl, vec3 weights)
vec3 mhslFromLinear(vec3 rgb, vec3 weights)
```

sRGB is the standard RGB (red, green, blue) colour space of most displays. Greys come back from `mhslFromSrgb` and `mhslFromChannels` with h 0 and s 0. For a colour beyond what the weights reach, s comes back as 1.

The building blocks are available as well. aLCh26 coordinates are a `vec3(l, c, h)`: lightness (CAM16 J; CAM16: colour appearance model 2016), colourfulness (CAM16 M) and the OKLab hue angle in degrees (OKLab is Björn Ottosson's perceptual colour space).

```glsl
// sRGB transfer function
vec3 mhslDecode(vec3 srgb)
vec3 mhslEncode(vec3 linear)

// aLCh26 from and to CIE XYZ (white Y = 1, D65) and linear-light sRGB, in both files
vec3 mhslAlchFromXyz(vec3 xyz)
vec3 mhslAlchToXyz(vec3 lch)
vec3 mhslAlchFromLinear(vec3 rgb)
vec3 mhslAlchToLinear(vec3 lch)     // unclipped: values outside 0–1 lie outside sRGB

// colourfulness at s = 1, at OKLab hue theta and aLCh26 lightness ell
float mhslC1(float theta, float ell, vec3 weights)
```

# Gamuts

s = 1 lies on the edge of the file's gamut: sRGB in mhsl.glsl, Display P3 in mhsl-p3.glsl. h and l mean the same in both, and the weights work the same way, relative to the gamut's edge. Both files have the same functions under the same names, so code written with `mhslToChannels` and `mhslFromChannels` works with either, and swapping the file swaps the gamut. One shader can't include both, since the names would collide.

`mhslToSrgb`, `mhslFromSrgb`, `mhslToLinear` and `mhslFromLinear` are only in mhsl.glsl. mhsl-p3.glsl leaves them out, so that code written for sRGB fails to compile with it, with a clear error, instead of showing Display P3 values as sRGB. For linear light in Display P3, for blending and lighting, decode the channels: `mhslDecode(mhslToChannels(hsl))`. The one extra `pow` per pixel is small next to inverting CAM16.

The values only look right where the output is set up for Display P3, for example in WebGL with `gl.drawingBufferColorSpace = 'display-p3'` where the browser supports it. Otherwise the browser shows them as sRGB, and colours look less saturated than they should. The two files are the same apart from their tables and constants: mhsl-p3.glsl is written from mhsl.glsl by [tools/build-tables.py](./tools/build-tables.py). The matrix, the finer lightness grid above l 80 and the matching of the libraries are those of the [JavaScript module](../js/README.md#gamuts). Display P3 has no stretch where rays of constant hue leave the gamut and come back in, so the special handling near the blue primary that sRGB needs never applies there.


# Weights

The shader follows the libraries for every weight setting whose hue strength, H / max(H + C, L), is 0, ½ or 1. That covers all settings named in [Choosing the weights](../README.md#choosing-the-weights) and every setting without hue weight, such as (0, 1, 0.3). Between these strengths it blends the two neighbouring S = 1 surfaces in log colourfulness. So s = 1 changes continuously as the weights move, as in the libraries. Hue still follows the Munsell circle and lightness stays exact, but s = 1 can differ from the libraries' by up to about 8 ΔE × 100 (about 2 is just noticeable), mostly between hue strength 0 and ½.

The reason is the size of the tables. The S = 1 surface at hue strength ½ or 1 comes from the gamut table, smoothed across all hues. Working that out takes the whole table, so the shader reads it from a table made in advance for each of the two strengths. A table for every strength would be far too large for a shader.

# Two modes

The libraries read the gamut edge from a table and interpolate it. The shader has no room for that table, so it works out the edge itself, in one of two ways:

- **Fast** (the default): once per colour, exactly at its hue and lightness.
- **Matching the libraries**: at the six surrounding nodes of the libraries' table, read the way the libraries read it. Choose it with `#define MHSL_MATCH_LIBRARIES 1` before the file. Where s = 1 is the gamut edge, as at the default weights (0, 1, 0), it takes about three times as long.

Where s = 1 lies inside the gamut the two give nearly the same colours. On the gamut edge they differ more, but still far less than anyone can see (see the table below). In sRGB, near the blue primary, where rays of constant hue leave sRGB and come back in, the fast mode also reads the edge from the table's nodes, because there the edge between two nodes can lie on either stretch. It does the same next to the six corners of the gamut, to make them exact as the libraries do.

# Size and speed

The libraries' gamut table, 1'440 × 541 values, is far too large for a shader. The shader needs only small tables:

- **Small tables at full precision:** the hue knots and the two tables over lightness, 224 `vec4`, four values to a `vec4`.
- **The two large tables in 16-bit floats:** the envelope at hue strength ½ and the lightness band, 1'109 `uvec4`, eight values to a `uvec4`, read with `unpackHalf2x16`.

No array holds more than 569 elements, since some mobile GPUs (graphics processing units) reject arrays of more than about 4'096. Each file is about 109 KB; the tables of Display P3 have the same sizes.

The shader is heavier than a closed formula. Most of the work is inverting CAM16, which takes a few steps per colour to find the hue, and more where the shader has to find the gamut edge. Per pixel of a picker plane:

| CAM16 inversions per pixel | Weighted settings | (0, 1, 0) |
|---|---:|---:|
| Fast | 5–7 | 20–22 |
| Matching the libraries | 16–17 | 71–72 |

The weighted settings need fewer because their s = 1 mostly lies inside the gamut, and one check there replaces the search for the edge.

Compiling takes longer on phones. On the Android phone tested, the browser compiled the shader for the GPU only at its first draw, so the page waited that long before anything showed. Afterwards the browser keeps the compiled shader, and the same shader loads at once the next time.

| First compile | Apple M5 Max | Samsung Xclipse 940 (Android) |
|---|---:|---:|
| `mhslToSrgb` | 0.3 s | 0.6 s |
| `mhslFromSrgb` | 0.3 s | 0.6 s |
| both in one shader | 0.5 s | 1.5 s |

On the Samsung phone, compile time grew with the size of each table times the number of places in the code that read it. The driver seems to copy a constant array for every place that reads it with a computed index. So mhsl.glsl:

- reads each table from a single place, inside a loop
- makes the length of those short loops known only at runtime, since the compiler would otherwise unroll them into as many places again
- keeps the two large tables in 16-bit floats

Before these changes, mhslToSrgb took about 13 s to compile on the Samsung phone. Use only the functions you need, since each further call of mhslToSrgb or mhslFromSrgb adds to the compile time.

# Accuracy and tests

Compared with [mhsl.js](../js/mhsl.js) on a grid of 41'580 coordinates and 5'832 sRGB colours per weight setting. ΔE is the colour difference in OKLab, times 100; about 2 is just noticeable.

| Weights | Mode | mHSL to sRGB, largest difference | ΔE × 100 | sRGB to mHSL, largest Δs |
|---|---|---:|---:|---:|
| (1, 0, 0), (1, 0, 1) | both | 0.02/255 | 0.00 | 0.001 |
| (1, 1, 1) | both | 0.31/255 | 0.07 | 0.004 |
| (1, 1, 0) | both | 1.10/255 | 0.10 | 0.006 |
| (0, 1, 0) | fast | 12.6/255 | 0.57 | 0.029 |
| (0, 0, 1), (0, 1, 1) | fast | 3.2/255 | 0.33 | 0.021 |
| (0, 1, 0), (0, 0, 1), (0, 1, 1) | matching | 0.07/255 | 0.00 | 0.0002 |

mhsl-p3.glsl, compared with mhsl.js and [mhsl-p3.js](../js/mhsl-p3.js) on the same grids in Display P3 values, gives differences of the same size: at (0, 1, 0) in the fast mode 8.6/255, ΔE × 100 0.52 and Δs 0.032; when matching 0.06/255; at (1, 1, 0) 1.2–1.4/255 and ΔE × 100 0.10. Its round trip stays within 0.35/255 in the fast mode and 0.04/255 when matching. ΔE here goes through the XYZ of the Display P3 values.

l agrees to 5 × 10⁻⁵ and h to 0.001° throughout. A round trip from sRGB to mHSL and back, all in the shader, returns every colour the weights reach to within 0.82/255 in the fast mode and 0.06/255 when matching. The largest differences in the fast mode are colours on the gamut edge with one channel near 0, where the sRGB curve turns a tiny difference in light into several 8-bit steps. The difference at (1, 1, 0) and (1, 1, 1) comes from the table of the surface at hue strength ½. Across hue it's smooth, and 45 steps of 8° are enough. Across lightness it has kinks, and its 101 lightness steps blur it by up to 0.8 %. The Samsung Xclipse 940 gives the same results as the Apple M5 Max, to the second decimal.

To check it on your GPU, serve the repository root over HTTP and open [/glsl/test/](./test/index.html), or `/glsl/test/?gamut=p3` for mhsl-p3.glsl. It tests both modes, checks that s = 1 changes smoothly as the hue strength sweeps from 0 to 1 (the shader's largest step between neighbouring settings has to stay within 1.5 times the libraries'), and also times a 1024 × 1024 plane for each weight setting, on the GPU where the browser allows timer queries. Treat those times as a rough guide: on the Mac they weren't consistent between plane sizes. If the page fails, it says at which step and keeps the results up to that point. For example, from the repository root:

```bash
python3 -m http.server 8765
```

The tables come from the Python package in [py/](../py/README.md). [tools/build-tables.py](./tools/build-tables.py) writes them into mhsl.glsl, writes mhsl-p3.glsl from mhsl.glsl with the tables of Display P3, and with `--check` fails if either is out of date. mhsl.glsl is the file to edit; mhsl-p3.glsl isn't edited by hand:

```bash
uv run --project py python glsl/tools/build-tables.py --check
```

# Chroma only, without tables

[mhsl-chroma.glsl](./mhsl-chroma.glsl) is mHSL with the weights fixed to (0, 1, 0), chroma only, in sRGB. It is the shader counterpart of [mhsl-chroma.js](../js/README.md#chroma-only-without-the-table). Apart from the 40 hue knots and a few constants it has no tables. For each colour it works out the gamut edge at the six surrounding nodes of the libraries' table and reads them as the libraries do, like mhsl.glsl when it matches the libraries. It needs GLSL ES 3.00 (WebGL2) and `highp` floats.

```glsl
vec3 mhslToSrgb(vec3 hsl)       // gamma-encoded sRGB, 0–1
vec3 mhslFromSrgb(vec3 rgb)
vec3 mhslToLinear(vec3 hsl)     // linear-light sRGB, 0–1
vec3 mhslFromLinear(vec3 rgb)
```

These have the same names as in mhsl.glsl, without the weights, so a shader at the default weights can swap one file for the other. One shader can't include both.

| | mhsl.glsl | mhsl-chroma.glsl |
|---|---|---|
| Weights | all | (0, 1, 0) only |
| Gamuts | sRGB, Display P3 (mhsl-p3.glsl) | sRGB |
| aLCh26 functions | yes | no |
| Size, comments included | 109 KB | 33 KB |
| 1024 × 1024 plane at s = 1, Apple M5 Max | 1.1 ms fast, 3.7–4.3 ms matching | 4.2–4.3 ms |

The times are the GPU's own, the median of nine draws, after the first draw. The first draw of each shader took longer.

It is written in the shader dialect of [color-space](https://github.com/colorjs/color-space) (described in its gl/index.js): scalar maths only, no ternaries, no uniforms and loops of fixed length. The part between `BEGIN CHUNK` and `END CHUNK` is a color-space chunk for mHSL, with `lrgb_mhsl` and `mhsl_lrgb` as its edges to linear-light sRGB. The four helpers above it (`cbrt_`, `spow_`, `atan2_` and `mod_`) are color-space's own, which its composer adds by itself, so they stay out of the chunk. The four functions listed above come after the chunk, for use without color-space.

In double precision, evaluated as JavaScript, it gives the values of mhsl-chroma.js: s to within 10⁻⁶, h and l to within 10⁻⁹. Against the Python package, s differs by at most 10⁻⁶ on 106'033 colours, as with mhsl-chroma.js. Next to white, mHSL to sRGB differs from both by up to about 2 × 10⁻⁴: no colour that weak has exactly the hue asked for, and each implementation stops looking for it somewhere else. In single precision, which it detects, the shader stops the search for the hue at 0.001° and for the gamut edge at 10⁻⁵, about as fine as the floats resolve. On an Apple M5 Max it differs from mhsl-chroma.js by:

| Test | Largest difference |
|---|---:|
| mHSL to sRGB, 41'580 coordinates | 0.02/255, ΔE × 100 0.001 |
| sRGB to mHSL, 5'832 colours | s 3 × 10⁻⁴, l 4 × 10⁻⁵, h 0.001° |
| Round trip in the shader | 0.03/255 |
| The six corners at s = 1 | 0.02/255 |

`npm test` in js/ runs the shader as JavaScript against mhsl-chroma.js and the Python package, and checks that the chunk keeps to color-space's dialect ([chroma-glsl.test.js](../js/test/chroma-glsl.test.js)). To check it on your GPU, serve the repository root as above and open [/glsl/test/chroma.html](./test/chroma.html). It also times the plane against mhsl.glsl. The constants come from mhsl-chroma.js. [tools/build-chroma.mjs](./tools/build-chroma.mjs) writes them into mhsl-chroma.glsl, and with `--check` fails if they are out of date:

```bash
node glsl/tools/build-chroma.mjs --check
```
