// Writes the constants and tables of glsl/mhsl-chroma.glsl from js/mhsl-chroma.js, between its BEGIN GENERATED and
// END GENERATED lines, so that the shader works with the very numbers the module works with.
//
//   matrices  linear sRGB to XYZ and its exact inverse, the rounded inverse of IEC 61966-2-1 (with which the gamut
//             table was made), CAM16's M16 and its inverse, and OKLab's two matrices
//   cam16     the constants of aLCh26's viewing condition
//   knots     the 40 Munsell hue knots of the H axis, sorted and unwrapped, with one more at each end
//   start     where the hue solve starts, every 5° of OKLab hue (the module keeps them every 1°)
//   corners   the six corners of sRGB on the S = 1 surface, and how much the table falls short of each
//
// The module doesn't export these, so this script loads its source with one more export line.
//
// Usage (from the repository root):
//   node glsl/tools/build-chroma.mjs          # rewrite the block
//   node glsl/tools/build-chroma.mjs --check  # exit 1 if it is out of date

import { readFileSync, writeFileSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
const SHADER = new URL('glsl/mhsl-chroma.glsl', ROOT);
const MODULE = new URL('js/mhsl-chroma.js', ROOT);
const BEGIN = '// BEGIN GENERATED', END = '// END GENERATED';

const source = readFileSync(MODULE, 'utf8') + `
export const __internals = {
  M16, M16_INV, OK_M1, OK_M2, RGB_TO_XYZ, X: invert3(RGB_TO_XYZ),
  T: [[T00, T01, T02], [T10, T11, T12], [T20, T21, T22]],
  D_RGB, F_L, F_L4, N_BB, CZ, A_W, T_FACTOR, KT, KH, START, START_SLOPE, ELL_WHITE: ELL_GREY[ELL_GREY.length - 1],
  corners,
};
`;
const I = (await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'))).__internals;

// A float literal that reads back as the same double, always with a dot (1.0, 2.5e-7).
function lit(x) {
  if (!Number.isFinite(x)) throw new Error(`not a finite number: ${x}`);
  let s = String(x);
  if (s.includes('e')) {
    const [m, e] = s.split('e');
    s = (m.includes('.') ? m : m + '.0') + 'e' + e;
  } else if (!s.includes('.')) s += '.0';
  return s;
}

const lines = [];
const constant = (name, x, note = '') => lines.push(`const float ${name} = ${lit(x)};${note ? `  // ${note}` : ''}`);
const matrix = (prefix, m, rows = [0, 1, 2]) => {
  for (const i of rows) for (let j = 0; j < 3; j++) constant(`MHSL_${prefix}${i}${j}_`, m[i][j]);
};
const table = (name, values, per = 4) => {
  const rows = [];
  for (let i = 0; i < values.length; i += per) rows.push('\t' + values.slice(i, i + per).map(lit).join(', '));
  lines.push(`const float ${name}[${values.length}] = float[${values.length}](\n${rows.join(',\n')}\n);`);
};

lines.push(`${BEGIN} (glsl/tools/build-chroma.mjs, from js/mhsl-chroma.js; don't edit)`);
constant('MHSL_DEG_', Math.PI / 180);
lines.push('// linear sRGB to XYZ (white Y = 1), its exact inverse, and the rounded inverse with which the table was made');
matrix('R', I.RGB_TO_XYZ);
matrix('X', I.X);
matrix('T', I.T);
lines.push('// CAM16: M16, its inverse and the viewing condition of aLCh26');
matrix('M', I.M16);
matrix('I', I.M16_INV);
constant('MHSL_DR_', I.D_RGB[0]);
constant('MHSL_DG_', I.D_RGB[1]);
constant('MHSL_DB_', I.D_RGB[2]);
constant('MHSL_FL_', I.F_L, 'F_L');
constant('MHSL_FL4_', I.F_L4, 'F_L^¼');
constant('MHSL_NBB_', I.N_BB, 'N_bb = N_cb');
constant('MHSL_CZ_', I.CZ, 'c · z');
constant('MHSL_AW_', I.A_W, 'A_w');
constant('MHSL_TF_', I.T_FACTOR, '(1.64 − 0.29^n)^0.73');
constant('MHSL_ELL_WHITE_', I.ELL_WHITE, 'aLCh26 lightness of white, where L = 100');
lines.push("// OKLab: XYZ to LMS, and the rows of LMS' (cube roots) to a and b");
matrix('O', I.OK_M1);
matrix('Q', I.OK_M2, [1, 2]);
lines.push('// The Munsell hue knots: OKLab hue (degrees) and H (0–1), sorted, unwrapped, one more at each end.');
table('MHSL_KT_', I.KT);
table('MHSL_KH_', I.KH);
lines.push('// Where the hue solve starts: CAM16 hue minus OKLab hue, and the slope of OKLab hue against CAM16 hue, at');
lines.push('// OKLab hue 0°, 5°, …, 360°, for lightness 50 and colourfulness 30.');
const every5 = (a) => Array.from({ length: 73 }, (_, k) => a[5 * k]);
table('MHSL_START_', every5(I.START));
table('MHSL_SLOPE_', every5(I.START_SLOPE));
lines.push('// The six corners of sRGB (red, yellow, green, cyan, blue, magenta): OKLab hue, lightness, the lightness step');
lines.push('// of the table there, and how much colourfulness the table falls short of the corner by.');
const k = I.corners();
table('MHSL_CORNER_', k.theta.flatMap((_, i) => [k.theta[i], k.ell[i], k.step[i], k.short[i]]));
lines.push(END);
const block = lines.join('\n');

const shader = readFileSync(SHADER, 'utf8');
const a = shader.indexOf(BEGIN), b = shader.indexOf(END);
if (a < 0 || b < a) throw new Error(`${SHADER.pathname} has no ${BEGIN} … ${END} block`);
const next = shader.slice(0, a) + block + shader.slice(b + END.length);

if (process.argv.includes('--check')) {
  if (next !== shader) {
    console.error('glsl/mhsl-chroma.glsl is out of date: run node glsl/tools/build-chroma.mjs');
    process.exit(1);
  }
  console.log('glsl/mhsl-chroma.glsl is up to date');
} else {
  writeFileSync(SHADER, next);
  console.log(`wrote ${block.split('\n').length} generated lines into glsl/mhsl-chroma.glsl`);
}
