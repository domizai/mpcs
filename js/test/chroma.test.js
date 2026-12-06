// mhsl-chroma.js against the Python package (reference values in golden.json, weights [0, 1, 0]) and against mhsl.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as chroma from '../mhsl-chroma.js';
import * as min from '../mhsl-chroma.min.js';
import { fromSrgb as fullFromSrgb } from '../mhsl.js';

const G = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url)));
const REF = G.weights['[0, 1, 0]'];
const angle = (a, b) => Math.abs((((a - b + 180) % 360) + 360) % 360 - 180);
const chromatic = (rgb) => Math.max(...rgb) - Math.min(...rgb) > 1e-3;

test('from sRGB matches the Python package to 10⁻⁵', () => {
  let dh = 0, ds = 0, dl = 0;
  G.srgb.forEach((rgb, i) => {
    const [h, s, l] = REF.from_srgb[i];
    const out = chroma.fromSrgb(rgb, { clamp: false });
    if (chromatic(rgb)) {
      dh = Math.max(dh, angle(out.h, h));
      if (s >= 0) ds = Math.max(ds, Math.abs(out.s - s));
    }
    dl = Math.max(dl, Math.abs(out.l - l));
  });
  assert.ok(ds < 1e-5 && dh < 1e-6 && dl < 1e-9, `s ${ds} h ${dh} l ${dl}`);
});

// The same bound as mhsl.js: near white, both JavaScript modules differ from Python by up to 2 × 10⁻⁴ in rare colours.
test('to sRGB matches the Python package', () => {
  let d = 0;
  G.hsl.forEach(([h, s, l], i) => {
    chroma.toSrgb({ h, s, l }).forEach((x, k) => { d = Math.max(d, Math.abs(x - REF.to_srgb[i][k])); });
  });
  assert.ok(d < 5e-4, `max difference ${d}`);
});

test('the six corners of sRGB have s = 1', () => {
  for (const rgb of [[1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1]]) {
    const { s } = chroma.fromSrgb(rgb, { clamp: false });
    assert.ok(Math.abs(s - 1) < 1e-9, `${rgb}: s ${s}`);
  }
});

test('round trip from sRGB and back', () => {
  let d = 0;
  for (const rgb of G.srgb) {
    const hsl = chroma.fromSrgb(rgb, { clamp: false });
    if (hsl.s > 1) continue;                      // beyond reach, next to white
    chroma.toSrgb(hsl).forEach((x, k) => { d = Math.max(d, Math.abs(x - rgb[k])); });
  }
  assert.ok(d < 1e-9, `max difference ${d}`);
});

// mhsl.js reads the gamut edge from a table of 16-bit logarithms, so it differs from the Python package slightly more.
test('close to mhsl.js at weights [0, 1, 0]', () => {
  let ds = 0;
  for (const rgb of G.srgb) {
    if (!chromatic(rgb)) continue;
    ds = Math.max(ds, Math.abs(chroma.fromSrgb(rgb).s - fullFromSrgb(rgb, [0, 1, 0]).s));
  }
  assert.ok(ds < 1e-4, `s ${ds}`);
});

test('aLCh26 to XYZ is NaN where no real colour is', () => {
  for (const [l, c, h] of [[0.5, 90, 285], [2, 90, 285]]) {
    assert.ok(chroma.alchToXyz({ l, c, h }).every(Number.isNaN) && chroma.alchToLinear({ l, c, h }).every(Number.isNaN));
  }
  assert.ok(chroma.alchToXyz({ l: 50, c: 30, h: 30 }).every(Number.isFinite));
});

test('weights are refused', () => {
  assert.throws(() => chroma.toSrgb({ h: 0, s: 1, l: 50 }, [1, 0, 0]), /fixed weights/);
  assert.throws(() => chroma.fromSrgb([1, 0, 0], [0, 1, 0]), /fixed weights/);
  assert.deepEqual([...chroma.WEIGHTS], [0, 1, 0]);
});

test('minified build behaves like the source', () => {
  assert.deepEqual(Object.keys(min).sort(), Object.keys(chroma).sort());
  for (let i = 0; i < 40; i++) {
    const hsl = { h: (i * 37) % 360, s: (i % 11) / 10, l: (i * 7) % 101 };
    assert.deepEqual(min.toSrgb(hsl), chroma.toSrgb(hsl));
    const rgb = [(i * 29 % 256) / 255, (i * 53 % 256) / 255, (i * 97 % 256) / 255];
    assert.deepEqual(min.fromSrgb(rgb), chroma.fromSrgb(rgb));
  }
});
