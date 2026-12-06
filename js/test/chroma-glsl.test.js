// glsl/mhsl-chroma.glsl, evaluated as JavaScript, against mhsl-chroma.js and against the shader dialect of color-space.
// The dialect (scalar maths, no ternaries, no uniforms) turns into JavaScript by a few substitutions, so the shader's
// own code runs here in doubles. The GPU, in floats, is tested by glsl/test/chroma.html.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as chroma from '../mhsl-chroma.js';

const SOURCE = readFileSync(new URL('../../glsl/mhsl-chroma.glsl', import.meta.url), 'utf8');
const CHUNK = SOURCE.slice(SOURCE.indexOf('// BEGIN CHUNK'), SOURCE.indexOf('// END CHUNK'));
const G = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url)));
const REF = G.weights['[0, 1, 0]'];

// The dialect as JavaScript: vectors are { x, y, z } objects, functions and declarations lose their types.
function toJs(src) {
  return src
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\bconst\s+float\s+(\w+)\s*\[\s*\d+\s*\]\s*=\s*float\s*\[\s*\d+\s*\]\s*\(/g, 'const $1 = __arr(')
    .replace(/\b(?:vec[234]|float|int)\s+(\w+)\s*\(([^)]*)\)\s*{/g, (_, name, params) =>
      `function ${name}(${params.split(',').map((p) => p.trim().split(/\s+/).pop()).join(', ')}) {`)
    .replace(/\bconst\s+(?:float|int|vec[234])\s+(\w+)\s*=/g, 'const $1 =')
    .replace(/\b(?:float|int|vec[234])\s+(\w+)\s*=/g, 'let $1 =');
}
const BUILTINS = {
  vec2: (x, y) => ({ x, y }), vec3: (x, y, z) => ({ x, y, z }), vec4: (x, y, z, w) => ({ x, y, z, w }),
  __arr: (...v) => v, float: (x) => x, int: (x) => Math.trunc(x),
  pow: Math.pow, abs: Math.abs, sign: Math.sign, floor: Math.floor, sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos,
  min: Math.min, max: Math.max, clamp: (x, a, b) => Math.min(Math.max(x, a), b),
  atan: (y, x) => (x === undefined ? Math.atan(y) : Math.atan2(y, x)),
};
const js = toJs(SOURCE);
const names = [...new Set([...js.matchAll(/function (\w+)/g)].map((m) => m[1]))];
const S = new Function(...Object.keys(BUILTINS), `${js}; return { ${names.join(', ')} };`)(...Object.values(BUILTINS));
const v3 = ([x, y, z]) => ({ x, y, z });
const arr = (o) => [o.x, o.y, o.z];
const angle = (a, b) => Math.abs((((a - b + 180) % 360) + 360) % 360 - 180);
const chromatic = (rgb) => Math.max(...rgb) - Math.min(...rgb) > 1e-3;

test('the generated constants are those of mhsl-chroma.js', () => {
  execFileSync(process.execPath, [new URL('../../glsl/tools/build-chroma.mjs', import.meta.url).pathname, '--check']);
});

test('the chunk keeps to the dialect of color-space', () => {
  assert.ok(CHUNK.includes('vec3 lrgb_mhsl('), 'BEGIN CHUNK or END CHUNK is missing');
  const bad = [];
  if (/\?/.test(CHUNK)) bad.push('a ternary');
  if (/\bmod\s*\(/.test(CHUNK)) bad.push('mod(), not mod_()');
  if (/\batan\s*\(/.test(CHUNK)) bad.push('atan(), not atan2_()');
  if (/[-+*/]\s*vec[234]\s*\(/.test(CHUNK)) bad.push('vector arithmetic');
  if (/\buniform\b|#\s*(?:define|if|version)/.test(CHUNK)) bad.push('a uniform or a preprocessor line');
  for (const m of CHUNK.matchAll(/\b(?:vec[234]|float|int)\s+(\w+)\s*\(([^)]*)\)\s*{/g)) {
    const [, name, params] = m;
    if (!/^mhsl_\w+_$/.test(name) && !['lrgb_mhsl', 'mhsl_lrgb'].includes(name)) bad.push(`function ${name} isn't prefixed`);
    // the body, up to the next function, must not assign to a parameter
    const body = CHUNK.slice(m.index + m[0].length).split(/\n(?:vec[234]|float|int) \w+\(/)[0];
    for (const p of params.split(',').map((x) => x.trim().split(/\s+/).pop()).filter(Boolean)) {
      if (new RegExp(`(?:^|[^.\\w])${p}\\s*(?:[-+*/]?=)(?!=)`).test(body)) bad.push(`${name} assigns to its parameter ${p}`);
    }
  }
  for (const m of CHUNK.matchAll(/\bconst\s+float\s+(\w+)/g)) if (!/^MHSL_\w+_$/.test(m[1])) bad.push(`constant ${m[1]} isn't prefixed`);
  assert.deepEqual(bad, []);
});

test('from sRGB as mhsl-chroma.js', () => {
  let dh = 0, ds = 0, dl = 0;
  for (const rgb of G.srgb) {
    const [h, s, l] = arr(S.mhslFromSrgb(v3(rgb)));
    const e = chroma.fromSrgb(rgb);
    if (chromatic(rgb)) dh = Math.max(dh, angle(h, e.h));
    ds = Math.max(ds, Math.abs(s - e.s));
    dl = Math.max(dl, Math.abs(l - e.l));
  }
  assert.ok(ds < 2e-6 && dh < 1e-9 && dl < 1e-9, `s ${ds} h ${dh} l ${dl}`);
});

// Next to white, no colour this weak has exactly the hue asked for, and each implementation stops its search for it
// somewhere else: the shader, mhsl-chroma.js and the Python package differ by up to 2 × 10⁻⁴ there.
test('to sRGB as mhsl-chroma.js, and as the Python package', () => {
  let d = 0, dPy = 0;
  G.hsl.forEach(([h, s, l], i) => {
    const got = arr(S.mhslToSrgb(v3([h, s, l])));
    const e = chroma.toSrgb({ h, s, l });
    got.forEach((x, k) => {
      d = Math.max(d, Math.abs(x - e[k]));
      dPy = Math.max(dPy, Math.abs(x - REF.to_srgb[i][k]));
    });
  });
  assert.ok(d < 5e-4 && dPy < 5e-4, `against mhsl-chroma.js ${d}, against Python ${dPy}`);
});

// The shader finds each node's gamut edge from its neighbour's, the module from 0 and 160. Both stop within 10⁻⁶ of
// it, so s at the corners, exactly 1 in the module, is 1 to within 10⁻⁶ in the shader.
test('the six corners of sRGB have s = 1, and black and white are greys', () => {
  for (const rgb of [[1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1]]) {
    const s = S.mhslFromSrgb(v3(rgb)).y;
    assert.ok(Math.abs(s - 1) < 1e-6, `${rgb}: s ${s}`);
  }
  const [hb, sb, lb] = arr(S.mhslFromSrgb(v3([0, 0, 0])));
  assert.ok(hb === 0 && sb === 0 && Math.abs(lb) < 1e-12, `black ${[hb, sb, lb]}`);
  assert.deepEqual(arr(S.mhslFromSrgb(v3([1, 1, 1]))), [0, 0, 100]);
  for (const l of [0, 100]) {
    const got = arr(S.mhslToSrgb(v3([123, 0.7, l]))), e = chroma.toSrgb({ h: 123, s: 0.7, l });
    assert.ok(got.every((x, k) => Math.abs(x - e[k]) < 1e-12), `l ${l}: ${got} against ${e}`);
  }
});

// On the edge of sRGB, s comes out within 10⁻⁶ of 1 and may be clamped, which moves the colour back by as little.
test('round trip from sRGB and back, in the shader', () => {
  let inside = 0, edge = 0;
  for (const rgb of G.srgb) {
    const hsl = S.mhslFromSrgb(v3(rgb));
    const s = chroma.fromSrgb(rgb, { clamp: false }).s;
    if (s > 1) continue;                                              // beyond reach, next to white
    const d = Math.max(...arr(S.mhslToSrgb(hsl)).map((x, k) => Math.abs(x - rgb[k])));
    if (s < 1 - 1e-5) inside = Math.max(inside, d); else edge = Math.max(edge, d);
  }
  assert.ok(inside < 1e-9 && edge < 1e-5, `max difference ${inside} inside sRGB, ${edge} on its edge`);
});

test('a hue past one turn is the same hue', () => {
  for (const [h, s, l] of [[10, 0.8, 50], [200, 1, 70], [300, 0.3, 30]]) {
    const ref = arr(S.mhslToSrgb(v3([h, s, l])));
    for (const turn of [-720, -360, 360, 720]) {
      arr(S.mhslToSrgb(v3([h + turn, s, l]))).forEach((x, k) => assert.ok(Math.abs(x - ref[k]) < 1e-9, `h ${h + turn}`));
    }
  }
});
