// Runs glsl/mhsl-chroma.glsl on grids of inputs, reads the results back as floats and compares them with
// js/mhsl-chroma.js:
//   Forward: mHSL to sRGB, judged on the largest channel difference and on ΔE in OKLab.
//   Inverse: 8-bit sRGB to mHSL, judged on each coordinate; hue only where s is above 0.01.
//   Round trip: 8-bit sRGB to mHSL and back, all in the shader.
//   Corners: s = 1 at the h and l of red, yellow, green, cyan, blue and magenta gives them, and they come back at s = 1.
// Then it times a 1024 × 1024 hue–lightness plane at s = 1, with this shader and with glsl/mhsl.glsl in both its modes.

import { toSrgb, fromSrgb } from '../../js/mhsl-chroma.js';

const LIMITS = { srgb: 0.5 / 255, de: 0.1, l: 1e-3, s: 1e-3, h: 0.01, roundTrip: 0.5 / 255, corner: 0.5 / 255 };

const FWD = { hues: 180, ls: 21, ss: 11 };     // hue every 2°, l every 5, s every 0.1
const fwdInput = (x, y) => ({ h: x * 2, s: (y % FWD.ss) / 10, l: Math.floor(y / FWD.ss) * 5 });
const INV = { n: 18 };                          // 8-bit channels every 15
const invInput = (x, y) => [(x % INV.n) * 15, Math.floor(x / INV.n) * 15, y * 15].map((v) => v / 255);
const CORNERS = [[1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1]];

// One fragment shader for the tests, chosen by uKind, so that mhslToSrgb and mhslFromSrgb are each called from one place.
const MAIN = `
uniform int uKind;
uniform vec3 uCorner[6];
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 hsl;
  if (uKind == 3) {                        // corners: s = 1 at their h and l, then s of their RGB
    vec3 rgb = vec3(p.x == 0 || p.x == 1 || p.x == 5, p.x >= 1 && p.x <= 3, p.x >= 3 && p.x <= 5);
    if (p.y == 0) hsl = uCorner[p.x]; else hsl = mhslFromSrgb(rgb);
    o = vec4(p.y == 0 ? mhslToSrgb(hsl) : hsl, 1.0);
    return;
  }
  if (uKind == 0) {                        // forward grid
    hsl = vec3(float(p.x) * 2.0, float(p.y % ${FWD.ss}) / 10.0, float(p.y / ${FWD.ss}) * 5.0);
  } else {                                 // inverse, round trip: 8-bit sRGB every 15
    hsl = mhslFromSrgb(vec3(float(p.x % ${INV.n}), float(p.x / ${INV.n}), float(p.y)) * 15.0 / 255.0);
  }
  o = vec4(uKind == 1 ? hsl : mhslToSrgb(hsl), 1.0);
}`;
const PLANE = `
out vec4 o;
void main() {
  vec2 q = gl_FragCoord.xy / 1024.0;
  o = vec4(mhslToSrgb(vec3(q.x * 360.0, 1.0, q.y * 100.0)), 1.0);
}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const status = (text) => { document.getElementById('results').textContent = text; };
const cls = (ok) => (ok ? 'pass' : 'fail');
const fmt255 = (x) => `${(x * 255).toFixed(3)}/255`;
const hueDiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

function oklab(rgb) {
  const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const deltaE = (a, b) => 100 * Math.hypot(...oklab(a).map((x, i) => x - oklab(b)[i]));

function context() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) throw new Error("The browser didn't give this page a WebGL2 context.");
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('This GPU cannot render to float textures.');
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const shader = (type, source) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    return sh;
  };
  const vertex = shader(gl.VERTEX_SHADER, '#version 300 es\nin vec2 aPos;\nvoid main() { gl_Position = vec4(aPos, 0.0, 1.0); }');
  // Compiled in the background where the browser allows it. Returns the program and the seconds it took.
  async function build(library, main, what) {
    const t0 = performance.now();
    const fragment = shader(gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;\nprecision highp int;\n${library}\n${main}`);
    const prog = gl.createProgram();
    gl.attachShader(prog, vertex);
    gl.attachShader(prog, fragment);
    gl.linkProgram(prog);
    if (parallel) {
      while (!gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) {
        status(`${what}… ${((performance.now() - t0) / 1000).toFixed(0)} s`);
        await sleep(50);
      }
    }
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(`${what}: the shader didn't compile: ${gl.getShaderInfoLog(fragment) || gl.getProgramInfoLog(prog)}`);
    }
    return { prog, seconds: (performance.now() - t0) / 1000 };
  }
  function target(prog, width, height, float) {
    gl.useProgram(prog);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.viewport(0, 0, width, height);
    return () => { gl.deleteFramebuffer(fb); gl.deleteTexture(texture); };
  }
  function run(prog, kind, width, height) {
    const done = target(prog, width, height, true);
    gl.uniform1i(gl.getUniformLocation(prog, 'uKind'), kind);
    if (kind === 3) gl.uniform3fv(gl.getUniformLocation(prog, 'uCorner'), CORNERS.flatMap((rgb) => { const { h, l } = fromSrgb(rgb); return [h, 1, l]; }));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const out = new Float32Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, out);
    done();
    return out;
  }
  // Milliseconds per draw, the median of nine, on the GPU timer where the browser offers it, else by the clock.
  async function time(prog, width, height) {
    const done = target(prog, width, height, false);
    const px = new Uint8Array(4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const times = [];
    for (let r = 0; r < 9; r++) {
      if (timer) {
        const query = gl.createQuery();
        gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.endQuery(timer.TIME_ELAPSED_EXT);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let k = 0; k < 400 && !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE); k++) await sleep(5);
        if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) times.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6);
        gl.deleteQuery(query);
      } else {
        const t0 = performance.now();
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        times.push(performance.now() - t0);
      }
    }
    done();
    return times.length ? times.sort((a, b) => a - b)[times.length >> 1] : NaN;
  }
  const renderer = () => {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  };
  return { build, run, time, timed: timer ? 'GPU timer' : 'clock', renderer, dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext() };
}

async function main() {
  const fetchText = async (file) => (await fetch(`../${file}?${Date.now()}`)).text();
  const chroma = await fetchText('mhsl-chroma.glsl');
  const full = await fetchText('mhsl.glsl');
  const gl = context();
  status('Compiling…');
  const { prog, seconds } = await gl.build(chroma, MAIN, 'Compiling the tests');
  const res = {};

  status('Forward…');
  await sleep(0);
  {
    const W = FWD.hues, H = FWD.ls * FWD.ss, out = gl.run(prog, 0, W, H);
    let max = 0, de = 0, worst = null;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const inp = fwdInput(x, y), ref = toSrgb(inp), k = 4 * (y * W + x);
      const got = [out[k], out[k + 1], out[k + 2]];
      const d = Math.max(...got.map((c, i) => Math.abs(c - ref[i])));
      if (d > max) { max = d; worst = inp; }
      de = Math.max(de, deltaE(got, ref));
    }
    res.forward = { max, de, worst, n: W * H };
  }
  status('Inverse and round trip…');
  await sleep(0);
  {
    const W = INV.n * INV.n, H = INV.n, out = gl.run(prog, 1, W, H), back = gl.run(prog, 2, W, H);
    let dl = 0, ds = 0, dh = 0, rt = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const rgb = invInput(x, y), ref = fromSrgb(rgb), k = 4 * (y * W + x);
      dl = Math.max(dl, Math.abs(out[k + 2] - ref.l));
      ds = Math.max(ds, Math.abs(out[k + 1] - ref.s));
      if (ref.s > 0.01) dh = Math.max(dh, hueDiff(out[k], ref.h));
      if (fromSrgb(rgb, { clamp: false }).s <= 1) rt = Math.max(rt, ...[0, 1, 2].map((i) => Math.abs(back[k + i] - rgb[i])));
    }
    res.inverse = { dl, ds, dh, n: W * H };
    res.roundTrip = rt;
  }
  status('Corners…');
  {
    const out = gl.run(prog, 3, 6, 2);
    let max = 0, s = 1;
    CORNERS.forEach((rgb, i) => {
      max = Math.max(max, ...rgb.map((c, k) => Math.abs(out[4 * i + k] - c)));
      s = Math.min(s, out[4 * (6 + i) + 1]);
    });
    res.corners = { max, s };
  }
  // the plane, with this shader and with mhsl.glsl at its default weights (0, 1, 0), in both modes
  const planes = [];
  for (const [name, library] of [['mhsl-chroma.glsl', chroma], ['mhsl.glsl, fast', full],
    ['mhsl.glsl, matching the libraries', '#define MHSL_MATCH_LIBRARIES 1\n' + full]]) {
    status(`Timing ${name}…`);
    const p = await gl.build(library, PLANE, `Compiling the plane for ${name}`);
    planes.push({ name, compile: p.seconds, ms: await gl.time(p.prog, 1024, 1024) });
  }

  const L = LIMITS;
  const pass = {
    forward: res.forward.max <= L.srgb && res.forward.de <= L.de,
    inverse: res.inverse.dl <= L.l && res.inverse.ds <= L.s && res.inverse.dh <= L.h,
    roundTrip: res.roundTrip <= L.roundTrip,
    corners: res.corners.max <= L.corner && res.corners.s >= 0.999,
  };
  const all = Object.values(pass).every(Boolean);
  const gpu = gl.renderer();
  const summary = [
    `mhsl-chroma.glsl against mhsl-chroma.js on ${gpu}`, navigator.userAgent,
    `compiled in ${seconds.toFixed(2)} s`,
    `forward (${res.forward.n}): largest ${fmt255(res.forward.max)}, ΔE × 100 ${res.forward.de.toFixed(3)}`,
    `inverse (${res.inverse.n}): Δl ${res.inverse.dl.toExponential(1)} Δs ${res.inverse.ds.toExponential(1)} Δh ${res.inverse.dh.toExponential(1)}°`,
    `round trip: ${fmt255(res.roundTrip)}`,
    `corners: ${fmt255(res.corners.max)}, s ${res.corners.s.toFixed(6)}`,
    ...planes.map((p) => `plane ${p.name}: ${p.ms.toFixed(2)} ms (compiled in ${p.compile.toFixed(2)} s)`),
    all ? 'PASS' : 'FAIL',
  ];
  console.log(summary.join('\n'));
  gl.dispose();
  document.getElementById('results').innerHTML = `
    <p class="${cls(all)}" id="verdict">${all ? 'All tests pass.' : 'Some tests fail.'}</p>
    <p>${gpu}. Compiled in ${seconds.toFixed(2)} s.</p>
    <table>
      <tr><th>Test</th><th>Result</th><th>Limit</th></tr>
      <tr><td>mHSL to sRGB, ${res.forward.n} colours</td><td class="n ${cls(pass.forward)}">${fmt255(res.forward.max)}, ΔE × 100 ${res.forward.de.toFixed(3)}</td><td>${fmt255(L.srgb)}, ${L.de}</td></tr>
      <tr><td>sRGB to mHSL, ${res.inverse.n} colours: Δl / Δs / Δh</td><td class="n ${cls(pass.inverse)}">${res.inverse.dl.toExponential(1)} / ${res.inverse.ds.toExponential(1)} / ${res.inverse.dh.toExponential(1)}°</td><td>${L.l} / ${L.s} / ${L.h}°</td></tr>
      <tr><td>Round trip in the shader</td><td class="n ${cls(pass.roundTrip)}">${fmt255(res.roundTrip)}</td><td>${fmt255(L.roundTrip)}</td></tr>
      <tr><td>Corners at s = 1, and their s</td><td class="n ${cls(pass.corners)}">${fmt255(res.corners.max)}, ${res.corners.s.toFixed(6)}</td><td>${fmt255(L.corner)}, 0.999</td></tr>
    </table>
    <table>
      <tr><th>1024 × 1024 plane at s = 1 (${gl.timed})</th><th>Draw</th><th>Compile</th></tr>
      ${planes.map((p) => `<tr><td>${p.name}</td><td class="n">${p.ms.toFixed(2)} ms</td><td class="n">${p.compile.toFixed(2)} s</td></tr>`).join('\n')}
    </table>
    <p>Summary to copy:</p>
    <pre id="summary" style="white-space: pre-wrap">${summary.join('\n')}</pre>`;
}

main().catch((e) => {
  document.getElementById('results').innerHTML = `<p class="fail" id="verdict">Error: ${e.message}</p>`;
  console.error(e);
});
