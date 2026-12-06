# mHSL JavaScript module

The mHSL colour space (modulated HSL) and its base space aLCh26 (appearance LCh) as an ES module with no dependencies. Use either the single minified file [mhsl.min.js](./mhsl.min.js), or the source [mhsl.js](./mhsl.js) together with [mhsl-table.js](./mhsl-table.js), its gamut table, which has to sit next to it. Both give exactly the same results. s refers to the sRGB gamut by default. Other gamuts, such as Display P3, plug in as modules of their own (see [Gamuts](#gamuts)). For the default weights alone, [mhsl-chroma.js](./mhsl-chroma.js) does without the table (see [Chroma only, without the table](#chroma-only-without-the-table)). What the two spaces are and how they are built is in the [main README](../README.md) and in [colour-space.md](../colour-space.md). The ranges of h, s and l and the meaning of the weights are in [Coordinates and weights](../README.md#coordinates-and-weights).

- [Basic usage](#basic-usage)
- [Properties](#properties)
- [Changing the weights](#changing-the-weights)
- [Reach](#reach)
- [Gamuts](#gamuts)
- [Chroma only, without the table](#chroma-only-without-the-table)
- [Functions](#functions)
- [Types](#types)
- [Accuracy and tests](#accuracy-and-tests)


# Basic usage

```js
import mhsl from './mhsl.min.js';

let col = mhsl({ h: 238, s: 1, l: 50 }); 
col = mhsl({ h: 238, s: 1, l: 50 }, [1, 0, 0]);
// weights [hue, chroma, lightness] default to [0, 1, 0]

col.value;  // { h: 238, s: 1, l: 50 }
col.hex;    // '#3780a6'
col.rgb;    // { r: 55, g: 128, b: 166 }
col.srgb;   // { r: 0.216, g: 0.501, b: 0.652 }
col.linear; // { r: 0.038, g: 0.215, b: 0.383 }
col.alch;   // { l: 39.57, c: 30.92, h: 235.07 }

// change lightness
col = col.with({ l: 30 });

// the same colour if the new weights reach 
// it (reachable is true), otherwise the most 
// colourful one at its hue and lightness
col = col.reweight([1, 1, 0]);

// Supported input formats
col = mhsl('#0000ff');
col = mhsl('rgb(0, 0, 255)');
col = mhsl('hsl(240, 100%, 50%)'); // classic HSL
col = mhsl({ r: 0, g: 0, b: 255 });
col = mhsl([0, 0, 255]);

// fromSrgb is the only way in for 0–1 values.
col = mhsl.fromSrgb([1, 0, 1]);
col.reachable; // false if the weights can't reach the colour, see Reach below
```

For TypeScript and editor hints, copy [mhsl.d.ts](./mhsl.d.ts) next to it, and [mhsl-p3.d.ts](./mhsl-p3.d.ts) with the P3 module.

Most of the module's size is the gamut table: 1.06 MB, or about 0.17–0.18 MB when served compressed (gzip). The code itself is a few kilobytes. The table is smooth, so each value is stored as its difference from what its neighbours predict, which loses nothing. Loading the module, decoding included, takes about 13 ms in Node.js on an Apple M5 Max, slightly less than with the raw table before.


# Properties

`mhsl(input, weights, options)` makes a colour from mHSL coordinates `{ h, s, l }`, 8-bit RGB as `{ r, g, b }` or `[r, g, b]` with channels from 0 to 255, a hex code, or CSS (Cascading Style Sheets) `rgb()`, `hsl()` and `color()`. CSS `hsl()` is read as classic HSL, the way a browser reads it, not as mHSL. Gamma-encoded sRGB in 0–1 goes through `mhsl.fromSrgb()`. The weights are `[h, c, l]` (hue, chroma, lightness), each from 0 to 1, as in the Python package. `options.gamut` is the gamut whose edge s refers to, sRGB if left out (see [Gamuts](#gamuts)). Given a colour, `mhsl()` returns the same colour under new weights or in a new gamut. Every way in throws an error if the input can't be read.

```ts
mhsl(input: Hsl | Channels | number[] | string | Color, weights?: Weights, options?: Options): Color

// 8-bit RGB, 0–255
mhsl.fromRgb(rgb: Channels | number[], weights?: Weights, options?: Options): Color

// Gamma-encoded sRGB, 0–1
mhsl.fromSrgb(srgb: Channels | number[], weights?: Weights, options?: Options): Color

// Linear-light sRGB, 0–1
mhsl.fromLinear(linear: Channels | number[], weights?: Weights, options?: Options): Color

// '#rrggbb' or '#rgb', the # optional
mhsl.fromHex(hex: string, weights?: Weights, options?: Options): Color

// CSS rgb() with 0–255 channels, hsl() as classic HSL,
// color(srgb r g b) or color(display-p3 r g b) with the P3 gamut in the options
mhsl.fromCss(css: string, weights?: Weights, options?: Options): Color

// Gamma-encoded RGB of the gamut itself, 0–1
mhsl.fromChannels(channels: Channels | number[], weights?: Weights, options?: Options): Color
```

sRGB is the standard RGB (red, green, blue) colour space of most displays. A colour never changes once made. Each of its forms is worked out the first time it's read, and a colour made from RGB, sRGB or a hex code keeps those exact values, as long as its weights reach it (see [Reach](#reach)). `channels` and `css` give the colour in its own gamut; `srgb`, `linear`, `rgb` and `hex` are always sRGB. In the sRGB gamut, both describe the same values.

```ts
// mHSL coordinates under the colour's weights
color.value: Hsl

// The weights the coordinates refer to
color.weights: Weights

// The gamut whose edge s refers to: mhsl.srgb, or a gamut module such as mhsl-p3.js
color.gamut: Gamut

// Gamma-encoded RGB of the colour's gamut, 0–1, unrounded
color.channels: Channels

// CSS in the colour's gamut: '#rrggbb' for sRGB, 'color(display-p3 r g b)' for Display P3,
// also what the colour turns into as a string
color.css: string

// False if the colour lies outside sRGB, only possible in a wider gamut
color.inSrgb: boolean

// 8-bit sRGB, 0–255
color.rgb: Channels

// Gamma-encoded sRGB, 0–1, unrounded
color.srgb: Channels

// Linear-light sRGB, 0–1
color.linear: Channels

// '#rrggbb', sRGB
color.hex: string

// aLCh26 coordinates: lightness, colourfulness, hue
color.alch: Alch

// False if the input lay beyond what the weights reach in the gamut
color.reachable: boolean

// A new colour with some coordinates (or the weights, or the gamut) changed, e.g. color.with({ l: 30 })
color.with(changes: Partial<Hsl> & { weights?: Weights; gamut?: Gamut }): Color

// The same colour, expressed under other weights
color.reweight(weights: Weights): Color

// The same colour, expressed in another gamut
color.regamut(gamut: Gamut): Color
```

Any other key than `h`, `s`, `l`, `weights` and `gamut` in `with()` throws an error.


# Changing the weights

There are two ways to change a colour's weights, and they keep different things. `with({ weights })` keeps the coordinates, so the colour changes. `reweight(…)` keeps the colour, so s changes, while h and l stay the same:

```js
// default weights [0, 1, 0]
const col = mhsl({ h: 238, s: 0.5, l: 50 }); 
col.hex; // '#5a7c91'

// keep the coordinates
const a = col.with({ weights: [1, 0, 0] });    
a.value; // { h: 238, s: 0.5, l: 50 }
a.hex;   // '#617b8b', another colour

// keep the colour
const b = col.reweight([1, 0, 0]);             
b.value; // { h: 238, s: 0.611, l: 50 }
b.hex;   // '#5a7c91', the same colour
```

Use `with({ weights })` when the weights are a setting, as in a picker: the sliders stay where they are and the colour follows the new weights. Use `reweight()` when the colour is given, for example as a hex code, and you want its coordinates under other weights. `reweight()` keeps the colour only if the new weights reach it; if not, the colour moves (see [Reach](#reach)).


# Reach

The weights trade evenness for reach. How much each setting reaches, and why, is in [Weights and reach](../README.md#weights-and-reach) in the main README.

A colour is always what its coordinates and weights describe. If the weights can't reach the input, the colour moves to s = 1 at the same hue and lightness, the most colourful colour these weights allow there, and `reachable` is `false`:

```js
// pure blue, default weights [0, 1, 0]
const blue = mhsl('#0000ff'); 
blue.reachable; // true
blue.value;     // { h: 257.1, s: 1, l: 34.2 }
blue.hex;       // '#0000ff'

// even across hue and lightness
const even = blue.reweight([1, 0, 1]);   
even.reachable; // false: pure blue would need s = 2.97
even.value;     // { h: 257.1, s: 1, l: 34.2 }
even.hex;       // '#3d5078', a muted blue

// '#35466b', a darker version of it
even.with({ l: 30 }).hex;          
// '#3d5078', the move is not undone
even.reweight([0, 1, 0]).hex;      
```

To keep the original colour, keep the original object. With `{ clamp: false }`, the function `fromSrgb` shows how far out of reach a colour is: it returns s > 1 for such colours.


# Gamuts

s = 1 lies on the edge of a gamut, sRGB by default. Other gamuts come as modules of their own, so they cost nothing where they aren't used. [mhsl-p3.js](./mhsl-p3.js) holds Display P3, the wider gamut of many recent displays. Pass it in the options:

```js
import mhsl from './mhsl.js';
import p3 from './mhsl-p3.js';

const col = mhsl({ h: 30, s: 1, l: 60 }, [0, 1, 0], { gamut: p3 });
col.channels; // { r: 0.853, g: 0.42, b: 0 }, Display P3
col.css;      // 'color(display-p3 0.8532 0.42 0)'
col.inSrgb;   // false
col.hex;      // '#e06b00', brought into sRGB
```

The gamut only changes s. h and l mean the same in every gamut, and the weights work the same way, relative to the gamut's edge.

**Inputs.** Hex codes, 8-bit RGB, CSS `rgb()` and `hsl()`, `fromSrgb()` and `fromLinear()` are always read as sRGB, then expressed in the gamut. An sRGB colour keeps its h and l in P3 but has a lower s: pure sRGB red has s 1 in sRGB and 0.82 in P3. Values in the gamut itself go through `mhsl.fromChannels()` or CSS `color(display-p3 r g b)`.

**Outputs.** `channels` and `css` give the colour in its gamut; `srgb`, `linear`, `rgb` and `hex` are always sRGB. A colour outside sRGB is mapped into sRGB at the same hue and lightness, and `inSrgb` is `false`. Pure P3 red, `color(display-p3 1 0 0)`, becomes `#ff3025` this way, not `#ff0000`, which would shift its hue and lightness. Together the two give a CSS fallback for screens without P3:

```css
color: #ff3025;                 /* col.hex */
color: color(display-p3 1 0 0); /* col.css */
```

**Changing the gamut** works like [changing the weights](#changing-the-weights): `with({ gamut })` keeps the coordinates, `regamut()` keeps the colour.

```js
// sRGB, { h: 237.5, s: 0.82, l: 50.1 }
const col = mhsl('#3780a6'); 
// { h: 237.5, s: 0.674, l: 50.1 }, the same colour
col.regamut(p3).value;        
// '#0082b4', the same coordinates, another colour
col.with({ gamut: p3 }).hex;  
```

A colour that lies outside the new gamut, or beyond what the weights reach there, moves to s = 1 at the same hue and lightness, as in [Reach](#reach). The gamut always goes in the options: a bare `p3` as the third argument throws an error, so that the mistake doesn't silently fall back to sRGB.

**The P3 module.** [mhsl-p3.js](./mhsl-p3.js) is 1.39 MB, or about 0.21 MB served compressed (gzip), and its table is decoded the first time it's used, in about 15 ms. Its lightness grid is finer than the sRGB one above l 80 (steps of 0.05 instead of 0.5 up to 90): with the sRGB grid, colours near the edge between yellow and green came out just above s = 1. With the finer grid, every colour on the edges of the P3 cube below l 99 is reachable at the default weights. Its matrix is worked out from the Display P3 primaries and the white of the sRGB matrix, so that greys are the same in both gamuts. It differs from the matrix in the CSS specification by about 10⁻⁴.

**Other gamuts.** [tools/build-gamut.py](./tools/build-gamut.py) builds a gamut module from the gamut's primaries with the Python package, in about 15 s, together with the same table for the [Python package](../py/README.md#gamuts). It holds the primaries of sRGB and Display P3. The module assumes the sRGB transfer curve, which Display P3 shares; a gamut with another curve isn't supported yet.


# Chroma only, without the table

[mhsl-chroma.js](./mhsl-chroma.js) is mHSL with the weights fixed to (0, 1, 0), chroma only, in sRGB. It has no gamut table. When a colour is converted, it works out the few nodes of the table that the colour needs, the way the table was made, and keeps them in a small cache. At these weights it gives the same values as mhsl.js, and it matches the Python package more closely, because mhsl.js stores its table as 16-bit logarithms.

| | mhsl.js | mhsl-chroma.js |
|---|---|---|
| Weights | all | (0, 1, 0) only |
| Gamuts | sRGB, Display P3 | sRGB |
| Colour object | yes | no, functions only |
| Size, minified and compressed (gzip) | 169 kB | 5 kB |
| One colour, at random | about 1 µs | about 50 µs |
| Neighbouring colours, e.g. a gradient | about 1 µs | about 2 µs |

The times were measured in Node.js on one machine. mhsl.js suits colour pickers and palettes, which convert many colours. mhsl-chroma.js suits places where size matters and colours are converted one at a time.

```js
import { fromSrgb, toSrgb, toHex } from './mhsl-chroma.js';

fromSrgb([0.2, 0.4, 0.6]);              // { h: 251.25, s: 0.75, l: 41.72 }
toHex(toSrgb({ h: 30, s: 1, l: 60 }));  // '#e06b00'
```

It has `toLinear()`, `toSrgb()`, `fromLinear()` and `fromSrgb()` without the weights, the aLCh26 functions, `decode()`, `encode()`, `toHex()`, `to8bit()`, and `gamutEdge(ell, theta)`, the sRGB gamut edge at an aLCh26 lightness and OKLab hue. Passing weights throws an error. A minified build is in [mhsl-chroma.min.js](./mhsl-chroma.min.js), and its types are in [mhsl-chroma.d.ts](./mhsl-chroma.d.ts). The same for shaders is [mhsl-chroma.glsl](../glsl/README.md#chroma-only-without-tables).


# Functions

The colour object is built on these functions. They work on plain numbers and arrays, which makes them the faster choice for many colours at once, for example a whole plane pixel by pixel: about 0.8 µs per colour into sRGB and 0.3 µs back, in Node 24 on an Apple M5 Max (into Display P3 as well; from Display P3 coordinates into sRGB about 2 µs on average, since colours outside sRGB need the fit described in [Gamuts](#gamuts)). The S = 1 surface is worked out for each weight setting, one lightness at a time when first needed, and then cached. A hue–saturation plane at one lightness needs only two lightnesses, which take under 2 ms, or about 17 ms with both hue and lightness weight. All 541 lightnesses take 5–13 ms without hue weight or with full hue weight and about 0.1 s in between. So a picker can follow a weights slider: a 256 × 256 hue–saturation plane with new weights takes about 50–70 ms, a hue–lightness field about 0.1 s. Import them by name.

```js
import { toSrgb, fromSrgb } from './mhsl.js';
```

**Converting**

`toSrgb`, `toLinear`, `fromSrgb` and `fromLinear` always work in sRGB values; `options.gamut` only decides what s refers to. `toChannels` and `fromChannels` work in the values of the gamut itself.

```ts
// mHSL to gamma-encoded sRGB
toSrgb(coords: Hsl, weights?: Weights, options?: Options): Rgb

// Gamma-encoded sRGB to mHSL. Greys come back with h 0 and s 0.
// With { clamp: false }, s may exceed 1 for colours beyond what the weights reach.
fromSrgb(srgb: Rgb, weights?: Weights, options?: Options & { clamp?: boolean }): Hsl

// mHSL to linear-light sRGB
toLinear(coords: Hsl, weights?: Weights, options?: Options): Rgb

// Linear-light sRGB to mHSL
fromLinear(linear: Rgb, weights?: Weights, options?: Options & { clamp?: boolean }): Hsl

// mHSL to gamma-encoded RGB of the gamut
toChannels(coords: Hsl, weights?: Weights, options?: Options): Rgb

// Gamma-encoded RGB of the gamut to mHSL
fromChannels(channels: Rgb, weights?: Weights, options?: Options & { clamp?: boolean }): Hsl
```

**The base space aLCh26**

Lightness l (CAM16 J, 0–100; CAM16: colour appearance model 2016), colourfulness c (CAM16 M) and hue h (the OKLab hue angle in degrees; OKLab is Björn Ottosson's perceptual colour space). aLCh26 has no gamut and no weights.

```ts
// CIE XYZ, white Y = 1, D65
alchFromXyz(xyz: Rgb): Alch

// NaN where no real colour has these coordinates
alchToXyz(alch: Alch): Rgb

alchFromLinear(linear: Rgb): Alch

// Unclipped: values outside 0–1 lie outside sRGB
alchToLinear(alch: Alch): Rgb
```

**Weights, transfer function, formatting and parsing**

```ts
// Normalised weights; throws if a weight is outside 0–1
normaliseWeights(weights?: Weights): Weights

// One sRGB channel, gamma-encoded to linear light
decode(c: number): number

// One channel, linear light to gamma-encoded. Clamps to 0–1.
encode(c: number): number

// '#rrggbb'
toHex(srgb: Rgb): string

// 8-bit channels, 0–255 integers
to8bit(srgb: Rgb): Rgb

// Reads #rgb, #rrggbb (the # optional), rgb(r, g, b) with 0–255 channels,
// and CSS hsl() as classic HSL. Returns null if it can't.
parseSrgb(text: string): Rgb | null
```


# Types

The signatures above use these names. They're the same as in [mhsl.d.ts](./mhsl.d.ts).

```ts
// h 0–360, s 0–1, l 0–100
type Hsl = { h: number; s: number; l: number };        
// hue, chroma, lightness, each 0–1
type Weights = [h: number, c: number, l: number];      
// aLCh26
type Alch = { l: number; c: number; h: number };       
// sRGB, linear light or RGB of a gamut, 0–1
type Rgb = [r: number, g: number, b: number];          
type Channels = { r: number; g: number; b: number };
// the gamut s refers to, sRGB if left out
type Options = { gamut?: Gamut };                       
// mhsl.srgb, or a module such as mhsl-p3.js
type Gamut = { name: string; rgbToXyz: number[][]; … }; 
```


# Accuracy and tests

The module matches the Python package in [py/](../py/README.md) to within 10⁻³ in s and 5 × 10⁻⁴ in sRGB. A round trip from sRGB to mHSL and back returns every colour the weights reach to within 2 × 10⁻¹¹. The gamut table is stored as 16-bit logarithms, with a relative error of at most 6 × 10⁻⁵, and encoded losslessly as differences from their neighbours. [tools/build-table.py](./tools/build-table.py) writes the table from the Python package's data, [tools/build-gamut.py](./tools/build-gamut.py) writes gamut modules such as [mhsl-p3.js](./mhsl-p3.js), and [tools/make-golden.py](./tools/make-golden.py) writes the reference values the tests compare against. mhsl-chroma.js matches the Python package to within 10⁻⁵ in s. Over 100'000 colours it differs by at most 3 × 10⁻⁶. `npm test` first rebuilds `mhsl.min.js` and `mhsl-chroma.min.js` with [esbuild](https://esbuild.github.io/) (`npm run build`), then runs the tests on all of them. Run them with:

```bash
cd js && npm install && npm test
```
