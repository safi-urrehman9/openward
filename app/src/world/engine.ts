/**
 * Draws the point-cloud world with plain WebGL2: one buffer, one shader, one draw call per frame.
 * The page owns scrolling; the engine only reads a progress value (0..1) and eases the camera toward it.
 */
import { STRIDE, ECG_POINTS, ECG_SPAN, STATIONS, buildWorld, cameraAt, resampleTrace } from "./scene.js";

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 a_pos;
layout(location=1) in vec4 a_col;
layout(location=2) in float a_size;
layout(location=3) in float a_kind;
layout(location=4) in float a_seed;
uniform mat4 u_proj, u_view;
uniform float u_time, u_beat, u_dpr, u_sweepX;
uniform vec3 u_heart, u_ecg, u_orbit;
out vec4 v_col;
void main() {
  vec3 p = a_pos;
  float a = a_col.a;
  if (a_kind == 1.0 || a_kind == 6.0) { // the heart: the ventricles beat, and the whole heart turns slowly
    if (a_kind == 1.0) { p = u_heart + (p - u_heart) * (1.0 - 0.045 * u_beat); a *= 0.85 + 0.35 * u_beat; }
    float ang = 0.55 * sin(u_time * 0.22), s = sin(ang), c = cos(ang);
    vec3 d = p - u_heart; p = u_heart + vec3(c * d.x + s * d.z, d.y, -s * d.x + c * d.z);
  }
  else if (a_kind == 2.0) {
    float behind = mod(u_sweepX - (p.x - u_ecg.x) + 56.0, 28.0);
    a *= behind < 0.25 ? 1.6 : 0.12 + 0.88 * exp(-behind / 9.0);
  }
  else if (a_kind == 3.0) { a *= 0.55 + 0.45 * sin(u_time * (0.8 + a_seed * 2.2) + a_seed * 40.0); }
  else if (a_kind == 4.0) { // an infusion drop: forms, falls through the drip chamber, and fades
    float f = fract(u_time * 0.8 + floor(a_seed * 3.0) / 3.0);
    p.y -= 0.85 * f * f;
    a *= smoothstep(0.0, 0.1, f) * (1.0 - smoothstep(0.85, 1.0, f));
  }
  else if (a_kind == 5.0) {
    float s = sin(u_time * 0.25), c = cos(u_time * 0.25);
    vec3 d = p - u_orbit; p = u_orbit + vec3(c * d.x - s * d.z, d.y, s * d.x + c * d.z);
  }
  vec4 eye = u_view * vec4(p, 1.0);
  gl_Position = u_proj * eye;
  float dist = -eye.z;
  gl_PointSize = clamp(a_size * u_dpr * 14.0 / max(dist, 0.5), 1.0, 48.0 * u_dpr);
  float fog = (1.0 - smoothstep(14.0, 40.0, dist)) * smoothstep(0.2, 2.0, dist);
  v_col = vec4(a_col.rgb, a * fog);
}`;

const FS = `#version 300 es
precision mediump float;
in vec4 v_col;
out vec4 o;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float g = pow(1.0 - smoothstep(0.0, 0.5, d), 1.3);
  o = vec4(v_col.rgb * g * min(v_col.a * 1.8, 1.0), 1.0);
}`;

/** Perspective projection with an optional lens shift: shiftX moves the whole picture right by that much of the
 *  half-width (0.3 = 15% of the screen), so on wide screens the world sits beside the text instead of under it. */
export function perspective(fovy: number, aspect: number, near: number, far: number, shiftX = 0): Float32Array {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -shiftX, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function lookAt(e: number[], t: number[]): Float32Array {
  let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2];
  let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
  let xx = zz, xy = 0, xz = -zx; // up (0,1,0) × z
  l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
    -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

export interface World {
  /** Scroll progress through the page, 0..1. */
  setProgress(p: number): void;
  /** Pointer position, -1..1 on each axis, for a little parallax. */
  setPointer(x: number, y: number): void;
  /** Moves the picture sideways (see perspective); eased so a resize or rotation doesn't jump. */
  setShift(x: number): void;
  /** Replaces the ECG trace (lead II, mV, any length) and the heart rate driving the beat. */
  setTrace(mv: ArrayLike<number>, bpm: number): void;
  stop(): void;
}

export interface WorldOptions { detail: number; dpr: number; calculators: number; trace: Float32Array; bpm: number }

/** Returns null when WebGL2 or the shaders are unavailable; calls onFail if drawing later breaks. */
export function startWorld(canvas: HTMLCanvasElement, opt: WorldOptions, onFail: () => void = () => undefined): World | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: false });
  if (!gl) return null;
  let prog: WebGLProgram;
  try {
    prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  } catch { return null; }

  const world = buildWorld(opt.detail, opt.calculators, opt.trace);
  const buf = gl.createBuffer()!;
  const vao = gl.createVertexArray()!;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, world.data, gl.DYNAMIC_DRAW);
  const F = 4, B = STRIDE * F;
  [[0, 3, 0], [1, 4, 3], [2, 1, 7], [3, 1, 8], [4, 1, 9]].forEach(([loc, size, off]) => {
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, B, off * F);
  });
  gl.useProgram(prog);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = { proj: U("u_proj"), view: U("u_view"), time: U("u_time"), beat: U("u_beat"), dpr: U("u_dpr"), sweep: U("u_sweepX"), heart: U("u_heart"), ecg: U("u_ecg"), orbit: U("u_orbit") };
  const center = (id: string) => STATIONS.find((s) => s.id === id)!.center;
  gl.uniform3fv(u.heart, center("hero")); gl.uniform3fv(u.ecg, center("ecg")); gl.uniform3fv(u.orbit, center("ai"));
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0.016, 0.02, 0.04, 1);

  let target = 0, shown = 0, px = 0, py = 0, spx = 0, spy = 0, bpm = opt.bpm, shift = 0, shiftShown = 0;
  let raf = 0, running = true, lastW = 0, lastH = 0;
  const t0 = performance.now();

  function size() {
    const w = Math.round(canvas.clientWidth * opt.dpr), h = Math.round(canvas.clientHeight * opt.dpr);
    if (w !== lastW || h !== lastH) { canvas.width = lastW = w; canvas.height = lastH = h; gl!.viewport(0, 0, w, h); }
  }

  function frame(now: number) {
    if (!running) return;
    if (!canvas.isConnected) { api.stop(); return; }
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    try { draw(now); } catch { api.stop(); onFail(); }
  }

  function draw(now: number) {
    size();
    if (gl!.isContextLost()) throw new Error("context lost");
    const t = (now - t0) / 1000;
    shown += (target - shown) * 0.08;
    spx += (px - spx) * 0.05; spy += (py - spy) * 0.05; shiftShown += (shift - shiftShown) * 0.06;
    const { eye, target: look } = cameraAt(shown);
    const e = [eye[0] + spx * 1.2, eye[1] - spy * 0.8, eye[2]];
    const phase = (t * bpm / 60) % 1;
    const beat = Math.exp(-((phase - 0.08) ** 2) / 0.0025) + 0.45 * Math.exp(-((phase - 0.4) ** 2) / 0.006);
    gl!.uniformMatrix4fv(u.proj, false, perspective(0.9, lastW / Math.max(lastH, 1), 0.1, 200, shiftShown));
    gl!.uniformMatrix4fv(u.view, false, lookAt(e, look));
    gl!.uniform1f(u.time, t); gl!.uniform1f(u.beat, Math.min(beat, 1)); gl!.uniform1f(u.dpr, opt.dpr);
    gl!.uniform1f(u.sweep, ((t * 5.6) % ECG_SPAN) - ECG_SPAN / 2); // 25 mm/s paper feel: the whole strip redraws in about 5 s
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.drawArrays(gl!.POINTS, 0, world.count);
  }

  const api: World = {
    setProgress(p) { target = Math.min(Math.max(p, 0), 1); },
    setPointer(x, y) { px = x; py = y; },
    setShift(x) { shift = Math.min(Math.max(x, -0.6), 0.6); },
    setTrace(mv, rate) {
      bpm = rate;
      const ys = resampleTrace(mv), c = center("ecg");
      const slice = world.data.subarray(world.ecgStart * STRIDE, (world.ecgStart + ECG_POINTS) * STRIDE);
      for (let i = 0; i < ECG_POINTS; i++) slice[i * STRIDE + 1] = c[1] + ys[i] * 2.2; // only y changes
      gl!.bindBuffer(gl!.ARRAY_BUFFER, buf);
      gl!.bufferSubData(gl!.ARRAY_BUFFER, world.ecgStart * STRIDE * 4, slice);
    },
    stop() {
      if (!running) return;
      running = false; cancelAnimationFrame(raf);
      gl!.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
  raf = requestAnimationFrame(frame);
  return api;
}
