// Runs the shader on grids of inputs, reads the results back as floats and compares them with mhsl.js,
// for each named weight setting.
//   Forward: mHSL to sRGB, judged on the largest channel difference.
//   Inverse: 8-bit sRGB to mHSL, judged on each coordinate; hue only where s is above 0.01.
//   Round trip: 8-bit sRGB to mHSL and back, all in the shader, for the colours the weights reach.
//   Continuity: s = 1 as the hue strength sweeps from 0 to 1, judged on the largest step between
//   neighbouring settings against the libraries' largest step.

import { toSrgb, fromSrgb } from '../../js/mhsl.js';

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

const MAINS = {
  forward: `
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 hsl = vec3(float(p.x) * 2.0, float(p.y % ${FWD.ss}) / 10.0, float(p.y / ${FWD.ss}) * 5.0);
  o = vec4(mhslToSrgb(hsl, uWeights), 1.0);
}`,
  inverse: `
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 rgb = vec3(float(p.x % ${INV.n}), float(p.x / ${INV.n}), float(p.y)) * 15.0 / 255.0;
  o = vec4(mhslFromSrgb(rgb, uWeights), 1.0);
}`,
  plane: `
void main() {
  vec2 p = gl_FragCoord.xy / 1024.0;
  o = vec4(mhslToSrgb(vec3(p.x * 360.0, 1.0, p.y * 100.0), uWeights), 1.0);
}`,
  sweep: `
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 hsl = vec3(float(p.x % ${SWEEP.hues}) * 6.0, 1.0, 10.0 + float(p.x / ${SWEEP.hues}) * 10.0);
  float k = float(p.y) / ${SWEEP.steps}.0;
  o = vec4(mhslToSrgb(hsl, vec3(k, 1.0 - k, uWeights.z)), 1.0);
}`,
  roundTrip: `
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 rgb = vec3(float(p.x % ${INV.n}), float(p.x / ${INV.n}), float(p.y)) * 15.0 / 255.0;
  o = vec4(mhslToSrgb(mhslFromSrgb(rgb, uWeights), uWeights), 1.0);
}`,
};

function createRunner(library) {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) throw new Error('This browser has no WebGL2.');
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('This GPU cannot render to float textures.');
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, '#version 300 es\nin vec2 aPos;\nvoid main() { gl_Position = vec4(aPos, 0.0, 1.0); }');
  const programs = {};
  const program = (name) => {
    if (programs[name]) return programs[name];
    const p = gl.createProgram();
    gl.attachShader(p, vertex);
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER,
      `#version 300 es\nprecision highp float;\nprecision highp int;\n${library}\nuniform vec3 uWeights;\nout vec4 o;\n${MAINS[name]}`));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return (programs[name] = p);
  };
  // Milliseconds per draw of width × height pixels into an 8-bit target, the median of several draws.
  // Measured on the GPU where the browser offers timer queries; otherwise by the clock, waiting for each
  // draw by reading back one pixel, which also counts the wait and so reads high.
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  async function time(name, weights, width, height, reps = 9) {
    const p = program(name);
    gl.useProgram(p);
    gl.uniform3f(gl.getUniformLocation(p, 'uWeights'), ...weights);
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
    const p = program(name);
    gl.useProgram(p);
    gl.uniform3f(gl.getUniformLocation(p, 'uWeights'), ...weights);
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
  return { run, time, timed: timer ? 'GPU timer' : 'clock' };
}

const hueDiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

// OKLab (Ottosson 2020) of gamma-encoded sRGB, for the colour difference ΔE × 100.
function oklab(rgb) {
  const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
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
    const { out, ms } = run('forward', w, W, H);
    let max = 0, over = 0, worst = null, de = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const inp = fwdInput(x, y);
      const ref = toSrgb(inp, w);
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
    const { out, ms } = run('inverse', w, W, H);
    let dl = 0, ds = 0, dh = 0, worstS = null;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ref = fromSrgb(invInput(x, y), w);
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
    const { out, ms } = run('roundTrip', w, W, H);
    let max = 0, n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const rgb = invInput(x, y);
      if (fromSrgb(rgb, w, { clamp: false }).s > 0.999) continue;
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
function testSweep({ run }, lightness) {
  const W = SWEEP.hues * SWEEP.ls, H = SWEEP.steps + 1;
  const { out } = run('sweep', [0, 0, lightness], W, H);
  const at = (x, k) => { const i = 4 * (k * W + x); return [out[i], out[i + 1], out[i + 2]]; };
  // one weight setting at a time, since the libraries keep only a few surfaces
  const refs = [];
  for (let k = 0; k < H; k++) {
    const w = sweepWeights(k, lightness);
    refs.push(Array.from({ length: W }, (_, x) => toSrgb(sweepInput(x), w)));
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

const cls = (ok) => (ok ? 'pass' : 'fail');
const fmt255 = (x) => `${(x * 255).toFixed(2)}/255`;

async function main() {
  const library = await (await fetch(`../mhsl.glsl?${Date.now()}`)).text();
  const sections = [];
  const summary = [gpuName(), navigator.userAgent];
  let allPass = true;
  for (const mode of MODES) {
    const L = mode.limits;
    const runner = createRunner(mode.prefix + library);
    const rows = [];
    let modePass = true;
    summary.push(`${mode.name} (plane timed by ${runner.timed})`);
    for (const w of WEIGHTS) {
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
      const r = testSweep(runner, lightness);
      const pass = r.step <= 1.5 * r.libStep;
      modePass &&= pass;
      sweepRows.push(`<tr><td>(s, 1 − s, ${lightness})</td>
        <td class="n ${cls(pass)}">${r.step.toFixed(2)}</td><td class="n">${r.libStep.toFixed(2)}</td>
        <td class="n">${r.de.toFixed(2)}</td></tr>`);
      console.log(JSON.stringify({ mode: mode.name, sweep: lightness, ...r }));
      summary.push(`sweep (s,1-s,${lightness}) step ${r.step.toFixed(2)} lib ${r.libStep.toFixed(2)} dE ${r.de.toFixed(2)}`);
    }
    allPass &&= modePass;
    summary.push(modePass ? 'PASS' : 'FAIL');
    sections.push(`<h2>${mode.name}: <span class="${cls(modePass)}">${modePass ? 'pass' : 'fail'}</span></h2>
    <table>
      <tr><th>Weights</th><th>Forward, largest difference</th><th>over 1/255</th><th>ΔE × 100</th><th>Inverse, largest Δl / Δs / Δh</th><th>Round trip (colours)</th><th>1024 × 1024 plane</th></tr>
      ${rows.join('\n')}
    </table>
    <p>Limits: forward ${L.srgb ? fmt255(L.srgb) + ' and ' : ''}ΔE × 100 ${L.de}; inverse Δl ${L.l}, Δs ${L.s}, Δh ${L.h}°; round trip ${fmt255(L.roundTrip)}.</p>
    <table>
      <tr><th>Hue strength s from 0 to 1</th><th>Largest step, shader</th><th>libraries</th><th>Largest ΔE × 100 from the libraries</th></tr>
      ${sweepRows.join('\n')}
    </table>
    <p>Steps in ΔE × 100 between neighbouring settings, s every 1/${SWEEP.steps}, at s = 1 on ${SWEEP.hues * SWEEP.ls} colours. A pass needs the shader's largest step to stay within 1.5 times the libraries'.</p>`);
  }
  document.getElementById('results').innerHTML = `
    <p class="${cls(allPass)}" id="verdict">${allPass ? 'All tests pass.' : 'Some tests fail.'}</p>
    ${sections.join('\n')}
    <p>Forward grid ${FWD.hues} × ${FWD.ls * FWD.ss} colours, inverse grid ${INV.n ** 3} colours. The plane is a hue–lightness
    field at s = 1, timed as the median of nine draws, on the GPU where the browser allows it.</p>
    <p>Summary to copy:</p>
    <pre id="summary" style="white-space: pre-wrap">${summary.join('\n')}</pre>`;
}

// The GPU, where the browser tells it.
function gpuName() {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return 'no WebGL2';
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
}

main().catch((e) => {
  document.getElementById('results').innerHTML = `<pre class="fail">${String(e.message || e)}</pre>`;
  console.error(e);
});
