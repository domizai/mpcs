import { test } from 'node:test';
import assert from 'node:assert/strict';
import mhsl, { toSrgb, fromSrgb } from '../mhsl.js';

const close = (a, b, eps) => Math.abs(a - b) <= eps;

test('forms of a colour', () => {
  const col = mhsl({ h: 238, s: 1, l: 50 });
  assert.deepEqual(col.value, { h: 238, s: 1, l: 50 });
  assert.deepEqual(col.weights, [0, 1, 0]);
  assert.equal(col.hex, `${col}`);
  assert.match(col.hex, /^#[0-9a-f]{6}$/);
  for (const v of [...Object.values(col.srgb), ...Object.values(col.linear)]) assert.ok(v >= 0 && v <= 1);
});

test('inputs agree', () => {
  const ref = mhsl('#ff00ff').srgb;
  for (const x of ['ff00ff', '#f0f', 'rgb(255, 0, 255)', 'hsl(300, 100%, 50%)', [255, 0, 255], { r: 255, g: 0, b: 255 }]) {
    const s = mhsl(x).srgb;
    assert.ok(close(s.r, ref.r, 1e-12) && close(s.g, ref.g, 1e-12) && close(s.b, ref.b, 1e-12), String(x));
  }
  assert.deepEqual(mhsl.fromSrgb([1, 0, 1]).srgb, ref);
});

test('sRGB is kept exactly when reachable', () => {
  const c = mhsl.fromSrgb([0.123456789, 0.5, 0.987654321], [0, 1, 0]);
  assert.equal(c.reachable, true);
  assert.deepEqual(c.srgb, { r: 0.123456789, g: 0.5, b: 0.987654321 });
});

test('round trips through the coordinates', () => {
  for (const w of [[1, 1, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
    for (let i = 0; i < 25; i++) {
      const hsl = { h: (i * 47) % 360, s: 0.05 + (i % 9) / 10, l: 15 + ((i * 13) % 75) };
      const back = fromSrgb(toSrgb(hsl, w), w);
      assert.ok(close(back.l, hsl.l, 1e-6), `l ${back.l} ${hsl.l}`);
      assert.ok(close(back.s, hsl.s, 1e-4), `s ${back.s} ${hsl.s}`);
      assert.ok(close((((back.h - hsl.h + 180) % 360) + 360) % 360 - 180, 0, 1e-3), `h ${back.h} ${hsl.h}`);
    }
  }
});

test('with and reweight', () => {
  const col = mhsl({ h: 100, s: 0.6, l: 60 });
  assert.deepEqual(col.with({ l: 30 }).value, { h: 100, s: 0.6, l: 30 });
  // new weights in with(): same coordinates, other colour, as replace(weights=…) in Python
  const rw0 = col.with({ weights: [1, 0, 0] });
  assert.deepEqual(rw0.value, col.value);
  assert.deepEqual(rw0.weights, [1, 0, 0]);
  assert.notEqual(rw0.hex, col.hex);
  assert.deepEqual(rw0.srgb, mhsl(col.value, [1, 0, 0]).srgb);
  assert.deepEqual(col.with({ l: 30, weights: [1, 0, 0] }).value, { h: 100, s: 0.6, l: 30 });
  assert.deepEqual(col.with({}).weights, col.weights);
  assert.throws(() => col.with({ lightness: 30 }), /not lightness/);
  assert.throws(() => col.with({ weights: [2, 0, 0] }));
  const rw = col.reweight([1, 0, 0]);
  assert.deepEqual(rw.srgb, col.srgb);
  assert.ok(close(rw.value.l, 60, 1e-6));
  assert.deepEqual(mhsl({ h: 1, s: 1, l: 50 }, [1, 0, 0]).weights, [1, 0, 0]);
  assert.throws(() => mhsl({ h: 1, s: 1, l: 50 }, { h: 1, c: 0, l: 0 }));
});

test('reach', () => {
  assert.equal(mhsl.fromSrgb([0, 0, 1], [0, 1, 0]).reachable, true);
  const blue = mhsl.fromSrgb([0, 0, 1]).reweight([1, 0, 1]);
  assert.equal(blue.reachable, false);
  assert.equal(blue.value.s, 1);
  assert.notEqual(blue.hex, '#0000ff'); // moved to s = 1 at the same h and l
  const rebuilt = mhsl(blue.value, [1, 0, 1]).srgb; // a colour is what its coordinates say
  for (const k of ['r', 'g', 'b']) assert.ok(close(rebuilt[k], blue.srgb[k], 1e-9));
});

test('greys, white and black', () => {
  const g = mhsl('#808080').value;
  assert.equal(g.s, 0); assert.equal(g.h, 0);
  assert.deepEqual(mhsl({ h: 0, s: 1, l: 100 }).rgb, { r: 255, g: 255, b: 255 });
  assert.deepEqual(mhsl({ h: 0, s: 1, l: 0 }).rgb, { r: 0, g: 0, b: 0 });
});

test('clamping', () => {
  assert.deepEqual(mhsl({ h: 400, s: 1.5, l: 120 }).value, { h: 40, s: 1, l: 100 });
});

test('errors', () => {
  for (const bad of ['#12', 'rgb(300, 0, 0)', [1, 2], { h: 1 }, null]) assert.throws(() => mhsl(bad));
  assert.throws(() => mhsl.fromSrgb([1.2, 0, 0]));
  assert.throws(() => mhsl({ h: 1, s: 1, l: 50 }, [2, 0, 0]));
});

test('the default weights keep every input', () => {
  for (const code of ['#0000ff', '#ff0000', '#00ff00', '#ffff00', '#ff00ff', '#00ffff', '#ffffff', '#000000', '#3780a6']) {
    const col = mhsl(code);
    assert.ok(col.reachable && col.hex === code, code);
  }
});
