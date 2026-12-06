// mHSL 0.1.0, chroma only
//
// mHSL with its weights fixed to [0, 1, 0], chroma only: s = 1 is the edge of sRGB. It gives the same values as mhsl.js
// at these weights, without the gamut table. The table nodes a colour needs are worked out when it is converted, by
// the procedure the table was made with, and kept in a small cache. The module is a few kB instead of about 1 MB, and
// slower per colour. Other weights, other gamuts and the colour object need mhsl.js.
//
// https://github.com/domizai/mpcs
// License: MIT
//
// Coordinates (mHSL):
//   h  hue in degrees [0, 360), spaced by the Munsell hue circle (0 = Munsell 5R, 90 = 10Y, 180 = 5BG)
//   s  saturation [0, 1]: 0 is grey, 1 the most colourful sRGB colour at that hue and lightness
//   l  lightness [0, 100]: the CIE L* of the grey with the same CAM16 lightness
//
// aLCh26: lightness l (CAM16 J), colourfulness c (CAM16 M), hue h (OKLab hue angle), at D65, 100 cd/m²,
// adapting luminance 20 cd/m², background 20, average surround, complete adaptation.
// See colour-space.md in the repository for the full definition.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mod = (a, n) => ((a % n) + n) % n;
const wrap180 = (d) => mod(d + 180, 360) - 180;
const spow = (x, p) => Math.sign(x) * Math.abs(x) ** p;
const DEG = Math.PI / 180;

// --- sRGB -------------------------------------------------------------------

const RGB_TO_XYZ = [
  [0.4124, 0.3576, 0.1805],
  [0.2126, 0.7152, 0.0722],
  [0.0193, 0.1192, 0.9505],
];

function invert3(m) {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    [A / det, -(b * i - c * h) / det, (b * f - c * e) / det],
    [B / det, (a * i - c * g) / det, -(a * f - c * d) / det],
    [C / det, -(a * h - b * g) / det, (a * e - b * d) / det],
  ];
}

const mul3 = (m, v) => [
  m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
  m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
  m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
];

/** One sRGB channel, gamma-encoded (0–1) to linear light. */
export function decode(c) {
  return c <= 12.92 * 0.0031308 ? c / 12.92 : Math.sign(c) * ((Math.abs(c) + 0.055) / 1.055) ** 2.4;
}

/** One channel, linear light to gamma-encoded. Clamps to 0–1. */
export function encode(c) {
  c = clamp(c, 0, 1);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

// encode without clamping, the exact inverse of decode on every number (negative channels take the linear segment,
// as in decode), for channels that may lie outside a gamut
const encodeSigned = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

// --- aLCh26: CAM16 lightness and colourfulness, OKLab hue -------------------

const WHITE = [0.95047, 1.0, 1.08883];
const M16 = [
  [0.401288, 0.650173, -0.051461],
  [-0.250268, 1.204414, 0.045854],
  [-0.002079, 0.048952, 0.953127],
];
const M16_INV = invert3(M16);
const OK_M1 = [
  [0.8189330101, 0.3618667424, -0.1288597137],
  [0.0329845436, 0.9293118715, 0.0361456387],
  [0.0482003018, 0.2643662691, 0.633851707],
];
const OK_M2 = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
];

const L_A = 20, Y_B = 20, SUR_C = 0.69, N_C = 1;
const K4 = (1 / (5 * L_A + 1)) ** 4;
const F_L = 0.2 * K4 * (5 * L_A) + 0.1 * (1 - K4) ** 2 * Math.cbrt(5 * L_A);
const N = Y_B / (100 * WHITE[1]);
const N_BB = 0.725 * (1 / N) ** 0.2, N_CB = N_BB;
const Z = 1.48 + Math.sqrt(N);
const RGB_W = mul3(M16, WHITE.map((x) => 100 * x));
const D_RGB = RGB_W.map((x) => (100 * WHITE[1]) / x);
const T_FACTOR = (1.64 - 0.29 ** N) ** 0.73;

const compress = (x) => {
  const f = spow((F_L * Math.abs(x)) / 100, 0.42);
  return (400 * Math.sign(x) * f) / (27.13 + f) + 0.1;
};
const decompress = (x) => {
  const y = x - 0.1;
  return ((Math.sign(y) * 100) / F_L) * spow((27.13 * Math.abs(y)) / (400 - Math.abs(y)), 1 / 0.42);
};
const achromatic = (r, g, b) => (2 * r + g + b / 20 - 0.305) * N_BB;
const A_W = achromatic(...RGB_W.map((x, i) => compress(D_RGB[i] * x)));

// The hot paths below work on plain numbers, without arrays, and hand results over in these variables and
// in scratch arrays, so that a conversion allocates as little as possible.
const [[M00, M01, M02], [M10, M11, M12], [M20, M21, M22]] = M16;
const [[I00, I01, I02], [I10, I11, I12], [I20, I21, I22]] = M16_INV;
const [[O00, O01, O02], [O10, O11, O12], [O20, O21, O22]] = OK_M1;
const [, [Q10, Q11, Q12], [Q20, Q21, Q22]] = OK_M2;
const [DR, DG, DB] = D_RGB;
const F_L4 = F_L ** 0.25;
const CZ = SUR_C * Z;
const XYZ = new Float64Array(3);        // result of xyzOf

let outJ = 0, outM = 0;                 // result of cam16Forward
function cam16Forward(x, y, z) {
  const r = compress(DR * 100 * (M00 * x + M01 * y + M02 * z));
  const g = compress(DG * 100 * (M10 * x + M11 * y + M12 * z));
  const b = compress(DB * 100 * (M20 * x + M21 * y + M22 * z));
  const a = r - (12 * g) / 11 + b / 11;
  const bb = (r + g - 2 * b) / 9;
  const et = (Math.cos(2 + Math.atan2(bb, a)) + 3.8) / 4;
  const J = 100 * spow(achromatic(r, g, b) / A_W, CZ);
  const den = r + g + (21 * b) / 20;
  const t = den !== 0 ? ((50000 / 13) * N_C * N_CB * et * Math.hypot(a, bb)) / den : 0;
  outJ = J;
  outM = spow(t, 0.9) * spow(J / 100, 0.5) * T_FACTOR * F_L4;
}

function cam16JM(xyz) {
  cam16Forward(xyz[0], xyz[1], xyz[2]);
  return [outJ, outM];
}

// The parts of the CAM16 inverse that don't depend on hue, for lightness J and colourfulness M.
let preT = 0, preP2 = 0;
function cam16Pre(J, M) {
  preT = spow(M / F_L4 / (Math.sqrt(Math.max(J, 1e-16) / 100) * T_FACTOR), 1 / 0.9);
  preP2 = (A_W * spow(J / 100, 1 / CZ)) / N_BB + 0.305;
}

// The rest of the CAM16 inverse, for CAM16 hue h (degrees), into XYZ.
function cam16Post(h) {
  const t = preT, p2 = preP2;
  let a = 0, b = 0;
  if (t !== 0) {
    const et = (Math.cos(2 + h * DEG) + 3.8) / 4;
    const p1 = ((50000 / 13) * N_C * N_CB * et) / t;
    const p3 = 21 / 20;
    const s = Math.sin(h * DEG), co = Math.cos(h * DEG);
    const n = p2 * (2 + p3) * (460 / 1403);
    if (Math.abs(s) >= Math.abs(co)) {
      b = n / (p1 / s + (2 + p3) * (220 / 1403) * (co / s) - 27 / 1403 + p3 * (6300 / 1403));
      a = (b * co) / s;
    } else {
      a = n / (p1 / co + (2 + p3) * (220 / 1403) - (27 / 1403 - p3 * (6300 / 1403)) * (s / co));
      b = (a * s) / co;
    }
  }
  const r = decompress((460 * p2 + 451 * a + 288 * b) / 1403) / DR;
  const g = decompress((460 * p2 - 891 * a - 261 * b) / 1403) / DG;
  const bl = decompress((460 * p2 - 220 * a - 6300 * b) / 1403) / DB;
  XYZ[0] = (I00 * r + I01 * g + I02 * bl) / 100;
  XYZ[1] = (I10 * r + I11 * g + I12 * bl) / 100;
  XYZ[2] = (I20 * r + I21 * g + I22 * bl) / 100;
}

function cam16Inverse(J, M, h) {
  cam16Pre(J, M);
  cam16Post(h);
  return [XYZ[0], XYZ[1], XYZ[2]];
}

function oklabHueOf(x, y, z) {
  const l = Math.cbrt(O00 * x + O01 * y + O02 * z);
  const m = Math.cbrt(O10 * x + O11 * y + O12 * z);
  const s = Math.cbrt(O20 * x + O21 * y + O22 * z);
  return mod(Math.atan2(Q20 * l + Q21 * m + Q22 * s, Q10 * l + Q11 * m + Q12 * s) / DEG, 360);
}

const oklabHue = (xyz) => oklabHueOf(xyz[0], xyz[1], xyz[2]);

// aLCh26 (l, c, h) into XYZ. CAM16's own hue is solved for so that the colour has OKLab hue h, by the secant
// method: each step inverts CAM16 once and learns the slope of OKLab hue against CAM16 hue from the last step.
const HUE_TOL = 1e-10;                  // degrees

// Where the search starts: CAM16 hue minus OKLab hue and the slope between them, for OKLab hues 0°, 1°, …, at a
// middling lightness and colourfulness. They change little with lightness and colourfulness, so this saves
// most of the steps. Filled once, at load.
const START = new Float64Array(361), START_SLOPE = new Float64Array(361);

let solvedHJ = 0, solvedSlope = 1;      // where the last solve ended, to start a nearby one from
function xyzOf(l, c, h, hJ0 = NaN, slope0 = 1, tol = HUE_TOL) {
  const theta = mod(h, 360);
  if (c <= 1e-9) {
    cam16Pre(l, 0);
    cam16Post(theta);
    return;
  }
  cam16Pre(l, c);
  const k = Math.floor(theta), f = theta - k;
  const warm = Number.isFinite(hJ0);
  let hJ = warm ? hJ0 : mod(theta + START[k] + f * (START[k + 1] - START[k]), 360);
  let slope = warm ? slope0 : START_SLOPE[k] + f * (START_SLOPE[k + 1] - START_SLOPE[k]) || 1, prevH = 0, prevErr = 0;
  for (let i = 0; i < 40; i++) {
    cam16Post(hJ);
    const err = wrap180(oklabHueOf(XYZ[0], XYZ[1], XYZ[2]) - theta);
    if (Math.abs(err) < tol) break;
    if (i > 0) {
      const dh = wrap180(hJ - prevH);
      const s = dh !== 0 ? (err - prevErr) / dh : 0;
      if (s > 0.05 && s < 20) slope = s;
    }
    prevH = hJ;
    prevErr = err;
    hJ = mod(hJ - clamp(err / slope, -60, 60), 360);
  }
  solvedHJ = hJ;
  solvedSlope = slope;
  if (l < 0) XYZ.fill(NaN);
}

{
  START_SLOPE.fill(1);
  const hues = new Float64Array(361);
  for (let k = 0; k <= 360; k++) {
    xyzOf(50, 30, k);                           // START is still all zero: a cold start
    // the CAM16 hue of the solution, read back from its colour
    const x = XYZ[0], y = XYZ[1], z = XYZ[2];
    const r = compress(DR * 100 * (M00 * x + M01 * y + M02 * z));
    const g = compress(DG * 100 * (M10 * x + M11 * y + M12 * z));
    const b = compress(DB * 100 * (M20 * x + M21 * y + M22 * z));
    hues[k] = mod(Math.atan2((r + g - 2 * b) / 9, r - (12 * g) / 11 + b / 11) / DEG, 360);
  }
  for (let k = 0; k <= 360; k++) START[k] = wrap180(hues[k] - k);
  for (let k = 0; k <= 360; k++) {
    const d = 1 + (START[Math.min(k + 1, 360)] - START[Math.max(k - 1, 0)]) / (Math.min(k + 1, 360) - Math.max(k - 1, 0));
    START_SLOPE[k] = d > 0.05 ? 1 / d : 1;    // OKLab hue against CAM16 hue
  }
}

/** CIE XYZ (white Y = 1, D65) to aLCh26 { l, c, h }. */
export function alchFromXyz(xyz) {
  const [x, y, z] = xyz;
  cam16Forward(x, y, z);
  return { l: outJ, c: outM, h: oklabHueOf(x, y, z) };
}

// Whether the colour in XYZ, made for colourfulness c and OKLab hue h, missed that hue by 1° or more: then no real
// colour has these coordinates.
const missedHue = (c, h) => c >= 0.5 && !(Math.abs(wrap180(oklabHueOf(XYZ[0], XYZ[1], XYZ[2]) - h)) < 1);

/** aLCh26 { l, c, h } to CIE XYZ (white Y = 1). Coordinates no real colour has give NaN or a colour outside every gamut. */
export function alchToXyz({ l, c, h }) {
  xyzOf(l, c, h);
  return missedHue(c, h) ? [NaN, NaN, NaN] : [XYZ[0], XYZ[1], XYZ[2]];
}

// --- sRGB ----------------------------------------------------------------------

// The matrices: linear sRGB to XYZ, its exact inverse (so that round trips are exact), and the rounded inverse of
// IEC 61966-2-1, with which the gamut table was made.
const [[R00, R01, R02], [R10, R11, R12], [R20, R21, R22]] = RGB_TO_XYZ;
const [[X00, X01, X02], [X10, X11, X12], [X20, X21, X22]] = invert3(RGB_TO_XYZ);
const [[T00, T01, T02], [T10, T11, T12], [T20, T21, T22]] = [
  [3.2406, -1.5372, -0.4986],
  [-0.9689, 1.8758, 0.0415],
  [0.0557, -0.204, 1.057],
];
const LIN = new Float64Array(3);        // result of linearOf

// aLCh26 (l, c, h) into linear-light sRGB, unclipped; the hue solve starts at hJ0 if given.
function linearOf(l, c, h, hJ0 = NaN, slope0 = 1) {
  xyzOf(l, c, h, hJ0, slope0);
  const [x, y, z] = XYZ;
  LIN[0] = X00 * x + X01 * y + X02 * z;
  LIN[1] = X10 * x + X11 * y + X12 * z;
  LIN[2] = X20 * x + X21 * y + X22 * z;
}

/** Linear-light sRGB [r, g, b] to aLCh26. */
export function alchFromLinear([r, g, b]) {
  return alchFromXyz([R00 * r + R01 * g + R02 * b, R10 * r + R11 * g + R12 * b, R20 * r + R21 * g + R22 * b]);
}

/** aLCh26 to linear-light sRGB, unclipped: values outside 0–1 lie outside sRGB. Coordinates no real colour has give
 *  NaN or a colour outside every gamut. */
export function alchToLinear({ l, c, h }) {
  linearOf(l, c, h);
  return missedHue(c, h) ? [NaN, NaN, NaN] : [LIN[0], LIN[1], LIN[2]];
}

// Munsell hue knots: OKLab hue angle and H (0–1), as in mhsl-table.js
const KNOT_THETA = [8.63361114737455, 15.0288120917322, 21.787933549269113, 28.716275401970808, 37.767927518854144, 47.714133018575396, 57.55466548154857, 66.97639702948068, 76.53179837568227, 85.56078241638458, 94.45457276733896, 101.3310716521722, 107.37829462423717, 114.87533709310813, 122.49442793529774, 133.9263631402693, 144.27856645967785, 157.58634979907376, 166.2128748035302, 171.19404955419407, 176.1348335997777, 181.65917979141886, 188.55097072098906, 194.61607638865885, 201.45867318844324, 207.9417699268645, 215.9797965012102, 223.38437266802154, 230.25220683785025, 241.08700834212658, 251.31163457557955, 273.7628937472415, 291.5815822388643, 305.32887323466156, 314.9078419108945, 325.88018235263394, 334.65472290874555, 344.10268458832303, 354.0183099733007, 1.3646706074757664];
const KNOT_H = [0.95, 0.975, 0.0, 0.025, 0.05, 0.075, 0.1, 0.125, 0.15, 0.175, 0.2, 0.225, 0.25, 0.275, 0.3, 0.325, 0.35, 0.375, 0.4, 0.425, 0.45, 0.475, 0.5, 0.525, 0.55, 0.575, 0.6, 0.625, 0.65, 0.675, 0.7, 0.725, 0.75, 0.775, 0.8, 0.825, 0.85, 0.875, 0.9, 0.925];

// --- mHSL axes ---------------------------------------------------------------

const KT = [], KH = [];
{
  const order = KNOT_THETA.map((_, i) => i).sort((a, b) => KNOT_THETA[a] - KNOT_THETA[b]);
  const th = order.map((i) => KNOT_THETA[i]);
  const H = order.map((i) => KNOT_H[i]);
  for (let i = 1; i < H.length; i++) while (H[i] < H[i - 1]) H[i] += 1; // unwrap
  KT.push(th[th.length - 1] - 360, ...th, th[0] + 360);
  KH.push(H[H.length - 1] - 1, ...H, H[0] + 1);
}

function interp(x, xs, ys) {
  if (x <= xs[0]) return ys[0];
  if (x >= xs[xs.length - 1]) return ys[ys.length - 1];
  let lo = 0, hi = xs.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= x) lo = mid; else hi = mid;
  }
  return ys[lo] + ((ys[hi] - ys[lo]) * (x - xs[lo])) / (xs[hi] - xs[lo]);
}

const hueOfTheta = (theta) => {
  let t = mod(theta, 360);
  if (t < KT[1]) t += 360;
  return mod(interp(t, KT, KH), 1);
};
const thetaOfHue = (H) => {
  let h = mod(H, 1);
  if (h < KH[1]) h += 1;
  return mod(interp(h, KH, KT), 360);
};

// lightness: L = L* of the grey with the same aLCh26 lightness
const LS = Array.from({ length: 2001 }, (_, i) => i / 20);
const ELL_GREY = LS.map((L) => {
  const Y = L > 8 ? ((L + 16) / 116) ** 3 : L / 903.2963;
  return L === 0 ? 0 : cam16JM(WHITE.map((w) => w * Y))[0];
});
const ellOfL = (L) => {                // L* every 0.05, so the step is found directly; the same as interp
  const x = clamp(L, 0, 100) * 20, i = Math.min(Math.floor(x), 1999);
  return ELL_GREY[i] + (ELL_GREY[i + 1] - ELL_GREY[i]) * (x - i);
};
const lOfEll = (ell) => interp(ell, ELL_GREY, LS);

// --- the gamut edge, worked out at run time ---------------------------------------

// The grid of the gamut table in mhsl.js: OKLab hue θ in steps of 0.25°, lightness ℓ in steps of 0.1 below 20, 0.5
// from 20 to 90 and 0.05 above 90.
const NT = 1440, STEP = 0.25;
const ELL = [
  ...Array.from({ length: 200 }, (_, k) => k / 10),
  ...Array.from({ length: 140 }, (_, k) => (40 + k) / 2),
  ...Array.from({ length: 201 }, (_, k) => (1800 + k) / 20),
];
const NE = ELL.length;
const SPLIT = [263.5, 264.5, 31];       // where rays leave sRGB and come back in: OKLab hue from, to, lightness up to
const TOP_TAPER = 0.5;                  // ℓ units below white over which s = 1 falls to grey
const TOL = 1e-3;                       // the gamut tolerance, relative to the brightest channel
const EDGE_TOL = 1e-6;                  // relative width at which the search for the edge stops

// How far a colour lies inside sRGB (negative outside), with the matrix the gamut table was made with. The hue is
// solved to 10⁻⁶°, which moves the edge far less than the search resolves it and saves steps.
function tableMargin(ell, c, theta, hJ0 = NaN, slope0 = 1) {
  xyzOf(ell, c, theta, hJ0, slope0, 1e-6);
  const x = XYZ[0], y = XYZ[1], z = XYZ[2];
  const r = T00 * x + T01 * y + T02 * z, g = T10 * x + T11 * y + T12 * z, b = T20 * x + T21 * y + T22 * z;
  const top = Math.max(r, g, b);
  const m = Math.min(Math.min(r, g, b) + TOL * Math.max(top, 0), 1 + TOL - top);
  return Number.isNaN(m) ? -1 : m;
}

// The largest colourfulness inside sRGB at lightness ell and OKLab hue theta, as the gamut table was made. The table
// was made by bisection from 0 to 160. Where a ray leaves the gamut only once, false position (Illinois) finds the same
// edge in far fewer steps. It always starts from 0 and 160, so that the result doesn't depend on earlier conversions.
// Where rays leave and come back in (SPLIT), it bisects as the table was made, since false position can land on the
// other stretch.
function edgeOf(ell, theta) {
  const t = mod(theta, 360);
  if (t >= SPLIT[0] && t <= SPLIT[1] && ell <= SPLIT[2]) {
    let lo = 0, hi = 160;
    for (let k = 0; k < 28; k++) {
      const mid = 0.5 * (lo + hi);
      if (tableMargin(ell, mid, t) >= 0) lo = mid; else hi = mid;
    }
    return lo;
  }
  let lo = 0, hi = 160;
  let gLo = tableMargin(ell, lo, t), hLo = NaN, sLo = 1;   // the grey has no hue solve to start from
  let gHi = tableMargin(ell, hi, t);
  if (gLo < 0) return 0;                // not even the grey fits
  if (gHi >= 0) return hi;
  for (let i = 0, kept = 0; i < 100 && hi - lo > EDGE_TOL * hi; i++) {
    let m = lo + ((hi - lo) * gLo) / (gLo - gHi);
    if (!(m > lo && m < hi)) m = 0.5 * (lo + hi);
    const g = tableMargin(ell, m, t, hLo, sLo);
    if (g >= 0) {
      lo = m; gLo = g; hLo = solvedHJ; sLo = solvedSlope;
      if (kept === 2) gHi /= 2;
      kept = 2;
    } else {
      hi = m; gHi = g;
      if (kept === 1) gLo /= 2;
      kept = 1;
    }
  }
  return lo;
}

/** The sRGB gamut edge: the largest aLCh26 colourfulness inside sRGB at lightness ell and OKLab hue theta, found as
 *  the gamut table of mhsl.js was made. */
export const gamutEdge = (ell, theta) => edgeOf(clamp(ell, 0, 100), theta);

// The value of the table at hue node i and lightness node j, as mhsl.js reads it: the gamut edge, at least 10⁻⁶ where
// there is any colour, faded to 0 towards white. Nodes are kept once worked out, the last NODE_CAP of them.
const NODES = new Map(), NODE_CAP = 8192;
function node(i, j) {
  if (j === 0) return 0;                // ℓ = 0 is black
  i = mod(i, NT);
  const key = j * NT + i;
  let v = NODES.get(key);
  if (v !== undefined) return v;
  const ell = ELL[j], c = edgeOf(ell, i * STEP);
  const x = clamp((100 - ell) / TOP_TAPER, 0, 1);
  v = c > 0 ? Math.max(c, 1e-6) * x * x * (3 - 2 * x) : 0;
  if (NODES.size >= NODE_CAP) NODES.delete(NODES.keys().next().value);
  NODES.set(key, v);
  return v;
}

// Each hue node takes the larger of itself and the next one, so that narrow peaks survive the interpolation.
const peak = (i, j) => Math.max(node(i, j), node(i + 1, j));

// c₁ at OKLab hue theta and lightness ell: the table nodes around it, read bilinearly, as in mhsl.js.
function c1At(theta, ell) {
  const t = mod(theta, 360) / STEP;
  const i0 = Math.floor(t) % NT, i1 = (i0 + 1) % NT, wt = t - Math.floor(t);
  const e = clamp(ell, 0, 100);
  let lo = 0, hi = NE - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (ELL[mid] < e) lo = mid; else hi = mid;
  }
  const j0 = Math.max(0, Math.min(lo, NE - 2)), j1 = j0 + 1;
  const we = clamp((e - ELL[j0]) / (ELL[j1] - ELL[j0]), 0, 1);
  // nodes with no weight are skipped, so that they aren't worked out
  const a0 = we < 1 && wt < 1 ? peak(i0, j0) : 0, a1 = we < 1 && wt > 0 ? peak(i1, j0) : 0;
  const b0 = we > 0 && wt < 1 ? peak(i0, j1) : 0, b1 = we > 0 && wt > 0 ? peak(i1, j1) : 0;
  return (1 - wt) * (1 - we) * a0 + wt * (1 - we) * a1 + (1 - wt) * we * b0 + wt * we * b1;
}

const CORNERS = [[1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1]];
let CORNER = null;

// The six corners of sRGB (red, yellow, green, cyan, blue, magenta): their OKLab hue, lightness, the lightness step of
// the table there, and how much colourfulness the table falls short of each corner by. Worked out on first use.
function corners() {
  if (CORNER) return CORNER;
  const k = { theta: [], ell: [], step: [], short: [] };
  for (const rgb of CORNERS) {
    const [x, y, z] = mul3(RGB_TO_XYZ, rgb);
    cam16Forward(x, y, z);
    const ell = outJ, c = outM, theta = oklabHueOf(x, y, z);
    let j = 1;
    while (j < NE - 1 && ELL[j] < ell) j++;
    k.theta.push(theta);
    k.ell.push(ell);
    k.step.push(ELL[j] - ELL[j - 1]);
    k.short.push(c - c1At(theta, ell));
  }
  return (CORNER = k);
}

// c₁(θ, ℓ): the table, read bilinearly, with the six corners made exact, as in mhsl.js. Within one table cell of a
// corner, a tent-shaped correction adds what the table falls short by, so that s = 1 reaches the corner exactly.
function c1Of(theta, ell) {
  const c1 = c1At(theta, ell);
  const k = corners();
  let tent = 0, add = 0;
  for (let i = 0; i < 6; i++) {
    const u = Math.abs(wrap180(theta - k.theta[i])) / STEP;
    const v = Math.abs(ell - k.ell[i]) / k.step[i];
    if (u >= 1 || v >= 1) continue;
    const t = (1 - u) * (1 - v);
    tent += t;
    add += t * k.short[i];
  }
  if (tent === 0) return c1;
  const ratio = c1 / Math.max(c1, 1e-9);    // the surface is the gamut edge: 1, unless c₁ is below 10⁻⁹
  const touch = clamp((ratio - 0.98) / 0.02, 0, 1);
  return c1 + touch * ratio * add;
}

// --- conversions ------------------------------------------------------------
// Inside the gamut, within a relative tolerance: every linear channel at least −tol times the brightest, at most
// 1 + tol.
const inGamut3 = (r, g, b, tol = 1e-3) => {
  const top = Math.max(r, g, b);
  return Number.isFinite(r + g + b) && Math.min(r, g, b) >= -tol * Math.max(top, 0) && top <= 1 + tol;
};
const inGamutLin = () => inGamut3(LIN[0], LIN[1], LIN[2]);
const fin01 = (x) => (Number.isFinite(x) ? clamp(x, 0, 1) : 0);

// How far LIN lies inside the gamut in use (negative outside), as the fit below judges a colour of colourfulness c and
// OKLab hue theta: inside, and, unless it is very weak, still of that hue to within 1°.
function fitMargin(c, theta, tol = 1e-3) {
  const r = LIN[0], g = LIN[1], b = LIN[2];
  const top = Math.max(r, g, b);
  const m = Math.min(Math.min(r, g, b) + tol * Math.max(top, 0), 1 + tol - top);
  if (!(m >= 0)) return Number.isNaN(m) ? -1 : m;
  return c >= 0.5 && Math.abs(wrap180(oklabHueOf(XYZ[0], XYZ[1], XYZ[2]) - theta)) >= 1 ? -1 : m;
}

// For a colour just outside the gamut in use: the largest colourfulness below c at the same hue and lightness that fits,
// left in LIN. The Python package finds it by bisection from 0 to c; this searches between 0.998 c (or 0.98 c) and c by false
// position (Illinois) to 10⁻⁹ of c (the bisection resolves 10⁻⁶), each step starting from the last hue solution. Where rays leave the gamut and come back in
// (its SPLIT), or if 0.98 c doesn't fit either, it bisects as the Python package does, since bisection can land on
// another stretch.
function fitInside(ell, c, theta) {
  const split = theta >= SPLIT[0] && theta <= SPLIT[1] && ell <= SPLIT[2];
  let gHi = fitMargin(c, theta), hHi = solvedHJ, sHi = solvedSlope;
  let lo = 0.998 * c, hi = c, gLo = -1;
  for (const f of split ? [] : [0.998, 0.98]) {   // usually just below c: the table's matrix was rounded
    lo = f * c;
    linearOf(ell, lo, theta, hHi, sHi);
    gLo = fitMargin(lo, theta);
    if (gLo >= 0) break;
    hi = lo; gHi = gLo; hHi = solvedHJ; sHi = solvedSlope;
  }
  if (gLo >= 0) {
    let hLo = solvedHJ, sLo = solvedSlope, kept = 0;
    const linLo = [LIN[0], LIN[1], LIN[2]];
    for (let i = 0; i < 40 && hi - lo > 1e-9 * c; i++) {
      let m = lo + ((hi - lo) * gLo) / (gLo - gHi);
      if (!(m > lo && m < hi)) m = (lo + hi) / 2;
      linearOf(ell, m, theta, hLo, sLo);
      const g = fitMargin(m, theta);
      if (g >= 0) {
        lo = m; gLo = g; hLo = solvedHJ; sLo = solvedSlope;
        linLo[0] = LIN[0]; linLo[1] = LIN[1]; linLo[2] = LIN[2];
        if (kept === 2) gHi /= 2;
        kept = 2;
      } else {
        hi = m; gHi = g;
        if (kept === 1) gLo /= 2;
        kept = 1;
      }
    }
    LIN.set(linLo);
    return;
  }
  // bisection from 0 to c, as the Python package
  linearOf(ell, 0, theta);
  let best = [LIN[0], LIN[1], LIN[2]];
  let a = 0, b = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (a + b) / 2;
    linearOf(ell, mid * c, theta);
    if (fitMargin(mid * c, theta) >= 0) { best = [LIN[0], LIN[1], LIN[2]]; a = mid; } else b = mid;
  }
  LIN.set(best);
}

/** The weights of this module: chroma only. */
export const WEIGHTS = Object.freeze([0, 1, 0]);

function noWeights(arg) {
  if (Array.isArray(arg)) throw new Error('mhsl-chroma.js has the fixed weights [0, 1, 0]; for other weights use mhsl.js');
}

// mHSL { h, s, l } into LIN: linear-light sRGB, fitted inside it.
function linearInGamut({ h, s, l }) {
  const ell = ellOfL(clamp(l, 0, 100));
  const theta = thetaOfHue(h / 360);
  const c = clamp(s, 0, 1) * c1Of(theta, ell);
  linearOf(ell, c, theta);
  // rare points outside the gamut (near black, next to the corners, and on the sRGB edge, which the table holds as
  // found with a rounded matrix): lower the colourfulness at the same hue and lightness until the colour fits
  if (!inGamutLin()) fitInside(ell, c, theta);
}

/** mHSL { h, s, l } to linear-light sRGB [r, g, b], 0–1. s and l are clamped, h wraps. */
export function toLinear(hsl, weights) {
  noWeights(weights);
  linearInGamut(hsl);
  return [fin01(LIN[0]), fin01(LIN[1]), fin01(LIN[2])];
}

/** mHSL to gamma-encoded sRGB [r, g, b], 0–1. */
export function toSrgb(hsl, weights) {
  const [r, g, b] = toLinear(hsl, weights);
  return [encode(r), encode(g), encode(b)];
}

/** Linear-light sRGB [r, g, b] to mHSL { h, s, l }. Greys come back with h 0 and s 0. With { clamp: false }, s may
 *  exceed 1: the colour lies outside sRGB. */
export function fromLinear(rgb, options) {
  noWeights(options);
  const doClamp = options?.clamp ?? true;
  const [r, g, b] = rgb;
  const x = R00 * r + R01 * g + R02 * b, y = R10 * r + R11 * g + R12 * b, z = R20 * r + R21 * g + R22 * b;
  cam16Forward(x, y, z);
  const ell = outJ, c = outM;
  const L = lOfEll(ell);
  const range = Math.max(r, g, b) - Math.min(r, g, b);
  if (c < 1e-6 || range <= 1e-12 * Math.max(Math.abs(r), Math.abs(g), Math.abs(b), 1)) return { h: 0, s: 0, l: L };
  const theta = oklabHueOf(x, y, z);
  const c1 = c1Of(theta, ell);
  let s = c1 > 1e-9 ? c / c1 : Infinity;
  if (doClamp) s = clamp(s, 0, 1);
  return { h: 360 * hueOfTheta(theta), s, l: L };
}

/** Gamma-encoded sRGB [r, g, b], 0–1, to mHSL { h, s, l }. Options as for fromLinear(). */
export const fromSrgb = (srgb, options) => fromLinear([decode(srgb[0]), decode(srgb[1]), decode(srgb[2])], options);

// --- formatting ----------------------------------------------------------------

/** '#rrggbb' from gamma-encoded sRGB. */
export const toHex = (srgb) => '#' + to8bit(srgb).map((x) => x.toString(16).padStart(2, '0')).join('');

/** 8-bit channels, 0–255 integers. */
export const to8bit = (srgb) => srgb.map((x) => Math.round(clamp(x, 0, 1) * 255));
