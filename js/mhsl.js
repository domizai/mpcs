// mHSL 0.1.0
// An HSL-like colour space for colour pickers, with weights that set what saturation is kept even across,
// and its device-independent base space aLCh26.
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

import { THETA_COUNT, THETA_STEP, ELL, LOG_MIN, LOG_MAX, KNOT_THETA, KNOT_H, CMAX_B64 } from './mhsl-table.js';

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

function xyzOf(l, c, h) {
  const theta = mod(h, 360);
  if (c <= 1e-9) {
    cam16Pre(l, 0);
    cam16Post(theta);
    return;
  }
  cam16Pre(l, c);
  const k = Math.floor(theta), f = theta - k;
  let hJ = mod(theta + START[k] + f * (START[k + 1] - START[k]), 360);
  let slope = START_SLOPE[k] + f * (START_SLOPE[k + 1] - START_SLOPE[k]) || 1, prevH = 0, prevErr = 0;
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

// aLCh26 (l, c, h) into linear-light sRGB, unclipped.
function linearOf(l, c, h) {
  xyzOf(l, c, h);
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

const LOGC = (() => {
  const bin = atob(CMAX_B64);
  const view = new DataView(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) view.setUint8(i, bin.charCodeAt(i));
  const out = new Float64Array(NT * NE);
  const floor = Math.log(1e-6); // log colourfulness is floored here, as in the reference implementation
  for (let k = 0; k < NT * NE; k++) {
    const q = view.getUint16(2 * k, true);
    out[k] = q === 0 ? floor : Math.max(floor, LOG_MIN + ((q - 1) / 65534) * (LOG_MAX - LOG_MIN));
  }
  for (let i = 0; i < NT; i++) out[i * NE] = floor; // ℓ = 0 is black
  return out;
})();
const HAS_COLOUR = (() => {
  const bin = atob(CMAX_B64);
  const out = new Uint8Array(NT * NE);
  for (let k = 0; k < NT * NE; k++) out[k] = (bin.charCodeAt(2 * k) | bin.charCodeAt(2 * k + 1)) !== 0 ? 1 : 0;
  for (let i = 0; i < NT; i++) out[i * NE] = 0;
  return out;
})();

function logaddexp(a, b) {
  if (a === -Infinity) return b;
  if (b === -Infinity) return a;
  return a > b ? a + Math.log1p(Math.exp(b - a)) : b + Math.log1p(Math.exp(a - b));
}

// G[k] = log Σ_{t=0}^{W-1} exp(U[k−t] − κ t), exact for k ≥ W − 1 (block decomposition, no subtraction)
function windowLse(U, kappa, W) {
  const m = U.length, G = new Float64Array(m), P = new Float64Array(m), Q = new Float64Array(m);
  for (let start = 0; start < m; start += W) {
    const end = Math.min(start + W, m);
    let run = -Infinity;
    for (let k = start; k < end; k++) P[k] = run = logaddexp(U[k], run - kappa);
    if (end - start === W) {
      run = -Infinity;
      for (let k = end - 1; k >= start; k--) Q[k] = run = logaddexp(U[k] - kappa * (end - 1 - k), run);
    }
  }
  for (let k = 0; k < m; k++) {
    const j = k % W;
    G[k] = j === W - 1 || k < W ? P[k] : logaddexp(P[k], Q[k - W + 1] - kappa * (j + 1));
  }
  return G;
}

function hueEnvelope(logc, s) {
  const out = new Float64Array(NT * NE);
  const h = NT >> 1;
  const kappa = ((K * (1 - s)) / s) * (THETA_STEP / TAU);
  const ext1 = new Float64Array(NT + h), ext2 = new Float64Array(NT + h - 1), ur = new Float64Array(NT);
  for (let j = 0; j < NE; j++) {
    for (let i = 0; i < NT; i++) ur[i] = -logc[mod(-i, NT) * NE + j] / TAU;
    for (let k = 0; k < NT + h; k++) ext1[k] = -logc[mod(k - h, NT) * NE + j] / TAU;
    for (let k = 0; k < NT + h - 1; k++) ext2[k] = ur[mod(k - (h - 1), NT)];
    const fwd = windowLse(ext1, kappa, h + 1);
    const bwd = windowLse(ext2, kappa, h - 1);
    for (let i = 0; i < NT; i++) {
      const f = fwd[i + h];
      const b = bwd[mod(-i - 1, NT) + h - 1] - kappa;
      out[i * NE + j] = Math.min(-TAU * logaddexp(f, b), logc[i * NE + j]);
    }
  }
  return out;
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

const SURFACES = new Map();
let lastWeights = null, lastSurface = null;   // the last weights asked for, as given, so a run skips the key

function surface(weights = DEFAULT_WEIGHTS) {
  if (lastWeights && weights && weights[0] === lastWeights[0] && weights[1] === lastWeights[1]
    && weights[2] === lastWeights[2] && weights.length === 3) return lastSurface;
  const table = surfaceFor(weights);
  lastWeights = weights ? [...weights] : null;
  lastSurface = table;
  return table;
}

function surfaceFor(weights) {
  const w = normaliseWeights(weights);
  const key = w.map((x) => x.toFixed(12)).join(',');
  let table = SURFACES.get(key);
  if (table) return table;
  const [sTh, sL] = strengths(w);
  const logc = LOGC;
  const logct = sTh <= 0 ? logc : hueEnvelope(logc, sTh);
  const c1 = new Float64Array(NT * NE);
  const lo = new Float64Array(NT).fill(Infinity), hi = new Float64Array(NT).fill(-Infinity);
  if (sL > 0) {
    for (let i = 0; i < NT; i++) for (let j = 0; j < NE; j++) {
      if (ELL[j] >= BAND[0] && ELL[j] <= BAND[1]) {
        const v = logct[i * NE + j];
        if (v < lo[i]) lo[i] = v;
        if (v > hi[i]) hi[i] = v;
      }
    }
  }
  for (let i = 0; i < NT; i++) {
    const logP = (1 - sL) * hi[i] + sL * lo[i];
    for (let j = 0; j < NE; j++) {
      const k = i * NE + j;
      if (!HAS_COLOUR[k]) { c1[k] = 0; continue; }
      let v = logct[k];
      if (sL > 0) {
        const m = Math.min(v, logP);
        v = m - TAU * Math.log(Math.exp(-(v - m) / TAU) + Math.exp(-(logP - m) / TAU));
      }
      const x = clamp((100 - ELL[j]) / TOP_TAPER, 0, 1);
      c1[k] = Math.exp(Math.min(v, logc[k])) * x * x * (3 - 2 * x);
    }
  }
  table = new Float64Array(NT * NE); // each hue takes the larger of itself and its neighbour (keeps narrow peaks)
  for (let i = 0; i < NT; i++) {
    const n = ((i + 1) % NT) * NE;
    for (let j = 0; j < NE; j++) table[i * NE + j] = Math.max(c1[i * NE + j], c1[n + j]);
  }
  if (SURFACES.size > 32) SURFACES.delete(SURFACES.keys().next().value);
  SURFACES.set(key, table);
  return table;
}

function c1At(table, theta, ell) {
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
  return (1 - wt) * (1 - we) * table[i0 * NE + j0] + wt * (1 - we) * table[i1 * NE + j0]
    + (1 - wt) * we * table[i0 * NE + j1] + wt * we * table[i1 * NE + j1];
}

// --- conversions ------------------------------------------------------------

const inSrgb3 = (r, g, b, tol = 1e-3) => {
  const top = Math.max(r, g, b);
  return Number.isFinite(r + g + b) && Math.min(r, g, b) >= -tol * Math.max(top, 0) && top <= 1 + tol;
};
const inSrgbLin = () => inSrgb3(LIN[0], LIN[1], LIN[2]);
const fin01 = (x) => (Number.isFinite(x) ? clamp(x, 0, 1) : 0);

/** mHSL { h, s, l } to linear-light sRGB [r, g, b], 0–1. s and l are clamped, h wraps. */
export function toLinear({ h, s, l }, weights) {
  const ell = ellOfL(clamp(l, 0, 100));
  const theta = thetaOfHue(h / 360);
  const c = clamp(s, 0, 1) * c1At(surface(weights), theta, ell);
  linearOf(ell, c, theta);
  if (!inSrgbLin()) {
    // rare points outside sRGB (near black, at the peaks of the primaries): lower the colourfulness at the same
    // hue and lightness until the colour fits and keeps its hue, instead of clipping channels
    linearOf(ell, 0, theta);
    let lo = 0, hi = 1, best = [LIN[0], LIN[1], LIN[2]];
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      linearOf(ell, mid * c, theta);
      let ok = inSrgbLin();
      if (ok && mid * c >= 0.5) ok = Math.abs(wrap180(oklabHueOf(XYZ[0], XYZ[1], XYZ[2]) - theta)) < 1;
      if (ok) { best = [LIN[0], LIN[1], LIN[2]]; lo = mid; } else hi = mid;
    }
    return best.map(fin01);
  }
  return [fin01(LIN[0]), fin01(LIN[1]), fin01(LIN[2])];
}

/** mHSL { h, s, l } to gamma-encoded sRGB [r, g, b], 0–1. */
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

  /** A new colour with some coordinates changed, e.g. color.with({ l: 30 }). Same weights. */
  with(changes) { return new Color({ hsl: { ...this.value, ...changes } }, this.#weights); }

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
