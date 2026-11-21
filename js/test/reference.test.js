// mhsl.js against the Python package (reference values in golden.json, written by tools/make-golden.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { alchFromLinear, decode, toSrgb, fromSrgb } from '../mhsl.js';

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
