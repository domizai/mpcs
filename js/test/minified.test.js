// The minified build behaves like the source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as src from '../mhsl.js';
import * as min from '../mhsl.min.js';

test('same exports', () => {
  assert.deepEqual(Object.keys(min).sort(), Object.keys(src).sort());
});

test('same results', () => {
  for (const w of [[1, 1, 1], [1, 0, 0], [0, 1, 0], [0.3, 0.5, 0.2]]) {
    for (let i = 0; i < 40; i++) {
      const hsl = { h: (i * 37) % 360, s: (i % 11) / 10, l: (i * 7) % 101 };
      assert.deepEqual(min.toSrgb(hsl, w), src.toSrgb(hsl, w));
      const rgb = [(i * 29 % 256) / 255, (i * 53 % 256) / 255, (i * 97 % 256) / 255];
      assert.deepEqual(min.fromSrgb(rgb, w), src.fromSrgb(rgb, w));
    }
  }
  assert.equal(min.default({ h: 238, s: 1, l: 50 }, [1, 0, 0]).hex, src.default({ h: 238, s: 1, l: 50 }, [1, 0, 0]).hex);
});
