/* Yalynky Shop — 3D Christmas tree rendered on the GPU (WebGL).
   The CPU only updates a few uniforms per frame, so it stays smooth on phones. */
(function () {
  'use strict';
  const stage = document.getElementById('stage');
  const cv = document.getElementById('tree');
  if (!stage || !cv) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = Math.PI * 2;
  const rnd = Math.random;

  /* ---------- tree shape ---------- */
  const TIERS = 8, RMAX = 0.78;
  const tierR = t => { const f = (t * TIERS) % 1; return RMAX * (0.05 + 0.95 * t) * (0.6 + 0.4 * Math.pow(f, 0.8)); };
  const envR = t => RMAX * (0.05 + 0.95 * t) * 0.97;
  const yOf = t => 1 - 2 * t;

  const small = Math.min(innerWidth, innerHeight) < 700;
  const lowEnd = (navigator.hardwareConcurrency || 4) <= 4 && small;
  const Q = lowEnd ? 0.55 : small ? 0.75 : 1;

  // attribute layout per vertex: x y z | r g b | r2 g2 b2 | size phase type
  const A = [], B = [];
  const push = (arr, x, y, z, c, c2, size, type) => arr.push(x, y, z, c[0], c[1], c[2], c2[0], c2[1], c2[2], size, rnd(), type);
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

  // needles (opaque, lit)
  const G1 = [0.05, 0.25, 0.13], G2 = [0.11, 0.43, 0.24], G3 = [0.2, 0.58, 0.33], FROST = [0.86, 0.95, 0.9];
  const NN = Math.round(12000 * Q);
  for (let i = 0; i < NN; i++) {
    const t = Math.sqrt(rnd()) * 0.985 + 0.015;
    const R = tierR(t);
    const k = Math.pow(rnd(), 0.28);
    const a = rnd() * TAU, r = R * k;
    const f = (t * TIERS) % 1;
    const y = yOf(t) - 0.07 * k * f;
    let col = mix(G1, rnd() < 0.55 ? G2 : G3, Math.pow(k, 1.6) * (0.55 + 0.45 * rnd()));
    if (k > 0.9 && rnd() < 0.22 * (1.2 - t)) col = mix(col, FROST, 0.55 + 0.4 * rnd());
    push(A, Math.cos(a) * r, y, Math.sin(a) * r, col, col, 8 + rnd() * 5, 0);
  }
  // trunk
  for (let i = 0; i < 160 * Q; i++) {
    const a = rnd() * TAU, r = 0.05 * rnd();
    push(A, Math.cos(a) * r, -1 - rnd() * 0.13, Math.sin(a) * r, [0.24, 0.14, 0.07], [0, 0, 0], 4, 0);
  }
  // ornaments (opaque shiny balls)
  const ORN = [[0.83, 0.1, 0.16], [0.95, 0.95, 0.97], [0.72, 0.08, 0.14], [0.78, 0.84, 0.92], [0.9, 0.7, 0.35]];
  const NO = Math.round(85 * Math.max(Q, 0.7));
  for (let i = 0; i < NO; i++) {
    const t = 0.12 + Math.sqrt(rnd()) * 0.85;
    const a = rnd() * TAU, r = tierR(t) * (0.9 + rnd() * 0.08);
    const c = ORN[i % ORN.length];
    push(A, Math.cos(a) * r, yOf(t) - 0.02, Math.sin(a) * r, c, c, 11 + t * 9, 2);
  }

  // garland lights (additive): two spiral strands + scattered fairy lights
  const WARM = [1, 0.78, 0.48];
  const MULTI = [[1, 0.18, 0.25], [0.2, 1, 0.45], [0.25, 0.55, 1], [1, 0.82, 0.2], [1, 0.35, 0.9]];
  const NL = Math.round(260 * Q);
  for (let s = 0; s < 2; s++) for (let i = 0; i < NL; i++) {
    const t = 0.05 + (i / NL) * 0.93;
    const a = t * TAU * 5.2 + s * Math.PI;
    const r = envR(t) * 1.02;
    push(B, Math.cos(a) * r, yOf(t) - 0.03, Math.sin(a) * r, WARM, MULTI[(i + s * 2) % 5], 7 + t * 3, 1);
  }
  for (let i = 0; i < 380 * Q; i++) {
    const t = 0.06 + Math.sqrt(rnd()) * 0.92;
    const a = rnd() * TAU, r = tierR(t) * (0.93 + rnd() * 0.08);
    push(B, Math.cos(a) * r, yOf(t), Math.sin(a) * r, WARM, MULTI[i % 5], 5 + rnd() * 3, 1);
  }
  // star on top
  push(B, 0, 1.1, 0, [1, 0.9, 0.7], [1, 0.9, 0.7], 120, 3);
  // floating sparkles around the tree
  for (let i = 0; i < 360 * Q; i++) {
    const a = rnd() * TAU, r = 0.35 + rnd() * 1.05;
    push(B, Math.cos(a) * r, rnd() * 2.6 - 1.3, Math.sin(a) * r, [1, 0.95, 0.85], [1, 1, 1], 2 + rnd() * 3.5, 4);
  }

  /* ---------- shaders ---------- */
  const VS = `
attribute vec3 aP; attribute vec3 aC; attribute vec3 aC2; attribute vec3 aM;
uniform float uT, uRot, uTilt, uAsp, uLit, uScale, uGrow, uF, uMaxPt, uMotion;
varying vec3 vC; varying float vA; varying float vType; varying float vPh;
void main(){
  vec3 q = aP; vPh = aM.y; float type = aM.z; float ph = aM.y;
  if (type > 3.5) {
    q.y = mod(aP.y + uT * 0.07 * uMotion + 1.3, 2.6) - 1.3;
    float ang = atan(aP.z, aP.x) + uT * 0.12 * uMotion; float rr = length(aP.xz);
    q.x = cos(ang) * rr; q.z = sin(ang) * rr;
  }
  float ca = cos(uRot), sa = sin(uRot);
  vec3 r = vec3(q.x * ca - q.z * sa, q.y, q.x * sa + q.z * ca);
  float ct = cos(uTilt), st = sin(uTilt);
  r = vec3(r.x, r.y * ct - r.z * st, r.y * st + r.z * ct);
  float d = 3.7 - r.z;
  float tw = mix(0.9, 0.55 + 0.45 * sin(uT * 2.6 + ph * 6.2831), uMotion);
  vType = type; vA = 1.0; vC = aC;
  float shade = 0.62 + 0.38 * smoothstep(-0.9, 0.9, r.z);
  if (type < 0.5 || (type > 1.5 && type < 2.5)) vC = aC * shade;
  if (type > 0.5 && type < 1.5) {
    vC = mix(aC, aC2, uLit);
    float chase = mix(0.9, 0.5 + 0.5 * sin(uT * 6.0 - aP.y * 9.0 + ph * 3.0), uMotion);
    vA = mix(tw, 0.35 + 0.65 * chase, uLit) * (0.55 + 0.45 * shade);
  }
  if (type > 3.5) vA = (0.25 + 0.5 * tw) * smoothstep(1.3, 0.8, abs(q.y));
  float show = step(aP.y, -1.2 + uGrow * 2.5);
  if (type > 2.5 && type < 3.5) show = smoothstep(0.9, 1.0, uGrow);
  if (type > 3.5) show = uGrow;
  gl_Position = vec4(r.x * uF / d / uAsp, (r.y + 0.115) * uF / d, (d - 3.7) / 3.0, 1.0);
  float pulse = (type > 2.5 && type < 3.5) ? (1.0 + 0.08 * sin(uT * 3.0) * uMotion) : 1.0;
  gl_PointSize = min(uMaxPt, aM.x * uScale * (3.7 / d) * show * pulse);
}`;
  const FS = `
precision mediump float;
varying vec3 vC; varying float vA; varying float vType; varying float vPh;
uniform float uTs;
void main(){
  vec2 pc = gl_PointCoord * 2.0 - 1.0; float r = length(pc);
  if (vType < 0.5) {
    float ang = -0.5 + (vPh - 0.5) * 1.4;
    float n = 0.0;
    for (int i = 0; i < 3; i++) {
      float a = ang + float(i - 1) * 0.75;
      vec2 q = vec2(cos(a) * pc.x + sin(a) * pc.y, -sin(a) * pc.x + cos(a) * pc.y);
      n = max(n, step(abs(q.y), 0.13 + 0.07 * (1.0 - abs(q.x))) * step(abs(q.x), 0.98));
    }
    if (n < 0.5) discard;
    gl_FragColor = vec4(vC * (1.15 - r * 0.5), 1.0);
  } else if (vType < 1.5) {
    float a = (smoothstep(0.45, 0.0, r) + exp(-r * r * 4.5) * 0.65) * vA;
    gl_FragColor = vec4(vC * a, a);
  } else if (vType < 2.5) {
    if (r > 1.0) discard;
    vec3 n = vec3(pc.x, -pc.y, sqrt(1.0 - r * r));
    vec3 L = normalize(vec3(-0.45, 0.6, 0.75));
    float diff = max(dot(n, L), 0.0);
    float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
    gl_FragColor = vec4(vC * (0.18 + 0.9 * diff) + spec * 0.9, 1.0);
  } else if (vType < 3.5) {
    float ang = atan(pc.y, pc.x) + 1.5708 + uTs * 0.3;
    float edge = 0.32 * (0.42 + 0.58 * pow(abs(cos(ang * 2.5)), 2.2));
    float body = smoothstep(edge + 0.02, edge - 0.02, r);
    float glow = exp(-r * 4.5) * 0.9;
    float rays = pow(max(0.0, 1.0 - abs(pc.x) * 14.0), 2.0) * (1.0 - abs(pc.y)) + pow(max(0.0, 1.0 - abs(pc.y) * 14.0), 2.0) * (1.0 - abs(pc.x));
    float a = clamp(body + glow + rays * 0.7, 0.0, 1.0);
    vec3 col = mix(vec3(1.0, 0.8, 0.45), vec3(1.0, 0.98, 0.92), body);
    gl_FragColor = vec4(col * a, a);
  } else {
    float a = exp(-r * r * 7.0) * vA;
    gl_FragColor = vec4(vC * a, a);
  }
}`;

  let gl = null, U = {}, attrs = [], bufA = null, bufB = null, maxPt = 64, contextLost = false;
  let W = 0, H = 0, dpr = 1;

  function sh(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function mkBuf(arr) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
    return { b, n: arr.length / 12 };
  }
  function bind(buf) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.b);
    attrs.forEach(([l, o]) => gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 48, o * 4));
  }
  function resize() {
    if (!gl || contextLost) return;
    const r = cv.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 2);
    W = Math.max(1, Math.round(r.width * dpr));
    H = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    gl.viewport(0, 0, W, H);
  }
  function initGL() {
    gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) { stage.classList.add('no-gl'); return false; }
    let prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) {
      console.warn('tree fallback', e);
      stage.classList.add('no-gl');
      gl = null;
      return false;
    }
    stage.classList.remove('no-gl');
    gl.useProgram(prog);
    const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
    maxPt = (range && range[1]) ? range[1] : 64;
    U = {};
    ['uT', 'uTs', 'uRot', 'uTilt', 'uAsp', 'uLit', 'uScale', 'uGrow', 'uF', 'uMaxPt', 'uMotion'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
    bufA = mkBuf(A);
    bufB = mkBuf(B);
    attrs = [['aP', 0], ['aC', 3], ['aC2', 6], ['aM', 9]].map(([n, o]) => [gl.getAttribLocation(prog, n), o]);
    attrs.forEach(([l]) => gl.enableVertexAttribArray(l));
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    resize();
    return true;
  }

  if (!initGL()) return;

  if ('ResizeObserver' in window) new ResizeObserver(() => { resize(); drawStaticIfReduced(); }).observe(cv);
  else addEventListener('resize', () => { resize(); drawStaticIfReduced(); });

  /* ---------- interaction ---------- */
  const baseVel = reduce ? 0 : 0.27; // rad/s (equivalent to 0.0045 at 60Hz)
  let rot = 0, vel = baseVel, drag = false, lastX = 0, tilt = 0.12, tiltT = 0.12;
  let lit = 0, litT = 0, grow = reduce ? 1 : 0, animT = 0;
  const hint = document.getElementById('dragHint');

  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    drag = true; lastX = e.clientX;
    if (hint) hint.style.opacity = 0;
    try { stage.setPointerCapture(e.pointerId); } catch (err) { }
  });
  addEventListener('pointermove', e => {
    if (drag) {
      const dx = e.clientX - lastX; lastX = e.clientX;
      vel = reduce ? 0 : dx * 0.054;
      rot += dx * 0.009;
      if (reduce) draw();
    } else if (!reduce && e.pointerType === 'mouse') {
      tiltT = 0.12 + (e.clientY / innerHeight - 0.5) * 0.12;
    }
  }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, () => { drag = false; }));

  /* ---------- loop (paused when off-screen, tab hidden or context lost) ---------- */
  let visible = true, running = false, lastNow = performance.now();

  function draw() {
    if (!gl || contextLost) return;
    const asp = W / H;
    const F = Math.min(2.63, asp * 4.3);
    gl.uniform1f(U.uT, animT);
    gl.uniform1f(U.uTs, reduce ? 0 : animT % 62.83);
    gl.uniform1f(U.uRot, rot);
    gl.uniform1f(U.uTilt, tilt);
    gl.uniform1f(U.uAsp, asp);
    gl.uniform1f(U.uLit, lit);
    gl.uniform1f(U.uGrow, grow);
    gl.uniform1f(U.uF, F);
    gl.uniform1f(U.uMaxPt, maxPt);
    gl.uniform1f(U.uMotion, reduce ? 0 : 1);
    gl.uniform1f(U.uScale, (H / 620) * (F / 2.63));

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND); gl.depthMask(true);
    bind(bufA); gl.drawArrays(gl.POINTS, 0, bufA.n);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    bind(bufB); gl.drawArrays(gl.POINTS, 0, bufB.n);
  }
  function drawStaticIfReduced() { if (reduce) draw(); }

  function kick() {
    if (!running && !contextLost && visible && !document.hidden) {
      running = true;
      lastNow = performance.now();
      requestAnimationFrame(frame);
    }
  }
  function frame(now) {
    if (contextLost || !visible || document.hidden) { running = false; return; }
    const dt = Math.min(Math.max((now - lastNow) / 1000, 0), 0.05);
    lastNow = now;
    if (!reduce) {
      animT += dt;
      if (document.body.classList.contains('loaded')) grow = Math.min(1, grow + 0.51 * dt);
      if (!drag) {
        vel += (baseVel - vel) * (1 - Math.exp(-1.2 * dt));
        rot += vel * dt;
      }
      tilt += (tiltT - tilt) * (1 - Math.exp(-3.1 * dt));
      lit += (litT - lit) * (1 - Math.exp(-4.4 * dt));
      draw();
      requestAnimationFrame(frame);
    } else {
      lit = litT;
      grow = 1;
      draw();
      running = false;
    }
  }

  cv.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    contextLost = true;
    running = false;
    stage.classList.add('no-gl');
  });
  cv.addEventListener('webglcontextrestored', () => {
    contextLost = false;
    if (initGL()) {
      draw();
      kick();
    }
  });

  window.YTree = {
    setLit(v) {
      litT = v ? 1 : 0;
      if (reduce) { lit = litT; draw(); }
      else kick();
    }
  };

  new IntersectionObserver(e => { visible = e[0].isIntersecting; kick(); }, { rootMargin: '100px' }).observe(stage);
  document.addEventListener('visibilitychange', kick);
  kick();
})();
