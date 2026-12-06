// Runs the shader on grids of inputs, reads the results back as floats and compares them with mhsl.js,
// for each named weight setting. ?gamut=p3 tests mhsl-p3.glsl against mhsl.js with mhsl-p3.js, in
// Display P3 channels; otherwise mhsl.glsl in sRGB.
//   Forward: mHSL to sRGB, judged on the largest channel difference.
//   Inverse: 8-bit sRGB to mHSL, judged on each coordinate; hue only where s is above 0.01.
//   Round trip: 8-bit sRGB to mHSL and back, all in the shader, for the colours the weights reach.
//   Continuity: s = 1 as the hue strength sweeps from 0 to 1, judged on the largest step between
//   neighbouring settings against the libraries' largest step.
//   Corners: at the default weights, s = 1 at the h and l of red, yellow, green, cyan, blue and magenta
//   (from mhsl.js) gives them exactly, and they come back at s = 1.
//   aLCh26, in a shader of its own: 8-bit sRGB to aLCh26 and back, and aLCh26 to sRGB over a picker's
//   range, judged inside sRGB on the channels and everywhere on the side of the edge a colour falls.

import { toChannels, fromChannels, alchFromLinear, alchToLinear, decode, encode } from '../../js/mhsl.js';
import p3 from '../../js/mhsl-p3.js';

// The gamut under test: its shader file, its gamut module, and the shader functions to call (in the
// sRGB file under their sRGB names, which the P3 file leaves out).
const P3 = new URLSearchParams(location.search).get('gamut') === 'p3';
const GAMUT = P3
  ? { file: 'mhsl-p3.glsl', name: 'Display P3', to: 'mhslToChannels', from: 'mhslFromChannels', options: { gamut: p3 } }
  : { file: 'mhsl.glsl', name: 'sRGB', to: 'mhslToSrgb', from: 'mhslFromSrgb', options: {} };
const refTo = (hsl, w) => toChannels(hsl, w, GAMUT.options);
const refFrom = (rgb, w, options) => fromChannels(rgb, w, { ...GAMUT.options, ...options });

const WEIGHTS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]];

// Both modes of the shader. What counts as a pass: matching the libraries, the limits for the forward
// difference and for s allow for the envelope table at hue strength ½, as with (1, 1, 0); the other
// named settings stay far inside them. The fast mode works out the gamut edge exactly at each colour
// instead of at the libraries' table nodes, so it differs from them on the gamut edge. There a channel
// near 0 can differ by several 8-bit steps although the colours look the same, so its forward
// difference is judged on ΔE × 100 in OKLab alone (about 2 is just noticeable).
const MODES = [
  { name: 'Fast (default)', prefix: '', limits: { de: 1, l: 0.02, s: 0.04, h: 0.1, roundTrip: 1 / 255 } },
  { name: 'MHSL_MATCH_LIBRARIES 1', prefix: '#define MHSL_MATCH_LIBRARIES 1\n',
    limits: { srgb: 1.5 / 255, de: 0.2, l: 0.02, s: 0.006, h: 0.1, roundTrip: 0.5 / 255 } },
];

// Forward grid: hue every 2°, l every 5, s every 0.1.
const FWD = { hues: 180, ls: 21, ss: 11 };
const fwdInput = (x, y) => ({ h: x * 2, s: (y % FWD.ss) / 10, l: Math.floor(y / FWD.ss) * 5 });

// Inverse grid: 8-bit channels every 15.
const INV = { n: 18 };
const invInput = (x, y) => [(x % INV.n) * 15, Math.floor(x / INV.n) * 15, y * 15].map((v) => v / 255);

// Continuity sweep: weights (k / 64, 1 − k / 64, lightness) for k = 0 … 64 down the rows, colours at
// s = 1 with hue every 6° and l every 10 across.
const SWEEP = { steps: 64, hues: 60, ls: 9, lightness: [0, 0.5] };
const sweepInput = (x) => ({ h: (x % SWEEP.hues) * 6, s: 1, l: 10 + Math.floor(x / SWEEP.hues) * 10 });
const sweepWeights = (k, lightness) => [k / SWEEP.steps, 1 - k / SWEEP.steps, lightness];

// The corners: their RGB, and their h and l in mhsl.js, passed to the shader as uniforms.
const CORNERS = [[1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1]];
const cornerHsl = () => CORNERS.map((rgb) => refFrom(rgb, [0, 1, 0]));

// One fragment shader for all the tests, chosen by uKind, so that each mode compiles the library once
// and calls mhslToSrgb and mhslFromSrgb from one place each (phones take seconds per compile). The
// plane that is timed has a shader of its own (PLANE).
const KINDS = { forward: 0, inverse: 1, roundTrip: 3, sweep: 4, corners: 5 };
const MAIN = `
uniform int uKind;
uniform vec3 uCorner[6];
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 w = uWeights;
  vec3 hsl;
  if (uKind == 5) {                        // corners: s = 1 at their h and l, then s of their RGB
    vec3 rgb = vec3(p.x == 0 || p.x == 1 || p.x == 5, p.x >= 1 && p.x <= 3, p.x >= 3 && p.x <= 5);
    o = vec4(p.y == 0 ? ${GAMUT.to}(uCorner[p.x], w) : ${GAMUT.from}(rgb, w), 1.0);
    return;
  }
  if (uKind == 1 || uKind == 3) {          // inverse, round trip: 8-bit sRGB every 15
    hsl = ${GAMUT.from}(vec3(float(p.x % ${INV.n}), float(p.x / ${INV.n}), float(p.y)) * 15.0 / 255.0, w);
  } else if (uKind == 0) {                 // forward grid
    hsl = vec3(float(p.x) * 2.0, float(p.y % ${FWD.ss}) / 10.0, float(p.y / ${FWD.ss}) * 5.0);
  } else {                                 // continuity sweep
    hsl = vec3(float(p.x % ${SWEEP.hues}) * 6.0, 1.0, 10.0 + float(p.x / ${SWEEP.hues}) * 10.0);
    float k = float(p.y) / ${SWEEP.steps}.0;
    w = vec3(k, 1.0 - k, w.z);
  }
  if (uKind != 1) hsl = ${GAMUT.to}(hsl, w);
  o = vec4(hsl, 1.0);
}`;

const PLANE = `
void main() {
  vec2 q = gl_FragCoord.xy / 1024.0;
  o = vec4(${GAMUT.to}(vec3(q.x * 360.0, 1.0, q.y * 100.0), uWeights), 1.0);
}`;

// aLCh26: 8-bit sRGB every 15 to aLCh26 (kind 0) and back to linear sRGB (1), and aLCh26 to linear sRGB
// (2) with h every 5° down the rows, and across c every 2.5 up to 100 (sRGB reaches 94) and l every 0.25 up to 1.75,
// next to black, where no real colour has much c, then every 2.5 up to 100. Its plane is a lightness slice at l 50,
// hue across and c up.
const ALCH = { hues: 72, ls: 48, cs: 41 };
const alchL = (k) => (k < 8 ? k * 0.25 : (k - 7) * 2.5);
const alchInput = (x, y) => ({ l: alchL(Math.floor(x / ALCH.cs)), c: (x % ALCH.cs) * 2.5, h: y * 5 });
const ALCH_KINDS = { alchFrom: 0, alchRoundTrip: 1, alchTo: 2 };
const ALCH_LIMITS = { l: 0.01, c: 0.01, h: 0.01, roundTrip: 0.5 / 255, to: 0.5 / 255 };
const ALCH_MAIN = `
uniform int uKind;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 lch;
  if (uKind == 2) {
    float k = float(p.x / ${ALCH.cs});
    lch = vec3(k < 8.0 ? k * 0.25 : (k - 7.0) * 2.5, float(p.x % ${ALCH.cs}) * 2.5, float(p.y) * 5.0);
  } else {
    lch = mhslAlchFromLinear(mhslDecode(vec3(float(p.x % ${INV.n}), float(p.x / ${INV.n}), float(p.y)) * 15.0 / 255.0));
  }
  o = vec4(uKind == 0 ? lch : mhslAlchToLinear(lch), 1.0);
}`;
const ALCH_PLANE = `
void main() {
  vec2 q = gl_FragCoord.xy / 1024.0;
  o = vec4(mhslAlchToLinear(vec3(50.0, q.y * 100.0, q.x * 360.0)), 1.0);
}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// What the page is doing, and the results so far, so that an error can say where it happened.
let where = 'starting';
const summary = [];
const steps = [];
const trace = (line) => steps.push(line);
const nans = (a) => { let n = 0; for (let i = 0; i < a.length; i++) if (Number.isNaN(a[i])) n++; return n; };
const status = (text) => { where = text; document.getElementById('results').textContent = text; };

async function createRunner(library, { main = MAIN, plane: planeMain = PLANE, kinds = KINDS } = {}) {
  const canvas = document.createElement('canvas');
  let lost = false;
  canvas.addEventListener('webglcontextlost', (e) => { lost = true; e.preventDefault(); });
  let why = '';
  canvas.addEventListener('webglcontextcreationerror', (e) => { why = e.statusMessage; });
  const gl = canvas.getContext('webgl2');
  if (!gl) {
    throw new Error(`The browser didn't give this page a WebGL2 context${why ? ` (${why})` : ''}. `
      + 'If other WebGL2 pages work, the browser has probably blocked WebGL for this address after an '
      + 'earlier crash of its GPU process; closing the browser completely and opening it again lifts that.');
  }
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('This GPU cannot render to float textures.');
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const shader = (type, source) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    return sh;
  };
  const vertex = shader(gl.VERTEX_SHADER, '#version 300 es\nin vec2 aPos;\nvoid main() { gl_Position = vec4(aPos, 0.0, 1.0); }');
  if (!gl.getShaderParameter(vertex, gl.COMPILE_STATUS)) {
    throw new Error(`The WebGL context doesn't work: even a two-line vertex shader didn't compile (WebGL error ${gl.getError()}, `
      + `context lost: ${lost || gl.isContextLost()}). An earlier step may have crashed the GPU process.`);
  }
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  // Compiled in the background where the browser allows it (KHR_parallel_shader_compile), so the page
  // stays responsive and the time can be measured. Returns the program and the seconds it took.
  async function build(main, what) {
    const t0 = performance.now();
    const fragment = shader(gl.FRAGMENT_SHADER,
      `#version 300 es\nprecision highp float;\nprecision highp int;\n${library}\nuniform vec3 uWeights;\nout vec4 o;\n${main}`);
    const prog = gl.createProgram();
    gl.attachShader(prog, vertex);
    gl.attachShader(prog, fragment);
    gl.linkProgram(prog);
    if (parallel) {
      while (!lost && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) {
        status(`${what}… ${((performance.now() - t0) / 1000).toFixed(0)} s`);
        await sleep(100);
      }
    }
    const linked = !lost && gl.getProgramParameter(prog, gl.LINK_STATUS);
    const seconds = (performance.now() - t0) / 1000;
    if (!linked) {
      const why = lost || gl.isContextLost()
        ? 'the browser lost the WebGL context (the GPU or the browser gave up, often because compiling took too long)'
        : gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(prog) || 'no message from the driver';
      // each step on its own, since some browsers give no message at all
      const steps = [
        `vertex shader compiled: ${gl.getShaderParameter(vertex, gl.COMPILE_STATUS)}`,
        `fragment shader compiled: ${gl.getShaderParameter(fragment, gl.COMPILE_STATUS)}`,
        `linked: ${gl.getProgramParameter(prog, gl.LINK_STATUS)}`,
        `WebGL error: ${gl.getError()}`,
        `context lost: ${lost || gl.isContextLost()}`,
        `background compiling: ${parallel ? 'yes' : 'no'}`,
        `largest fragment uniform vectors: ${gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS)}`,
        `shader source: ${library.length} characters`,
      ];
      throw new Error(`The shader didn't compile after ${seconds.toFixed(1)} s: ${why}\n\n${steps.join('\n')}`);
    }
    return { prog, seconds };
  }
  const { prog: p, seconds: compileSeconds } = await build(main, 'Compiling');
  trace(`compiled the tests in ${compileSeconds.toFixed(1)} s`);
  // The plane is timed with a shader of its own, as a picker would use it: compiled when first timed.
  let plane = null;
  const use = (name, weights) => {
    if (lost || gl.isContextLost()) throw new Error('The browser lost the WebGL context while the tests were running.');
    where = `${where.replace(/ \[.*\]$/, '')} [${name}]`;
    const prog = name === 'plane' ? plane : p;
    gl.useProgram(prog);
    if (prog === p) gl.uniform1i(gl.getUniformLocation(p, 'uKind'), kinds[name]);
    if (name === 'corners') gl.uniform3fv(gl.getUniformLocation(p, 'uCorner'), cornerHsl().flatMap(({ h, l }) => [h, 1, l]));
    gl.uniform3f(gl.getUniformLocation(prog, 'uWeights'), ...weights);
    return prog;
  };
  // Milliseconds per draw of width × height pixels into an 8-bit target, the median of several draws.
  // Measured on the GPU where the browser offers timer queries; otherwise by the clock, waiting for each
  // draw by reading back one pixel, which also counts the wait and so reads high.
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  async function time(name, weights, width, height, reps = 9) {
    if (name === 'plane' && !plane) {
      plane = (await build(planeMain, 'Compiling the plane')).prog;
      trace('compiled the plane');
    }
    const p = use(name, weights);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const loc = gl.getAttribLocation(p, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, width, height);
    const px = new Uint8Array(4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const times = [];
    for (let r = 0; r < reps; r++) {
      if (timer) {
        const query = gl.createQuery();
        gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let k = 0; k < 400 && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE); k++) {
          await new Promise((resolve) => setTimeout(resolve, 5));
        }
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) times.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
        gl.deleteQuery(query);
      } else {
        const t0 = performance.now();
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        times.push(performance.now() - t0);
      }
    }
    const ms = times.length ? times.sort((a, b) => a - b)[times.length >> 1] : NaN;
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(texture);
    return ms;
  }
  function run(name, weights, width, height) {
    const p = use(name, weights);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const loc = gl.getAttribLocation(p, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, width, height);
    const t0 = performance.now();
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const out = new Float32Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, out);
    const ms = performance.now() - t0;
    gl.deleteFramebuffer(fb);
    gl.deleteTexture(texture);
    return { out, ms };
  }
  const check = () => {
    if (lost || gl.isContextLost()) throw new Error(`The browser lost the WebGL context during ${where}.`);
  };
  // frees the context, since browsers allow only a few at a time
  const dispose = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
  return {
    run: async (...a) => { const r = run(...a); await sleep(50); check(); trace(`${where}: drawn, ${nans(r.out)} NaN values`); return r; },
    time: async (...a) => { const r = await time(...a); await sleep(50); check(); trace(`${where}: timed, ${r.toFixed(1)} ms`); return r; },
    timed: timer ? 'GPU timer' : 'clock', compileSeconds, dispose,
  };
}

const hueDiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

// OKLab (Ottosson 2020) of gamma-encoded RGB of the gamut, for the colour difference ΔE × 100: for sRGB
// with Ottosson's matrix from linear sRGB, for another gamut through its XYZ.
const OK_M1 = [[0.8189330101, 0.3618667424, -0.1288597137], [0.0329845436, 0.9293118715, 0.0361456387],
  [0.0482003018, 0.2643662691, 0.633851707]];
function oklab(rgb) {
  let [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  let l, m, s;
  if (P3) {
    const xyz = p3.rgbToXyz.map((row) => row[0] * r + row[1] * g + row[2] * b);
    [l, m, s] = OK_M1.map((row) => Math.cbrt(row[0] * xyz[0] + row[1] * xyz[1] + row[2] * xyz[2]));
  } else {
    l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  }
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const deltaE = (a, b) => 100 * Math.hypot(...oklab(a).map((x, i) => x - oklab(b)[i]));

async function testWeights({ run, time }, w) {
  const res = {};
  // forward
  {
    const W = FWD.hues, H = FWD.ls * FWD.ss;
    const { out, ms } = await run('forward', w, W, H);
    let max = 0, over = 0, worst = null, de = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const inp = fwdInput(x, y);
      const ref = refTo(inp, w);
      const k = 4 * (y * W + x);
      const d = Math.max(...[0, 1, 2].map((i) => Math.abs(out[k + i] - ref[i])));
      if (d > 1 / 255) over++;
      de = Math.max(de, deltaE([out[k], out[k + 1], out[k + 2]], ref));
      if (d > max) { max = d; worst = inp; }
    }
    res.forward = { max, share: over / (W * H), worst, ms, px: W * H, de };
  }
  // inverse
  {
    const W = INV.n * INV.n, H = INV.n;
    const { out, ms } = await run('inverse', w, W, H);
    let dl = 0, ds = 0, dh = 0, worstS = null;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ref = refFrom(invInput(x, y), w);
      const k = 4 * (y * W + x);
      dl = Math.max(dl, Math.abs(out[k + 2] - ref.l));
      if (Math.abs(out[k + 1] - ref.s) > ds) {
        ds = Math.abs(out[k + 1] - ref.s);
        worstS = { rgb: invInput(x, y).map((v) => Math.round(v * 255)), ref, got: [out[k], out[k + 1], out[k + 2]] };
      }
      if (ref.s > 0.01) dh = Math.max(dh, hueDiff(out[k], ref.h));
    }
    res.inverse = { dl, ds, dh, ms, px: W * H, worstS };
  }
  // round trip, for the colours these weights reach
  {
    const W = INV.n * INV.n, H = INV.n;
    const { out, ms } = await run('roundTrip', w, W, H);
    let max = 0, n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const rgb = invInput(x, y);
      if (refFrom(rgb, w, { clamp: false }).s > 0.999) continue;
      n++;
      const k = 4 * (y * W + x);
      max = Math.max(max, ...[0, 1, 2].map((i) => Math.abs(out[k + i] - rgb[i])));
    }
    res.roundTrip = { max, n, ms };
  }
  // time for a picker plane: hue across, lightness up, s 1, 1024 × 1024
  res.planeMs = await time('plane', w, 1024, 1024);
  return res;
}

// The hue strength swept from 0 to 1 at a fixed lightness weight: the largest step in ΔE × 100 between
// neighbouring settings, in the shader and in the libraries, and the largest difference from them.
async function testSweep({ run }, lightness) {
  const W = SWEEP.hues * SWEEP.ls, H = SWEEP.steps + 1;
  const { out } = await run('sweep', [0, 0, lightness], W, H);
  const at = (x, k) => { const i = 4 * (k * W + x); return [out[i], out[i + 1], out[i + 2]]; };
  // one weight setting at a time, since the libraries keep only a few surfaces
  const refs = [];
  for (let k = 0; k < H; k++) {
    const w = sweepWeights(k, lightness);
    refs.push(Array.from({ length: W }, (_, x) => refTo(sweepInput(x), w)));
  }
  let step = 0, libStep = 0, de = 0;
  for (let k = 0; k < H; k++) for (let x = 0; x < W; x++) {
    de = Math.max(de, deltaE(at(x, k), refs[k][x]));
    if (k > 0) {
      step = Math.max(step, deltaE(at(x, k), at(x, k - 1)));
      libStep = Math.max(libStep, deltaE(refs[k][x], refs[k - 1][x]));
    }
  }
  return { step, libStep, de };
}

// The corners at the default weights: the largest channel difference of s = 1 at their h and l from
// the corners themselves, and the smallest s they come back with.
async function testCorners({ run }) {
  const { out } = await run('corners', [0, 1, 0], 6, 2);
  let max = 0, s = 1, worst = null;
  for (let x = 0; x < 6; x++) {
    const d = Math.max(...[0, 1, 2].map((i) => Math.abs(out[4 * x + i] - CORNERS[x][i])));
    if (d > max) { max = d; worst = CORNERS[x]; }
    s = Math.min(s, out[4 * (6 + x) + 1]);
  }
  return { max, s, worst };
}

// mhslMargin: how far a colour in linear light lies inside the gamut, negative outside, relative to its brightest
// channel, so that it tells inside from outside next to black too, where every channel is small.
function margin([r, g, b]) {
  const top = Math.max(r, g, b);
  const m = Math.min(Math.min(r, g, b) + 1e-3 * Math.max(top, 0), 1.001 - top);
  return Number.isNaN(m) ? -1 : m / Math.max(top, 1e-4);
}

// aLCh26 against mhsl.js. From sRGB: the largest Δl, Δc, and Δh where c is above 1. The round trip and
// aLCh26 to sRGB: the largest channel difference, gamma-encoded, the latter for colours inside sRGB. And
// how many colours fall on the wrong side of the edge by mhslMargin, as a picker would mask them,
// leaving out those within 0.001 of it, relative to their brightest channel.
async function testAlch({ run, time }) {
  const res = {};
  {
    const W = INV.n * INV.n, H = INV.n;
    const { out } = await run('alchFrom', [0, 1, 0], W, H);
    let dl = 0, dc = 0, dh = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ref = alchFromLinear(invInput(x, y).map(decode));
      const k = 4 * (y * W + x);
      dl = Math.max(dl, Math.abs(out[k] - ref.l));
      dc = Math.max(dc, Math.abs(out[k + 1] - ref.c));
      if (ref.c > 1) dh = Math.max(dh, hueDiff(out[k + 2], ref.h));
    }
    res.from = { dl, dc, dh };
  }
  {
    const W = INV.n * INV.n, H = INV.n;
    const { out } = await run('alchRoundTrip', [0, 1, 0], W, H);
    let max = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const rgb = invInput(x, y), k = 4 * (y * W + x);
      max = Math.max(max, ...[0, 1, 2].map((i) => Math.abs(encode(out[k + i]) - rgb[i])));
    }
    res.roundTrip = max;
  }
  {
    const W = ALCH.ls * ALCH.cs, H = ALCH.hues;
    const { out } = await run('alchTo', [0, 1, 0], W, H);
    let max = 0, inside = 0, wrong = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ref = alchToLinear(alchInput(x, y)), k = 4 * (y * W + x);
      const got = [out[k], out[k + 1], out[k + 2]];
      const mRef = margin(ref), mGot = margin(got);
      if (mRef >= 0) {
        inside++;
        max = Math.max(max, ...[0, 1, 2].map((i) => Math.abs(encode(got[i]) - encode(ref[i]))));
      }
      if ((mRef > 1e-3 && mGot < 0) || (mRef < -1e-3 && mGot >= 0)) wrong++;
    }
    res.to = { max, inside, wrong, n: W * H };
  }
  res.planeMs = await time('plane', [0, 1, 0], 1024, 1024);
  return res;
}

const cls = (ok) => (ok ? 'pass' : 'fail');
const fmt255 = (x) => `${(x * 255).toFixed(2)}/255`;

async function main() {
  const library = await (await fetch(`../${GAMUT.file}?${Date.now()}`)).text();
  const sections = [];
  summary.push(`${GAMUT.file} (${GAMUT.name}), against mhsl.js${P3 ? ' with mhsl-p3.js' : ''}`, gpuName(), navigator.userAgent);
  let allPass = true;
  for (const mode of MODES) {
    const L = mode.limits;
    status(`${mode.name}: compiling…`);
    const runner = await createRunner(mode.prefix + library);
    const rows = [];
    let modePass = true;
    summary.push(`${mode.name} (compiled in ${runner.compileSeconds.toFixed(1)} s, plane timed by ${runner.timed})`);
    for (const w of WEIGHTS) {
      status(`${mode.name}: testing (${w.join(', ')})…`);
      await sleep(0);
      const r = await testWeights(runner, w);
      const pass = {
        forward: r.forward.max <= (L.srgb ?? Infinity) && r.forward.de <= L.de,
        inverse: r.inverse.dl <= L.l && r.inverse.ds <= L.s && r.inverse.dh <= L.h,
        roundTrip: r.roundTrip.max <= L.roundTrip,
      };
      modePass &&= pass.forward && pass.inverse && pass.roundTrip;
      rows.push(`<tr><td>(${w.join(', ')})</td>
        <td class="n ${cls(pass.forward)}">${fmt255(r.forward.max)}</td>
        <td class="n">${(100 * r.forward.share).toFixed(2)} %</td>
        <td class="n">${r.forward.de.toFixed(2)}</td>
        <td class="n ${cls(pass.inverse)}">${r.inverse.dl.toFixed(4)} / ${r.inverse.ds.toFixed(4)} / ${r.inverse.dh.toFixed(3)}°</td>
        <td class="n ${cls(pass.roundTrip)}">${fmt255(r.roundTrip.max)} (${r.roundTrip.n})</td>
        <td class="n">${r.planeMs.toFixed(2)} ms</td></tr>`);
      console.log(JSON.stringify({ mode: mode.name, weights: w, ...r }));
      summary.push(`(${w.join(',')}) fwd ${fmt255(r.forward.max)} dE ${r.forward.de.toFixed(2)} ds ${r.inverse.ds.toFixed(4)} dl ${r.inverse.dl.toFixed(4)} `
        + `dh ${r.inverse.dh.toFixed(3)} rt ${fmt255(r.roundTrip.max)} plane ${r.planeMs.toFixed(2)} ms`);
    }
    const sweepRows = [];
    for (const lightness of SWEEP.lightness) {
      status(`${mode.name}: sweeping the hue weight…`);
      await sleep(0);
      const r = await testSweep(runner, lightness);
      const pass = r.step <= 1.5 * r.libStep;
      modePass &&= pass;
      sweepRows.push(`<tr><td>(s, 1 − s, ${lightness})</td>
        <td class="n ${cls(pass)}">${r.step.toFixed(2)}</td><td class="n">${r.libStep.toFixed(2)}</td>
        <td class="n">${r.de.toFixed(2)}</td></tr>`);
      console.log(JSON.stringify({ mode: mode.name, sweep: lightness, ...r }));
      summary.push(`sweep (s,1-s,${lightness}) step ${r.step.toFixed(2)} lib ${r.libStep.toFixed(2)} dE ${r.de.toFixed(2)}`);
    }
    status(`${mode.name}: the corners…`);
    const corners = await testCorners(runner);
    const cornersPass = corners.max <= 0.5 / 255 && corners.s >= 0.999;
    modePass &&= cornersPass;
    console.log(JSON.stringify({ mode: mode.name, corners }));
    summary.push(`corners: largest difference ${fmt255(corners.max)}, smallest s ${corners.s.toFixed(5)}`);
    runner.dispose();
    allPass &&= modePass;
    summary.push(modePass ? 'PASS' : 'FAIL');
    sections.push(`<h2>${mode.name}: <span class="${cls(modePass)}">${modePass ? 'pass' : 'fail'}</span></h2>
    <p>Compiled in ${runner.compileSeconds.toFixed(1)} s.</p>
    <table>
      <tr><th>Weights</th><th>Forward, largest difference</th><th>over 1/255</th><th>ΔE × 100</th><th>Inverse, largest Δl / Δs / Δh</th><th>Round trip (colours)</th><th>1024 × 1024 plane</th></tr>
      ${rows.join('\n')}
    </table>
    <p>Limits: forward ${L.srgb ? fmt255(L.srgb) + ' and ' : ''}ΔE × 100 ${L.de}; inverse Δl ${L.l}, Δs ${L.s}, Δh ${L.h}°; round trip ${fmt255(L.roundTrip)}.</p>
    <table>
      <tr><th>Hue strength s from 0 to 1</th><th>Largest step, shader</th><th>libraries</th><th>Largest ΔE × 100 from the libraries</th></tr>
      ${sweepRows.join('\n')}
    </table>
    <p>Steps in ΔE × 100 between neighbouring settings, s every 1/${SWEEP.steps}, at s = 1 on ${SWEEP.hues * SWEEP.ls} colours. A pass needs the shader's largest step to stay within 1.5 times the libraries'.</p>
    <p class="${cls(cornersPass)}">Corners at (0, 1, 0): s = 1 at their h and l differs from them by at most ${fmt255(corners.max)}${corners.worst ? ` (at ${corners.worst.join(', ')})` : ''}, and they come back with s ${corners.s.toFixed(5)} or more. A pass needs at most 0.5/255 and s 0.999.</p>`);
  }
  {
    const L = ALCH_LIMITS;
    status('aLCh26: compiling…');
    const runner = await createRunner(library, { main: ALCH_MAIN, plane: ALCH_PLANE, kinds: ALCH_KINDS });
    status('aLCh26: testing…');
    const r = await testAlch(runner);
    runner.dispose();
    const pass = {
      from: r.from.dl <= L.l && r.from.dc <= L.c && r.from.dh <= L.h,
      roundTrip: r.roundTrip <= L.roundTrip,
      to: r.to.max <= L.to,
      wrong: r.to.wrong === 0,
    };
    const alchPass = Object.values(pass).every(Boolean);
    allPass &&= alchPass;
    console.log(JSON.stringify({ alch: r }));
    summary.push(`aLCh26 (compiled in ${runner.compileSeconds.toFixed(1)} s) dl ${r.from.dl.toFixed(5)} dc ${r.from.dc.toFixed(5)} `
      + `dh ${r.from.dh.toFixed(4)} rt ${fmt255(r.roundTrip)} to ${fmt255(r.to.max)} wrong side ${r.to.wrong} slice ${r.planeMs.toFixed(2)} ms`,
      alchPass ? 'PASS' : 'FAIL');
    sections.push(`<h2>aLCh26: <span class="${cls(alchPass)}">${alchPass ? 'pass' : 'fail'}</span></h2>
    <p>Compiled in ${runner.compileSeconds.toFixed(1)} s.</p>
    <table>
      <tr><th>From sRGB, largest Δl / Δc / Δh</th><th>Round trip</th><th>To sRGB, inside it (colours)</th><th>Wrong side of the edge</th><th>1024 × 1024 slice</th></tr>
      <tr><td class="n ${cls(pass.from)}">${r.from.dl.toFixed(5)} / ${r.from.dc.toFixed(5)} / ${r.from.dh.toFixed(4)}°</td>
        <td class="n ${cls(pass.roundTrip)}">${fmt255(r.roundTrip)}</td>
        <td class="n ${cls(pass.to)}">${fmt255(r.to.max)} (${r.to.inside})</td>
        <td class="n ${cls(pass.wrong)}">${r.to.wrong} of ${r.to.n}</td>
        <td class="n">${r.planeMs.toFixed(2)} ms</td></tr>
    </table>
    <p>Limits: Δl ${L.l}, Δc ${L.c}, Δh ${L.h}° (where c is above 1), round trip ${fmt255(L.roundTrip)}, to sRGB ${fmt255(L.to)}, none on the wrong side.
    To sRGB covers h every 5°, c every 2.5 up to 100, and l every 0.25 up to 1.75, then every 2.5.</p>`);
  }
  document.getElementById('results').innerHTML = `
    <p class="${cls(allPass)}" id="verdict">${GAMUT.file} (${GAMUT.name}): ${allPass ? 'All tests pass.' : 'Some tests fail.'}</p>
    ${sections.join('\n')}
    <p>Forward grid ${FWD.hues} × ${FWD.ls * FWD.ss} colours, inverse grid ${INV.n ** 3} colours. The plane is a hue–lightness
    field at s = 1, timed as the median of nine draws, on the GPU where the browser allows it.</p>
    <p>Summary to copy:</p>
    <pre id="summary" style="white-space: pre-wrap">${summary.join('\n')}</pre>`;
}

// The GPU, where the browser tells it.
function gpuName() {
  const canvas = document.createElement('canvas');
  let why = '';
  canvas.addEventListener('webglcontextcreationerror', (e) => { why = e.statusMessage; });
  const gl = canvas.getContext('webgl2');
  if (!gl) return `no WebGL2 context${why ? `: ${why}` : ''}`;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
}

main().catch((e) => {
  if (!summary.length) summary.push(gpuName(), navigator.userAgent);
  document.getElementById('results').innerHTML = `<pre class="fail" style="white-space: pre-wrap">${String(e.message || e)}\n`
    + `While: ${where}\n\nSteps:\n${steps.join('\n')}\n\nResults so far:\n${summary.join('\n')}</pre>`;
  console.error(e);
});
