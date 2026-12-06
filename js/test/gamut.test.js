// Gamuts as plug-ins: sRGB by default, Display P3 from mhsl-p3.js, passed in the options as { gamut }.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import mhsl, { srgb, toSrgb, toLinear, toChannels, fromSrgb, fromLinear, fromChannels, alchFromLinear, alchToXyz, gamutEdge, decode } from '../mhsl.js';
import p3 from '../mhsl-p3.js';

const close = (a, b, tol) => Math.abs(a - b) <= tol;
const P3 = { gamut: p3 };

const invert = ([[a, b, c], [d, e, f], [g, h, i]]) => {
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
  return [[A, c * h - b * i, b * f - c * e], [B, a * i - c * g, c * d - a * f], [C, b * g - a * h, a * e - b * d]]
    .map((row) => row.map((x) => x / det));
};

test('gamutEdge is the largest colourfulness inside the gamut', () => {
  for (const gamut of [srgb, p3]) {
    const T = invert(gamut.rgbToXyz);
    // inside with the conversions' tolerance
    const inside = (l, c, h) => {
      const xyz = alchToXyz({ l, c, h }), rgb = T.map((r) => r[0] * xyz[0] + r[1] * xyz[1] + r[2] * xyz[2]);
      const top = Math.max(...rgb);
      return Math.min(...rgb) >= -1e-3 * Math.max(top, 0) && top <= 1.001;
    };
    for (let l = 5; l <= 100; l += 5) for (let h = 0; h < 360; h += 5) {
      const c = gamutEdge(l, h, { gamut });
      assert.ok(inside(l, c * (1 - 1e-6), h) && !inside(l, c * (1 + 1e-6) + 1e-6, h), `${gamut.name}, l ${l}, h ${h}: ${c}`);
    }
  }
  assert.equal(gamutEdge(0, 30), 0);
  assert.equal(gamutEdge(50, 400), gamutEdge(50, 40));
  assert.ok(gamutEdge(50, 140, P3) > gamutEdge(50, 140));
});

test('sRGB is the default gamut', () => {
  for (const w of [[0, 1, 0], [1, 0, 0], [1, 1, 1]]) {
    const hsl = { h: 238, s: 0.8, l: 50 };
    assert.equal(mhsl(hsl, w, { gamut: srgb }).hex, mhsl(hsl, w).hex);
    assert.equal(mhsl(hsl, w, { gamut: mhsl.srgb }).gamut, srgb);
    assert.equal(mhsl(hsl, w).gamut, srgb);
    assert.deepEqual(toChannels(hsl, w), toSrgb(hsl, w));
    const c = mhsl(hsl, w);
    assert.deepEqual(c.channels, c.srgb);
    assert.equal(c.css, c.hex);
  }
  assert.equal(String(mhsl('#3780a6')), '#3780a6');
});

test('P3: the default weights keep every P3 colour', () => {
  for (const v of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1], [0, 0, 0], [0.3, 0.6, 0.2]]) {
    const col = mhsl.fromChannels(v, undefined, P3);
    assert.ok(col.reachable, String(v));
    assert.deepEqual(col.channels, { r: v[0], g: v[1], b: v[2] });
    // rebuilt from the coordinates, only colours up to s = 1 come back exactly; the corners lie at s = 1
    if (fromChannels(v, [0, 1, 0], { ...P3, clamp: false }).s > 1 + 1e-9) continue;
    const back = mhsl(col.value, undefined, P3).channels;
    // within 10⁻⁴: white comes back as 0.99993 in blue, in sRGB too, since aLCh26's white (0.95047, 1, 1.08883)
    // and that of the sRGB matrix (0.9505, 1, 1.089) differ in the last digits
    for (const [k, i] of [['r', 0], ['g', 1], ['b', 2]]) assert.ok(close(back[k], v[i], 1e-4), `${v} ${k}`);
  }
});

test('the corners lie at s = 1, and s = 1 at their h and l gives them exactly', () => {
  for (const options of [undefined, P3]) {
    for (const v of [[1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1]]) {
      const { h, s, l } = fromChannels(v, [0, 1, 0], { ...options, clamp: false });
      assert.ok(close(s, 1, 1e-9), `${v} s ${s}`);
      const back = toChannels({ h, s: 1, l }, [0, 1, 0], options);
      for (let i = 0; i < 3; i++) assert.ok(close(back[i], v[i], 1e-9), `${v} ${back}`);
      const col = mhsl.fromChannels(v, undefined, options);
      assert.ok(col.reachable);
      const top = col.with({ s: 1 }).channels;
      assert.ok(close(top.r, v[0], 1e-9) && close(top.g, v[1], 1e-9) && close(top.b, v[2], 1e-9), `${v}`);
    }
  }
});

test('P3: every colour on the edges of the cube is reachable below l 99', () => {
  for (const [a, b] of [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]]) {
    for (let k = 0; k < 256; k++) {
      const v = [0, 0, 0];
      v[a] = 1; v[3 - a - b] = k / 255;
      const { s, l } = fromChannels(v, [0, 1, 0], { ...P3, clamp: false });
      if (l < 99) assert.ok(s <= 1.01, `${v}: s ${s}`);
    }
  }
});

test('P3: s = 1 lies on the P3 edge at the default weights', () => {
  for (let h = 0; h < 360; h += 15) {
    for (let l = 10; l <= 90; l += 20) {
      const lin = toChannels({ h, s: 1, l }, [0, 1, 0], P3).map(decode);
      assert.ok(Math.min(Math.min(...lin), 1 - Math.max(...lin)) < 3e-3, `h ${h} l ${l}`);
    }
  }
});

test('P3: toSrgb and toLinear always give sRGB, as the colour object', () => {
  for (let i = 0; i < 300; i++) {
    const hsl = { h: i * 1.2, s: (i % 11) / 10, l: (i * 7) % 101 };
    for (const w of [[0, 1, 0], [1, 1, 1]]) {
      const col = mhsl(hsl, w, P3);
      const a = toSrgb(hsl, w, P3), b = col.srgb;
      assert.ok(close(a[0], b.r, 1e-9) && close(a[1], b.g, 1e-9) && close(a[2], b.b, 1e-9), JSON.stringify(hsl));
      const lin = toLinear(hsl, w, P3);
      assert.ok(lin.every((x) => x >= 0 && x <= 1));
    }
  }
});

test('P3: fromSrgb and fromLinear read sRGB, with s relative to P3', () => {
  const red = fromSrgb([1, 0, 0], [0, 1, 0], P3);
  const same = mhsl('#ff0000', [0, 1, 0], P3).value;
  assert.ok(close(red.s, same.s, 1e-12) && red.s < 0.9);
  assert.deepEqual(fromLinear([1, 0, 0], [0, 1, 0], P3), red);
  // P3 red read as P3 channels: on the P3 edge
  assert.ok(fromChannels([1, 0, 0], [0, 1, 0], P3).s > 0.99);
});

test('P3: sRGB colours keep h and l, greys stay grey, s shrinks', () => {
  for (const code of ['#808080', '#ff0000', '#00ff00', '#3780a6', '#0000ff']) {
    const a = mhsl(code), b = mhsl(code, undefined, P3);
    assert.ok(close(a.value.h, b.value.h, 1e-9) && close(a.value.l, b.value.l, 1e-9), code);
    assert.ok(b.value.s <= a.value.s + 1e-9, code);
    assert.equal(b.hex, code);
    assert.ok(b.inSrgb);
  }
  assert.equal(mhsl('#808080', undefined, P3).value.s, 0);
  assert.ok(mhsl('#ff0000', undefined, P3).value.s < 0.9);
});

test('P3: colours outside sRGB', () => {
  const red = mhsl.fromChannels([1, 0, 0], undefined, P3);
  assert.equal(red.inSrgb, false);
  // brought into sRGB at the same hue and lightness
  const inside = mhsl(red.hex);
  assert.ok(close(inside.value.h, red.value.h, 0.5) && close(inside.value.l, red.value.l, 0.5));
  // in sRGB-mHSL it is out of reach: moved to s = 1
  const moved = red.regamut(srgb);
  assert.equal(moved.reachable, false);
  assert.equal(moved.value.s, 1);
  assert.ok(close(moved.value.h, red.value.h, 1e-9) && close(moved.value.l, red.value.l, 1e-9));
  // aLCh26 from its P3 values, not from the sRGB it is shown as
  assert.ok(red.alch.c > alchFromLinear(Object.values(red.linear)).c);
});

test('regamut keeps the colour, with({ gamut }) keeps the coordinates', () => {
  const col = mhsl('#3780a6', [1, 0, 0]);
  const kept = col.regamut(p3);
  assert.equal(kept.hex, col.hex);
  assert.ok(kept.value.s < col.value.s);
  const moved = col.with({ gamut: p3 });
  for (const k of ['h', 's', 'l']) assert.ok(close(moved.value[k], col.value[k], 1e-12), k);
  assert.notEqual(moved.hex, col.hex);
  assert.equal(mhsl(col, undefined, P3).hex, col.hex);
  assert.equal(mhsl(col, undefined, P3).gamut, p3);
  assert.equal(mhsl(kept, [0, 1, 0]).gamut, p3);   // new weights only: the gamut stays
});

test('CSS out and back', () => {
  const col = mhsl({ h: 30, s: 1, l: 60 }, [1, 1, 0], P3);
  assert.match(col.css, /^color\(display-p3 [\d.]+ [\d.]+ [\d.]+\)$/);
  assert.equal(String(col), col.css);
  const back = mhsl(col.css, [1, 1, 0], P3).value;
  assert.ok(close(back.h, 30, 0.1) && close(back.s, 1, 1e-3) && close(back.l, 60, 0.01));
  assert.equal(mhsl('color(srgb 1 0 0)').hex, '#ff0000');
});

test('gamut and option errors', () => {
  const hsl = { h: 0, s: 1, l: 50 };
  assert.throws(() => mhsl(hsl, undefined, { gamut: { name: 'nope' } }), /not a gamut/);
  assert.throws(() => mhsl(hsl, undefined, p3), /options/);          // a bare gamut, not { gamut }
  assert.throws(() => mhsl(hsl, undefined, { gamt: p3 }), /options take gamut/);
  assert.throws(() => mhsl.fromHex('#ff0000', undefined, p3), /options/);
  assert.throws(() => toSrgb(hsl, undefined, p3), /options/);
  assert.throws(() => mhsl('color(display-p3 1 0 0)'), /needs its gamut/);
});
