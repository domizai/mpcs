// Type definitions for mhsl-chroma.js 0.1.0

/** mHSL coordinates: h hue in degrees (0–360, Munsell-spaced), s saturation (0–1), l lightness (0–100). */
export type Hsl = { h: number; s: number; l: number };

/** aLCh26 coordinates: l lightness (CAM16 J, 0–100), c colourfulness (CAM16 M), h OKLab hue in degrees. */
export type Alch = { l: number; c: number; h: number };

/** sRGB or linear light, 0–1. */
export type Rgb = [r: number, g: number, b: number];

/** The weights of this module, fixed: chroma only, so s = 1 is the sRGB edge. */
export declare const WEIGHTS: readonly [0, 1, 0];

/** mHSL to linear-light sRGB, 0–1. s and l are clamped, h wraps. */
export declare function toLinear(hsl: Hsl): Rgb;

/** mHSL to gamma-encoded sRGB, 0–1. */
export declare function toSrgb(hsl: Hsl): Rgb;

/** Linear-light sRGB to mHSL. Greys come back with h 0 and s 0. With { clamp: false }, s may exceed 1. */
export declare function fromLinear(rgb: Rgb, options?: { clamp?: boolean }): Hsl;

/** Gamma-encoded sRGB, 0–1, to mHSL. Options as for fromLinear(). */
export declare function fromSrgb(rgb: Rgb, options?: { clamp?: boolean }): Hsl;

/** The largest aLCh26 colourfulness inside sRGB at lightness ell and OKLab hue theta (degrees). */
export declare function gamutEdge(ell: number, theta: number): number;

/** CIE XYZ (white Y = 1, D65) to aLCh26. */
export declare function alchFromXyz(xyz: Rgb): Alch;

/** aLCh26 to CIE XYZ (white Y = 1). Coordinates no real colour has give NaN or a colour outside every gamut. */
export declare function alchToXyz(alch: Alch): Rgb;

/** Linear-light sRGB to aLCh26. */
export declare function alchFromLinear(rgb: Rgb): Alch;

/** aLCh26 to linear-light sRGB, unclipped: values outside 0–1 lie outside sRGB. Coordinates no real colour has give
 *  NaN or a colour outside every gamut. */
export declare function alchToLinear(alch: Alch): Rgb;

/** One sRGB channel, gamma-encoded (0–1) to linear light. */
export declare function decode(c: number): number;

/** One channel, linear light to gamma-encoded. Clamps to 0–1. */
export declare function encode(c: number): number;

/** '#rrggbb' from gamma-encoded sRGB. */
export declare function toHex(srgb: Rgb): string;

/** 8-bit channels, 0–255 integers. */
export declare function to8bit(srgb: Rgb): Rgb;
