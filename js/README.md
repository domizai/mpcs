# mHSL JavaScript module

The mHSL colour space (modulated HSL) and its base space aLCh26 (appearance LCh) as an ES module with no dependencies. Use either the single minified file [mhsl.min.js](./mhsl.min.js), or the source [mhsl.js](./mhsl.js) together with [mhsl-table.js](./mhsl-table.js), its gamut table, which has to sit next to it. Both give exactly the same results. What the two spaces are and how they are built is in the [main README](../README.md) and in [colour-space.md](../colour-space.md). The ranges of h, s and l and the meaning of the weights are in [Coordinates and weights](../README.md#coordinates-and-weights).

Some examples:

```js
import mhsl from './mhsl.min.js';   // or './mhsl.js'

let col = mhsl({ h: 238, s: 1, l: 50 });               // weights [hue, chroma, lightness] default to [0, 1, 0]
col = mhsl({ h: 238, s: 1, l: 50 }, [1, 0, 0]);
col.value;   // { h: 238, s: 1, l: 50 }
col.hex;     // '#3780a6'
col.rgb;     // { r: 55, g: 128, b: 166 }
col.srgb;    // { r: 0.216, g: 0.501, b: 0.652 }
col.linear;  // { r: 0.038, g: 0.215, b: 0.383 }
col.alch;    // { l: 39.57, c: 30.92, h: 235.07 }, the aLCh26 coordinates

// change lightness
col = col.with({ l: 30 });

// the same colour if the new weights reach it (reachable is true),
// otherwise the most colourful one they reach at its hue and lightness
col = col.reweight([1, 1, 0]);

// Supported input formats
col = mhsl('#0000ff');
col = mhsl('rgb(0, 0, 255)');
col = mhsl('hsl(240, 100%, 50%)');   // read as classic HSL, the way a browser reads it
col = mhsl({ r: 0, g: 0, b: 255 });
col = mhsl([0, 0, 255]);

// fromSrgb is the only way in for 0–1 values.
col = mhsl.fromSrgb([1, 0, 1]);
col.reachable;   // false if the weights can't reach the colour, see Reach below
```

For TypeScript and editor hints, copy [mhsl.d.ts](./mhsl.d.ts) next to it.

Most of the module's size is the gamut table: 1.06 MB, or about 0.17–0.18 MB when served compressed (gzip). The code itself is a few kilobytes. The table is smooth, so each value is stored as its difference from what its neighbours predict, which loses nothing. Loading the module, decoding included, takes about 13 ms in Node.js on an Apple M5 Max, slightly less than with the raw table before.


# Properties

`mhsl(input, weights)` makes a colour from mHSL coordinates `{ h, s, l }`, 8-bit RGB as `{ r, g, b }` or `[r, g, b]` with channels from 0 to 255, a hex code, or CSS `rgb()` and `hsl()`. CSS `hsl()` is read as classic HSL, the way a browser reads it, not as mHSL. Gamma-encoded sRGB in 0–1 goes through `mhsl.fromSrgb()`. The weights are `[h, c, l]` (hue, chroma, lightness), each from 0 to 1, as in the Python package. Every way in throws an error if the input can't be read.

```ts
mhsl(input: Hsl | Channels | number[] | string, weights?: Weights): Color

// 8-bit RGB, 0–255
mhsl.fromRgb(rgb: Channels | number[], weights?: Weights): Color

// Gamma-encoded sRGB, 0–1
mhsl.fromSrgb(srgb: Channels | number[], weights?: Weights): Color

// Linear-light sRGB, 0–1
mhsl.fromLinear(linear: Channels | number[], weights?: Weights): Color

// '#rrggbb' or '#rgb', the # optional
mhsl.fromHex(hex: string, weights?: Weights): Color

// CSS rgb() with 0–255 channels, or hsl() as classic HSL
mhsl.fromCss(css: string, weights?: Weights): Color
```

sRGB is the standard RGB (red, green, blue) colour space of most displays. A colour never changes once made. Each of its forms is worked out the first time it's read, and a colour made from RGB, sRGB or a hex code keeps those exact values, as long as its weights reach it (see [Reach](#reach)). The default weights [0, 1, 0] reach every sRGB colour.

```ts
// mHSL coordinates under the colour's weights
color.value: Hsl

// The weights the coordinates refer to
color.weights: Weights

// 8-bit RGB, 0–255
color.rgb: Channels

// Gamma-encoded sRGB, 0–1, unrounded
color.srgb: Channels

// Linear-light sRGB, 0–1
color.linear: Channels

// '#rrggbb', also what the colour turns into as a string
color.hex: string

// aLCh26 coordinates: lightness, colourfulness, hue
color.alch: Alch

// False if the input lay beyond what the weights reach
color.reachable: boolean

// A new colour with some coordinates (or the weights) changed, e.g. color.with({ l: 30 })
color.with(changes: Partial<Hsl> & { weights?: Weights }): Color

// The same colour, expressed under other weights
color.reweight(weights: Weights): Color
```

Any other key than `h`, `s`, `l` and `weights` in `with()` throws an error.


# Changing the weights

There are two ways to change a colour's weights, and they keep different things. `with({ weights })` keeps the coordinates, so the colour changes. `reweight(…)` keeps the colour, so s changes, while h and l stay the same:

```js
const col = mhsl({ h: 238, s: 0.5, l: 50 });   // default weights [0, 1, 0]
col.hex;     // '#5a7c91'

const a = col.with({ weights: [1, 0, 0] });    // keep the coordinates
a.value;     // { h: 238, s: 0.5, l: 50 }
a.hex;       // '#617b8b', another colour

const b = col.reweight([1, 0, 0]);             // keep the colour
b.value;     // { h: 238, s: 0.611, l: 50 }
b.hex;       // '#5a7c91', the same colour
```

Use `with({ weights })` when the weights are a setting, as in a picker: the sliders stay where they are and the colour follows the new weights. Use `reweight()` when the colour is given, for example as a hex code, and you want its coordinates under other weights. `reweight()` keeps the colour only if the new weights reach it; if not, the colour moves (see [Reach](#reach)).


# Reach

The weights trade evenness for reach: the more even saturation is kept, the less of sRGB lies within s ≤ 1. At the default [0, 1, 0] every sRGB colour is reachable; at [1, 0, 1], only about 11 % are, mostly greys, pastels and muted colours.

A colour is always what its coordinates and weights describe. If the weights can't reach the input, the colour moves to s = 1 at the same hue and lightness, the most colourful colour these weights allow there, and `reachable` is `false`:

```js
const blue = mhsl('#0000ff');        // pure blue, default weights [0, 1, 0]
blue.reachable;   // true
blue.value;       // { h: 257.1, s: 1, l: 34.2 }
blue.hex;         // '#0000ff'

const even = blue.reweight([1, 0, 1]);   // even across hue and lightness
even.reachable;   // false: pure blue would need s = 2.97
even.value;       // { h: 257.1, s: 1, l: 34.2 }
even.hex;         // '#3d5078', a muted blue

even.with({ l: 30 }).hex;          // '#35466b', a darker version of it
even.reweight([0, 1, 0]).hex;      // '#3d5078', the move is not undone
```

To keep the original colour, keep the original object. With `{ clamp: false }`, the function `fromSrgb` shows how far out of reach a colour is: it returns s > 1 for such colours.


# Functions

The colour object is built on these functions. They work on plain numbers and arrays, which makes them the faster choice for many colours at once, for example a whole plane pixel by pixel: about 0.8 µs per colour into sRGB and 0.3 µs back, in Node 24 on an Apple M5 Max. The S = 1 surface is worked out for each weight setting, one lightness at a time when first needed, and then cached. A hue–saturation plane at one lightness needs only two lightnesses, which take under 2 ms, or about 17 ms with both hue and lightness weight. All 541 lightnesses take 5–13 ms without hue weight or with full hue weight and about 0.1 s in between. So a picker can follow a weights slider: a 256 × 256 hue–saturation plane with new weights takes about 50–70 ms, a hue–lightness field about 0.1 s. Import them by name.

```js
import { toSrgb, fromSrgb } from './mhsl.js';
```

**Converting**

```ts
// mHSL to gamma-encoded sRGB
toSrgb(coords: Hsl, weights?: Weights): Rgb

// Gamma-encoded sRGB to mHSL. Greys come back with h 0 and s 0.
// With { clamp: false }, s may exceed 1 for colours beyond what the weights reach.
fromSrgb(srgb: Rgb, weights?: Weights, options?: { clamp?: boolean }): Hsl

// mHSL to linear-light sRGB
toLinear(coords: Hsl, weights?: Weights): Rgb

// Linear-light sRGB to mHSL
fromLinear(linear: Rgb, weights?: Weights, options?: { clamp?: boolean }): Hsl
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
type Hsl = { h: number; s: number; l: number };              // h 0–360, s 0–1, l 0–100
type Weights = [h: number, c: number, l: number];            // hue, chroma, lightness, each 0–1
type Alch = { l: number; c: number; h: number };             // aLCh26
type Rgb = [r: number, g: number, b: number];                // sRGB or linear light, 0–1
type Channels = { r: number; g: number; b: number };
```


# Accuracy and tests

The module matches the Python package in [py/](../py/README.md) to within 10⁻³ in s and 5 × 10⁻⁴ in sRGB. A round trip from sRGB to mHSL and back returns every colour the weights reach to within 2 × 10⁻¹¹. The gamut table is stored as 16-bit logarithms, with a relative error of at most 6 × 10⁻⁵, and encoded losslessly as differences from their neighbours. [tools/build-table.py](./tools/build-table.py) writes the table from the Python package's data, and [tools/make-golden.py](./tools/make-golden.py) writes the reference values the tests compare against. `npm test` first rebuilds `mhsl.min.js` with [esbuild](https://esbuild.github.io/) (`npm run build`), then runs the tests on both files. Run them with:

```bash
cd js && npm install && npm test
```
