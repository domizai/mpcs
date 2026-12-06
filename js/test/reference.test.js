// mhsl.js against the Python package (reference values in golden.json, written by tools/make-golden.py, and
// in reference-values.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { alchFromLinear, alchToXyz, alchToLinear, decode, srgb, toSrgb, fromSrgb } from '../mhsl.js';

const G = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url)));
const angle = (a, b) => Math.abs((((a - b + 180) % 360) + 360) % 360 - 180);

test('aLCh26 matches', () => {
  let dl = 0, dc = 0, dh = 0;
  G.srgb.forEach((rgb, i) => {
    const a = alchFromLinear(rgb.map(decode)), [l, c, h] = G.alch[i];
    dl = Math.max(dl, Math.abs(a.l - l)); dc = Math.max(dc, Math.abs(a.c - c));
    if (c > 1e-3) dh = Math.max(dh, angle(a.h, h));
  });
  assert.ok(dl < 1e-9 && dc < 1e-9 && dh < 1e-6, `l ${dl} c ${dc} h ${dh}`);
});

test('aLCh26 to XYZ gives back the XYZ of the sRGB colours', () => {
  let d = 0;
  G.srgb.forEach((rgb, i) => {
    const [l, c, h] = G.alch[i], lin = rgb.map(decode);
    const xyz = srgb.rgbToXyz.map((row) => row[0] * lin[0] + row[1] * lin[1] + row[2] * lin[2]);
    alchToXyz({ l, c, h }).forEach((x, k) => { d = Math.max(d, Math.abs(x - xyz[k])); });
  });
  assert.ok(d < 1e-9, `max difference ${d}`);
});

// Next to black, much colourfulness: the hue search misses h, as no real colour is there.
test('aLCh26 to XYZ is NaN where no real colour is, as in the Python package', () => {
  for (const [l, c, h] of [[0.5, 90, 285], [2, 90, 285]]) {
    assert.ok(alchToXyz({ l, c, h }).every(Number.isNaN) && alchToLinear({ l, c, h }).every(Number.isNaN), `(${l}, ${c}, ${h})`);
  }
  for (const [l, c, h] of [[50, 30, 30], [60, 0, 0], [0.94, 60, 30]]) assert.ok(alchToXyz({ l, c, h }).every(Number.isFinite));
});

test('aLCh26 to XYZ matches reference-values.md', () => {
  const md = readFileSync(new URL('../../reference-values.md', import.meta.url), 'utf8');
  const section = md.split('## aLCh26: aLCh26 to XYZ')[1].split('\n## ')[0];
  const rows = section.split('\n').filter((line) => /^\| \d/.test(line)).map((line) => line.split('|').slice(1, 7).map(Number));
  assert.equal(rows.length, 6);
  for (const [l, c, h, ...xyz] of rows) {
    alchToXyz({ l, c, h }).forEach((x, k) => assert.ok(Math.abs(x - xyz[k]) < 1e-6, `(${l}, ${c}, ${h}): ${x} against ${xyz[k]}`));
  }
});

for (const [key, ref] of Object.entries(G.weights)) {
  const w = JSON.parse(key);
  test(`to sRGB matches, weights ${key}`, () => {
    let d = 0;
    G.hsl.forEach(([h, s, l], i) => {
      const out = toSrgb({ h, s, l }, w);
      out.forEach((x, k) => { d = Math.max(d, Math.abs(x - ref.to_srgb[i][k])); });
    });
    assert.ok(d < 5e-4, `max difference ${d}`);
  });
  test(`from sRGB matches, weights ${key}`, () => {
    let dh = 0, ds = 0, dl = 0;
    G.srgb.forEach((rgb, i) => {
      const [h, s, l] = ref.from_srgb[i];
      const out = fromSrgb(rgb, w, { clamp: false });
      if (Math.max(...rgb) - Math.min(...rgb) > 1e-3) {
        dh = Math.max(dh, angle(out.h, h));
        if (s >= 0) ds = Math.max(ds, Math.abs(out.s - s));
      }
      dl = Math.max(dl, Math.abs(out.l - l));
    });
    assert.ok(dh < 1e-4 && ds < 1e-3 && dl < 1e-6, `h ${dh} s ${ds} l ${dl}`);
  });
}
