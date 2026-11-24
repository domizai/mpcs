// mHSL 0.1.0
//
// mHSL (modulated HSL) is a perceptual colour space. Other perceptual colour spaces decide for you whether
// colours stay inside the screen's gamut or stay equally colourful. mHSL lets you choose, with three
// additional weights for hue, chroma and lightness.
//
// https://github.com/domizai/mpcs
// License: MIT
//
// Coordinates (mHSL):
//   h  hue in degrees [0, 360), spaced by the Munsell hue circle (0 = Munsell 5R, 90 = 10Y, 180 = 5BG)
//   s  saturation [0, 1]: 0 is grey, 1 the most colourful colour the weights allow at that hue and lightness
//   l  lightness [0, 100]: the CIE L* of the grey with the same CAM16 lightness
// Weights [h, c, l] (hue, chroma, lightness), each 0–1, default [0, 1, 0]. The hue weight keeps s comparable as
// h moves, the lightness weight as l moves, the chroma weight keeps the range of s.
//
// aLCh26: lightness l (CAM16 J), colourfulness c (CAM16 M), hue h (OKLab hue angle), at D65, 100 cd/m²,
// adapting luminance 20 cd/m², background 20, average surround, complete adaptation.
// See colour-space.md in the repository for the full definition.

import { THETA_COUNT, THETA_STEP, ELL, LOG_MIN, LOG_MAX, KNOT_THETA, KNOT_H, SPLIT, CMAX_RESIDUALS_B64 } from './mhsl-table.js';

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
const XYZ_TO_RGB = invert3(RGB_TO_XYZ); // exact inverse, so round trips are exact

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
function xyzOf(l, c, h, hJ0 = NaN, slope0 = 1) {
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
    if (Math.abs(err) < HUE_TOL) break;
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

/** aLCh26 { l, c, h } to CIE XYZ (white Y = 1). NaN where no real colour has these coordinates. */
export function alchToXyz({ l, c, h }) {
  xyzOf(l, c, h);
  return [XYZ[0], XYZ[1], XYZ[2]];
}

const [[R00, R01, R02], [R10, R11, R12], [R20, R21, R22]] = RGB_TO_XYZ;
const [[X00, X01, X02], [X10, X11, X12], [X20, X21, X22]] = XYZ_TO_RGB;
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

/** aLCh26 to linear-light sRGB, unclipped: values outside 0–1 lie outside sRGB. */
export function alchToLinear({ l, c, h }) {
  linearOf(l, c, h);
  return [LIN[0], LIN[1], LIN[2]];
}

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

// --- the S = 1 surface ---------------------------------------------------------

const K = 0.004, TAU = 0.01, TOP_TAPER = 0.5, BAND = [25, 75];
const NT = THETA_COUNT, NE = ELL.length;

// The gamut table, decoded lightness by lightness (column-major: index j·NT + i for lightness j, hue i), so that a
// lightness column is contiguous. It is stored hue by hue, each 16-bit value q as its difference from left + above −
// diagonal (previous lightness, previous hue), zigzag-coded in base-128 varints (see tools/build-table.py).
const LOGC = new Float64Array(NT * NE);
const HAS_COLOUR = new Uint8Array(NT * NE);
{
  const bin = atob(CMAX_RESIDUALS_B64);
  const floor = Math.log(1e-6); // log colourfulness is floored here, as in the reference implementation
  const prev = new Int32Array(NE + 1);   // the previous hue's q, shifted by one: prev[j + 1] is lightness j
  let pos = 0;
  for (let i = 0; i < NT; i++) {
    let left = 0, diag = 0;
    for (let j = 0; j < NE; j++) {
      let z = 0, shift = 0, byte;
      do {
        byte = bin.charCodeAt(pos++);
        z += (byte & 127) * 2 ** shift;
        shift += 7;
      } while (byte & 128);
      const above = prev[j + 1];
      const q = left + above - diag + (z & 1 ? -(z + 1) / 2 : z / 2);
      diag = above;
      left = prev[j + 1] = q;
      const at = j * NT + i;
      HAS_COLOUR[at] = q !== 0 && j > 0 ? 1 : 0;   // ℓ = 0 is black
      LOGC[at] = q === 0 || j === 0 ? floor : Math.max(floor, LOG_MIN + ((q - 1) / 65534) * (LOG_MAX - LOG_MIN));
    }
  }
}

// log(exp(a) + exp(b)). A term more than 40 below the other adds less than e⁻⁴⁰ ≈ 4·10⁻¹⁸ to it, below what a
// double resolves, so it is left out without working out exp and log1p.
function logaddexp(a, b) {
  const d = a - b;
  if (d > 40 || b === -Infinity) return a;
  if (d < -40 || a === -Infinity) return b;
  return d > 0 ? a + Math.log1p(Math.exp(-d)) : b + Math.log1p(Math.exp(d));
}

// G[k] = log Σ_{t=0}^{W-1} exp(U[k−t] − κ t) for k < m, exact for k ≥ W − 1 (block decomposition, no
// subtraction), into G, with P and Q as scratch.
function windowLse(U, m, kappa, W, G, P, Q) {
  for (let start = 0; start < m; start += W) {
    const end = Math.min(start + W, m);
    let run = -Infinity;
    for (let k = start; k < end; k++) P[k] = run = logaddexp(U[k], run - kappa);
    if (end - start === W) {
      run = -Infinity;
      for (let k = end - 1; k >= start; k--) Q[k] = run = logaddexp(U[k] - kappa * (end - 1 - k), run);
    }
  }
  for (let k = 0, j = 0; k < m; k++, j = j === W - 1 ? 0 : j + 1) {
    G[k] = j === W - 1 || k < W ? P[k] : logaddexp(P[k], Q[k - W + 1] - kappa * (j + 1));
  }
}

const HALF = NT >> 1;
const EXT1 = new Float64Array(NT + HALF), EXT2 = new Float64Array(NT + HALF);
const FWD = new Float64Array(NT + HALF), BWD = new Float64Array(NT + HALF);
const PB = new Float64Array(NT + HALF), QB = new Float64Array(NT + HALF);

// The soft lower envelope over hue at hue strength s, capped by the gamut, for lightness column j: into out (NT).
// The slope limit k = K (1 − s) / s per degree; at s = 1 there is none, every window covers the whole circle
// once, and the envelope is one log-sum-exp.
function envelopeColumn(j, s, out) {
  const col = j * NT, h = HALF;
  if (s >= 1) {
    let top = -Infinity;
    for (let i = 0; i < NT; i++) top = Math.max(top, -LOGC[col + i] / TAU);
    let sum = 0;
    for (let i = 0; i < NT; i++) sum += Math.exp(-LOGC[col + i] / TAU - top);
    const env = -TAU * (top + Math.log(sum));
    for (let i = 0; i < NT; i++) out[i] = Math.min(env, LOGC[col + i]);
    return;
  }
  const kappa = ((K * (1 - s)) / s) * (THETA_STEP / TAU);
  // forwards: the window of h + 1 hues up to each hue; backwards: of h − 1 hues after it
  for (let k = 0; k < NT + h; k++) EXT1[k] = -LOGC[col + (k < h ? k - h + NT : k - h)] / TAU;
  for (let k = 0; k < NT + h - 1; k++) {
    const r = k < h - 1 ? k - (h - 1) + NT : k - (h - 1);   // index into the reversed column
    EXT2[k] = -LOGC[col + (r === 0 ? 0 : NT - r)] / TAU;
  }
  windowLse(EXT1, NT + h, kappa, h + 1, FWD, PB, QB);
  windowLse(EXT2, NT + h - 1, kappa, h - 1, BWD, PB, QB);
  for (let i = 0; i < NT; i++) {
    const b = BWD[NT - 1 - i + h - 1] - kappa;
    out[i] = Math.min(-TAU * logaddexp(FWD[i + h], b), LOGC[col + i]);
  }
}

/** Default weights: chroma only, so S = 1 is the sRGB edge and every colour is reachable. */
const DEFAULT_WEIGHTS = [0, 1, 0];

/** Weights [h, c, l] (hue, chroma, lightness), each 0–1, normalised to sum 1; all zero counts as equal. */
export function normaliseWeights(w = DEFAULT_WEIGHTS) {
  if (!Array.isArray(w) || w.length !== 3 || !w.every((x) => Number.isFinite(x) && x >= 0 && x <= 1)) {
    throw new Error('weights must be three numbers [hue, chroma, lightness], each between 0 and 1');
  }
  const sum = w[0] + w[1] + w[2];
  return sum === 0 ? [1 / 3, 1 / 3, 1 / 3] : w.map((x) => x / sum);
}

function strengths([h, c, l]) {
  return [h / Math.max(h + c, l), l / Math.max(l + c, h)];
}

// The S = 1 surface of one weight setting: c₁ lightness column by lightness column, each worked out (and
// stored) when first needed, so a surface holds only the columns in use. Each hue takes the larger of itself and
// the next one, so narrow peaks survive the interpolation.
class Surface {
  constructor(sTh, sL) {
    this.sTh = sTh;
    this.sL = sL;
    this.cols = new Array(NE).fill(null);    // c₁ at every hue, per lightness
    this.logP = null;                          // the plateau of the lightness weight, per hue
  }

  // log c after the hue envelope, for column j, into out
  envelope(j, out) {
    if (this.sTh <= 0) out.set(LOGC.subarray(j * NT, j * NT + NT));
    else envelopeColumn(j, this.sTh, out);
  }

  plateau() {
    if (this.logP) return this.logP;
    const lo = new Float64Array(NT).fill(Infinity), hi = new Float64Array(NT).fill(-Infinity), v = new Float64Array(NT);
    for (let j = 0; j < NE; j++) {
      if (ELL[j] < BAND[0] || ELL[j] > BAND[1]) continue;
      this.envelope(j, v);
      for (let i = 0; i < NT; i++) {
        if (v[i] < lo[i]) lo[i] = v[i];
        if (v[i] > hi[i]) hi[i] = v[i];
      }
    }
    this.logP = new Float64Array(NT);
    for (let i = 0; i < NT; i++) this.logP[i] = (1 - this.sL) * hi[i] + this.sL * lo[i];
    return this.logP;
  }

  column(j) {
    if (this.cols[j]) return this.cols[j];
    const v = COLUMN, c1 = COLUMN_C1, col = j * NT;
    this.envelope(j, v);
    const logP = this.sL > 0 ? this.plateau() : null;
    const x = clamp((100 - ELL[j]) / TOP_TAPER, 0, 1), taper = x * x * (3 - 2 * x);
    for (let i = 0; i < NT; i++) {
      if (!HAS_COLOUR[col + i]) { c1[i] = 0; continue; }
      let w = v[i];
      if (logP) {
        const m = Math.min(w, logP[i]);
        w = m - TAU * Math.log(Math.exp(-(w - m) / TAU) + Math.exp(-(logP[i] - m) / TAU));
      }
      c1[i] = Math.exp(Math.min(w, LOGC[col + i])) * taper;
    }
    const out = new Float64Array(NT);
    for (let i = 0; i < NT; i++) out[i] = Math.max(c1[i], c1[i + 1 === NT ? 0 : i + 1]);
    return (this.cols[j] = out);
  }
}
const COLUMN = new Float64Array(NT), COLUMN_C1 = new Float64Array(NT);

const SURFACES = new Map();
let lastWeights = null, lastSurface = null;   // the last weights asked for, as given, so a run skips the key

function surface(weights = DEFAULT_WEIGHTS) {
  if (lastWeights && weights && weights[0] === lastWeights[0] && weights[1] === lastWeights[1]
    && weights[2] === lastWeights[2] && weights.length === 3) return lastSurface;
  const w = normaliseWeights(weights);
  const key = w.map((x) => x.toFixed(12)).join(',');
  let s = SURFACES.get(key);
  if (!s) {
    s = new Surface(...strengths(w));
    if (SURFACES.size > 32) SURFACES.delete(SURFACES.keys().next().value);
    SURFACES.set(key, s);
  }
  lastWeights = [...weights];
  lastSurface = s;
  return s;
}

function c1At(surf, theta, ell) {
  const t = mod(theta, 360) / THETA_STEP;
  const i0 = Math.floor(t) % NT, i1 = (i0 + 1) % NT, wt = t - Math.floor(t);
  const e = clamp(ell, 0, 100);
  let lo = 0, hi = NE - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (ELL[mid] < e) lo = mid; else hi = mid;
  }
  const j0 = Math.max(0, Math.min(lo, NE - 2)), j1 = j0 + 1;
  const we = clamp((e - ELL[j0]) / (ELL[j1] - ELL[j0]), 0, 1);
  const a = surf.column(j0), b = surf.column(j1);
  return (1 - wt) * (1 - we) * a[i0] + wt * (1 - we) * a[i1] + (1 - wt) * we * b[i0] + wt * we * b[i1];
}

// --- conversions ------------------------------------------------------------

const inSrgb3 = (r, g, b, tol = 1e-3) => {
  const top = Math.max(r, g, b);
  return Number.isFinite(r + g + b) && Math.min(r, g, b) >= -tol * Math.max(top, 0) && top <= 1 + tol;
};
const inSrgbLin = () => inSrgb3(LIN[0], LIN[1], LIN[2]);
const fin01 = (x) => (Number.isFinite(x) ? clamp(x, 0, 1) : 0);

// How far LIN lies inside sRGB (negative outside), as the fit below judges a colour of colourfulness c and
// OKLab hue theta: inside, and, unless it is very weak, still of that hue to within 1°.
function fitMargin(c, theta, tol = 1e-3) {
  const r = LIN[0], g = LIN[1], b = LIN[2];
  const top = Math.max(r, g, b);
  const m = Math.min(Math.min(r, g, b) + tol * Math.max(top, 0), 1 + tol - top);
  if (!(m >= 0)) return Number.isNaN(m) ? -1 : m;
  return c >= 0.5 && Math.abs(wrap180(oklabHueOf(XYZ[0], XYZ[1], XYZ[2]) - theta)) >= 1 ? -1 : m;
}

// For a colour just outside sRGB: the largest colourfulness below c at the same hue and lightness that fits,
// left in LIN. The Python package finds it by bisection from 0 to c; this searches between 0.998 c (or 0.98 c) and c by false
// position (Illinois) to 10⁻⁹ of c (the bisection resolves 10⁻⁶), each step starting from the last hue solution. Where rays leave sRGB and come back in
// (SPLIT), or if 0.98 c doesn't fit either, it bisects as the Python package does, since bisection can land on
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

/** mHSL { h, s, l } to linear-light sRGB [r, g, b], 0–1. s and l are clamped, h wraps. */
export function toLinear({ h, s, l }, weights) {
  const ell = ellOfL(clamp(l, 0, 100));
  const theta = thetaOfHue(h / 360);
  const c = clamp(s, 0, 1) * c1At(surface(weights), theta, ell);
  linearOf(ell, c, theta);
  // rare points outside sRGB (near black, at the peaks of the primaries, and on the gamut edge, which the table
  // holds as found with a rounded matrix): lower the colourfulness at the same hue and lightness until the colour
  // fits and keeps its hue, instead of clipping channels
  if (!inSrgbLin()) fitInside(ell, c, theta);
  return [fin01(LIN[0]), fin01(LIN[1]), fin01(LIN[2])];
}

export function toSrgb(hsl, weights) {
  const [r, g, b] = toLinear(hsl, weights);
  return [encode(r), encode(g), encode(b)];
}

/** Linear-light sRGB [r, g, b] to mHSL { h, s, l }. Greys come back with h 0 and s 0.
 *  With { clamp: false }, s may exceed 1: the colour lies beyond what the weights reach. */
export function fromLinear(rgb, weights, options) {
  const doClamp = options?.clamp ?? true;
  const [r, g, b] = rgb;
  const x = R00 * r + R01 * g + R02 * b, y = R10 * r + R11 * g + R12 * b, z = R20 * r + R21 * g + R22 * b;
  cam16Forward(x, y, z);
  const ell = outJ, c = outM;
  const L = lOfEll(ell);
  const range = Math.max(r, g, b) - Math.min(r, g, b);
  if (c < 1e-6 || range <= 1e-12 * Math.max(Math.abs(r), Math.abs(g), Math.abs(b), 1)) return { h: 0, s: 0, l: L };
  const theta = oklabHueOf(x, y, z);
  const c1 = c1At(surface(weights), theta, ell);
  let s = c1 > 1e-9 ? c / c1 : Infinity;
  if (doClamp) s = clamp(s, 0, 1);
  return { h: 360 * hueOfTheta(theta), s, l: L };
}

/** Gamma-encoded sRGB [r, g, b], 0–1, to mHSL { h, s, l }. */
export const fromSrgb = (srgb, weights, options) => fromLinear([decode(srgb[0]), decode(srgb[1]), decode(srgb[2])], weights, options);

// --- formatting and parsing ---------------------------------------------------

/** '#rrggbb' from gamma-encoded sRGB. */
export const toHex = (srgb) => '#' + to8bit(srgb).map((x) => x.toString(16).padStart(2, '0')).join('');

/** 8-bit channels, 0–255 integers. */
export const to8bit = (srgb) => srgb.map((x) => Math.round(clamp(x, 0, 1) * 255));

const NUM = String.raw`\s*([-+]?(?:\d+\.?\d*|\.\d+))\s*`;
const RE_HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RE_RGB = new RegExp(String.raw`^rgba?\(${NUM},${NUM},${NUM}(?:,${NUM})?\)$`, 'i');
const RE_HSL = new RegExp(String.raw`^hsla?\(${NUM}(?:deg)?,${NUM}%,${NUM}%(?:,${NUM})?\)$`, 'i');

function classicHsl(h, s, l) {
  h = mod(h, 360) / 360; s = clamp(s, 0, 100) / 100; l = clamp(l, 0, 100) / 100;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => {
    t = mod(t, 1);
    return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}

/** Reads #rgb, #rrggbb (the # optional), rgb(r, g, b) with 0–255 channels, and CSS hsl() as classic HSL.
 *  Returns gamma-encoded sRGB [r, g, b], or null if it can't. */
export function parseSrgb(text) {
  const t = String(text).trim();
  let m = RE_HEX.exec(t);
  if (m) {
    let d = m[1];
    if (d.length === 3) d = [...d].map((ch) => ch + ch).join('');
    return [0, 2, 4].map((i) => parseInt(d.slice(i, i + 2), 16) / 255);
  }
  m = RE_RGB.exec(t);
  if (m) {
    const v = [1, 2, 3].map((i) => Number(m[i]));
    return v.every((x) => x >= 0 && x <= 255) ? v.map((x) => x / 255) : null;
  }
  m = RE_HSL.exec(t);
  if (m) return classicHsl(Number(m[1]), Number(m[2]), Number(m[3]));
  return null;
}

// --- the colour object ---------------------------------------------------------

const triple = (v) => (Array.isArray(v) ? v : [v.r, v.g, v.b]);
const channels = ([r, g, b]) => ({ r, g, b });
const WITH_KEYS = ['h', 's', 'l', 'weights'];

// A colour is always exactly what its coordinates and weights describe. One made from RGB, sRGB, linear light or
// a hex code keeps those exact values if the weights can reach it; if not, it is moved to the most colourful
// reachable colour at the same hue and lightness (s = 1), and `reachable` is false.
class Color {
  #hsl; #srgb; #weights; #reachable = true; #cache = {};

  constructor({ hsl, srgb }, weights) {
    this.#weights = Object.freeze(weights);
    if (hsl) {
      if (![hsl.h, hsl.s, hsl.l].every(Number.isFinite)) throw new Error('h, s and l must be finite numbers');
      this.#hsl = Object.freeze({ h: mod(hsl.h, 360), s: clamp(hsl.s, 0, 1), l: clamp(hsl.l, 0, 100) });
    } else {
      const { h, s, l } = fromSrgb(srgb, weights, { clamp: false });
      // within 1 %: the narrow peaks of sRGB at its primaries come out a little above s = 1
      this.#reachable = s <= 1.01;
      if (this.#reachable) {
        this.#srgb = srgb;
        this.#hsl = Object.freeze({ h, s: clamp(s, 0, 1), l });
      } else {
        this.#hsl = Object.freeze({ h, s: 1, l }); // out of reach: move to s = 1 at the same h and l
      }
    }
    Object.freeze(this);
  }

  /** mHSL coordinates { h, s, l } under the colour's weights. */
  get value() { return this.#hsl; }

  /** The weights [h, c, l] the coordinates refer to (as given, not normalised). */
  get weights() { return this.#weights; }

  #srgbArray() { return this.#srgb ?? (this.#cache.srgb ??= toSrgb(this.#hsl, this.#weights)); }

  /** Gamma-encoded sRGB { r, g, b }, 0–1, unrounded. */
  get srgb() { return channels(this.#srgbArray()); }

  /** Linear-light sRGB { r, g, b }, 0–1. */
  get linear() { return channels(this.#srgbArray().map(decode)); }

  /** 8-bit sRGB { r, g, b }, 0–255. */
  get rgb() { return channels(to8bit(this.#srgbArray())); }

  /** '#rrggbb', also what the colour turns into as a string. */
  get hex() { return toHex(this.#srgbArray()); }

  /** aLCh26 coordinates { l, c, h }: CAM16 lightness, CAM16 colourfulness, OKLab hue in degrees. */
  get alch() { return (this.#cache.alch ??= Object.freeze(alchFromLinear(this.#srgbArray().map(decode)))); }

  /** False if the colour it was made from lies beyond what the weights reach; it was then moved to s = 1 at the
   *  same hue and lightness. */
  get reachable() { return this.#reachable; }

  /** A new colour with some coordinates (or the weights) changed, e.g. color.with({ l: 30 }); the rest stay as
   *  they are. New weights keep the coordinates, so the colour changes; reweight() keeps the colour instead. */
  with(changes = {}) {
    const unknown = Object.keys(changes).filter((key) => !WITH_KEYS.includes(key));
    if (unknown.length) throw new Error(`with() takes h, s, l and weights, not ${unknown.join(', ')}`);
    const { weights, ...hsl } = changes;
    return new Color({ hsl: { ...this.value, ...hsl } }, weights === undefined ? this.#weights : checkWeights(weights));
  }

  /** The same colour, expressed under other weights (its s changes, h and l stay). If the weights can't reach
   *  it, the most colourful reachable colour at the same hue and lightness, with `reachable` false. */
  reweight(weights) { return new Color({ srgb: this.#srgbArray() }, checkWeights(weights)); }

  toString() { return this.hex; }
}

function checkWeights(weights = DEFAULT_WEIGHTS) {
  normaliseWeights(weights); // validates
  return [...weights];
}

function fromSrgbColor(srgb, weights) {
  const v = triple(srgb).map(Number);
  if (v.length !== 3 || !v.every((x) => Number.isFinite(x) && x >= -1e-9 && x <= 1 + 1e-9)) {
    throw new Error('sRGB needs three values from 0 to 1');
  }
  return new Color({ srgb: v }, checkWeights(weights));
}

function fromRgbColor(rgb, weights) {
  const v = triple(rgb).map(Number);
  if (v.length !== 3 || !v.every((x) => Number.isFinite(x) && x >= 0 && x <= 255)) {
    throw new Error('8-bit RGB needs three values from 0 to 255');
  }
  return new Color({ srgb: v.map((x) => x / 255) }, checkWeights(weights));
}

function fromHexColor(hex, weights) {
  if (!RE_HEX.test(String(hex).trim())) throw new Error(`not a hex colour: ${hex}`);
  return new Color({ srgb: parseSrgb(hex) }, checkWeights(weights));
}

function fromCssColor(css, weights) {
  const srgb = parseSrgb(css);
  if (!srgb) throw new Error(`not a CSS colour: ${css}`);
  return new Color({ srgb }, checkWeights(weights));
}

function fromLinearColor(linear, weights) {
  const v = triple(linear).map(Number);
  if (v.length !== 3 || !v.every((x) => Number.isFinite(x) && x >= -1e-9 && x <= 1 + 1e-9)) {
    throw new Error('linear sRGB needs three values from 0 to 1');
  }
  return new Color({ srgb: v.map(encode) }, checkWeights(weights));
}

/**
 * Make a colour from mHSL coordinates { h, s, l }, 8-bit RGB as { r, g, b } or [r, g, b], a hex code, or CSS
 * rgb() and hsl() (hsl() read as classic HSL). weights [h, c, l], each 0–1, default [0, 1, 0].
 * Gamma-encoded sRGB in 0–1 goes through mhsl.fromSrgb().
 */
export default function mhsl(input, weights) {
  if (input instanceof Color) return weights == null ? input : input.reweight(weights);
  if (typeof input === 'string') {
    const t = input.trim();
    return RE_HEX.test(t) ? fromHexColor(t, weights) : fromCssColor(t, weights);
  }
  if (Array.isArray(input)) return fromRgbColor(input, weights);
  if (input && typeof input === 'object') {
    if ('h' in input && 's' in input && 'l' in input) {
      return new Color({ hsl: { h: Number(input.h), s: Number(input.s), l: Number(input.l) } }, checkWeights(weights));
    }
    if ('r' in input && 'g' in input && 'b' in input) return fromRgbColor(input, weights);
  }
  throw new Error('cannot read this colour input');
}

mhsl.fromSrgb = fromSrgbColor;
mhsl.fromRgb = fromRgbColor;
mhsl.fromHex = fromHexColor;
mhsl.fromCss = fromCssColor;
mhsl.fromLinear = fromLinearColor;

export { Color };
