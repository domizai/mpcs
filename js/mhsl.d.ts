// Type definitions for mhsl.js 0.1.0

/** mHSL coordinates: h hue in degrees (0–360, Munsell-spaced), s saturation (0–1), l lightness (0–100). */
export type Hsl = { h: number; s: number; l: number };

/** Weights [hue, chroma, lightness], each 0–1; only their ratios matter. Default [0, 1, 0]. */
export type Weights = [h: number, c: number, l: number];

/** aLCh26 coordinates: l lightness (CAM16 J, 0–100), c colourfulness (CAM16 M), h OKLab hue in degrees. */
export type Alch = { l: number; c: number; h: number };

/** sRGB or linear light, 0–1. */
export type Rgb = [r: number, g: number, b: number];
export type Channels = { r: number; g: number; b: number };

export interface Color {
  /** mHSL coordinates under the colour's weights. */
  readonly value: Hsl;
  /** The weights the coordinates refer to, as given. */
  readonly weights: Weights;
  /** 8-bit sRGB, 0–255. */
  readonly rgb: Channels;
  /** Gamma-encoded sRGB, 0–1, unrounded. */
  readonly srgb: Channels;
  /** Linear-light sRGB, 0–1. */
  readonly linear: Channels;
  /** '#rrggbb', also what the colour turns into as a string. */
  readonly hex: string;
  /** aLCh26 coordinates. */
  readonly alch: Alch;
  /** False if the input lay beyond what the weights reach; the colour was then moved to s = 1 at the same h and l. */
  readonly reachable: boolean;
  /** A new colour with some coordinates (or the weights) changed, e.g. color.with({ l: 30 }). New weights keep
   *  the coordinates, so the colour changes; reweight() keeps the colour instead. */
  with(changes: Partial<Hsl> & { weights?: Weights }): Color;
  /** The same colour under other weights; moved to s = 1 if they can't reach it. */
  reweight(weights: Weights): Color;
  toString(): string;
}

export type ColorInput = Hsl | Channels | number[] | string | Color;

declare function mhsl(input: ColorInput, weights?: Weights): Color;
declare namespace mhsl {
  /** Gamma-encoded sRGB, 0–1, kept exactly if the weights reach it. */
  function fromSrgb(srgb: Rgb | Channels, weights?: Weights): Color;
  /** 8-bit sRGB, 0–255. */
  function fromRgb(rgb: Rgb | Channels, weights?: Weights): Color;
  /** '#rrggbb' or '#rgb', the # optional. */
  function fromHex(hex: string, weights?: Weights): Color;
  /** CSS rgb() with 0–255 channels, or hsl() as classic HSL. */
  function fromCss(css: string, weights?: Weights): Color;
  /** Linear-light sRGB, 0–1. */
  function fromLinear(linear: Rgb | Channels, weights?: Weights): Color;
}
export default mhsl;

/** mHSL to gamma-encoded sRGB. */
export function toSrgb(coords: Hsl, weights?: Weights): Rgb;
/** Gamma-encoded sRGB to mHSL. Greys come back with h 0 and s 0. */
export function fromSrgb(srgb: Rgb, weights?: Weights, options?: { clamp?: boolean }): Hsl;
/** mHSL to linear-light sRGB. */
export function toLinear(coords: Hsl, weights?: Weights): Rgb;
/** Linear-light sRGB to mHSL. */
export function fromLinear(linear: Rgb, weights?: Weights, options?: { clamp?: boolean }): Hsl;

/** CIE XYZ (white Y = 1, D65) to aLCh26. */
export function alchFromXyz(xyz: Rgb): Alch;
/** aLCh26 to CIE XYZ; NaN where no real colour has these coordinates. */
export function alchToXyz(alch: Alch): Rgb;
/** Linear-light sRGB to aLCh26. */
export function alchFromLinear(linear: Rgb): Alch;
/** aLCh26 to linear-light sRGB, unclipped. */
export function alchToLinear(alch: Alch): Rgb;

/** Normalised weights. Throws if a weight is outside 0–1. */
export function normaliseWeights(weights?: Weights): Weights;
/** One sRGB channel, gamma-encoded to linear light. */
export function decode(c: number): number;
/** One channel, linear light to gamma-encoded. Clamps to 0–1. */
export function encode(c: number): number;
/** '#rrggbb' from gamma-encoded sRGB. */
export function toHex(srgb: Rgb): string;
/** 8-bit channels, 0–255 integers. */
export function to8bit(srgb: Rgb): Rgb;
/** Reads #rgb, #rrggbb, rgb(r, g, b) and CSS hsl() as classic HSL. Returns null if it can't. */
export function parseSrgb(text: string): Rgb | null;
