/*
 * Glass navigation, adapted from dashersw/liquid-glass-js (MIT, (c) 2025 Armagan Amcalar).
 * Same idea as the original: snapshot the page once, then refract that snapshot
 * through a WebGL shader sized to the nav. Changes for this site:
 *  - the real <nav> stays in the DOM (text and links are never drawn into WebGL)
 *  - one rounded-box distance function instead of separate pill/circle paths
 *  - distortion is measured in CSS pixels, not in fractions of the page height
 *  - 49-tap blur instead of ~800 texture reads per pixel
 *  - half-resolution snapshot, capped to the GPU's max texture size
 *  - every failure path leaves the CSS fallback (plain frosted bar) in place
 */

const NAV_ID = 'nav';

const VS = `
attribute vec2 a;
varying vec2 v;
void main() { v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }
`;

const FS = `
precision mediump float;
varying vec2 v;
uniform sampler2D u_tex;
uniform vec2  u_size;      // glass size, css px
uniform vec2  u_origin;    // glass top-left in page css px
uniform vec2  u_page;      // page size, css px
uniform float u_radius;    // corner radius, css px
uniform float u_refract;   // edge displacement, css px
uniform float u_blur;      // blur spread, css px
uniform vec3  u_tint;
uniform float u_tintAmt;
uniform float u_dark;      // 1.0 when the nav sits over a dark section

float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

vec2 boxNormal(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  vec2 s = sign(p);
  if (q.x > 0.0 && q.y > 0.0) return s * normalize(q);
  return q.x > q.y ? vec2(s.x, 0.0) : vec2(0.0, s.y);
}

vec3 sampleAt(vec2 pagePx) {
  return texture2D(u_tex, clamp(pagePx / u_page, 0.0, 1.0)).rgb;
}

void main() {
  vec2 px = vec2(v.x, 1.0 - v.y) * u_size;
  vec2 p = px - u_size * 0.5;
  vec2 half_ = u_size * 0.5;

  float sd = sdBox(p, half_, u_radius);
  float d = max(-sd, 0.0);
  vec2 n = boxNormal(p, half_, u_radius);

  // gentle lens: strongest at the rim, gone a few px inside
  float rim = exp(-d / 6.0);
  vec2 disp = n * rim * u_refract;
  vec2 base = u_origin + px + disp;

  // 7x7 gaussian-ish blur
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  float step_ = u_blur / 3.0;
  for (int i = -3; i <= 3; i++) {
    for (int j = -3; j <= 3; j++) {
      vec2 o = vec2(float(i), float(j));
      float w = exp(-dot(o, o) / 5.0);
      acc += sampleAt(base + o * step_) * w;
      wsum += w;
    }
  }
  vec3 col = acc / wsum;

  // tint keeps text readable whatever sits behind the glass; it strengthens
  // automatically when the backdrop is dark (light nav) or bright (dark nav)
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  float need = mix(smoothstep(0.82, 0.35, lum), smoothstep(0.18, 0.65, lum), u_dark);
  float amt = mix(u_tintAmt, 0.8, need);
  col = mix(col, u_tint, amt);

  // soft top sheen
  col += (1.0 - u_dark) * 0.05 * (1.0 - v.y);
  col += u_dark * 0.05 * (1.0 - v.y);

  // thin specular rim, brighter toward the top-left
  float edge = exp(-d / 1.4);
  float lit = 0.5 + 0.5 * dot(n, normalize(vec2(-0.55, -0.85)));
  col = mix(col, vec3(1.0), edge * lit * mix(0.55, 0.28, u_dark));

  float a = 1.0 - smoothstep(-0.8, 0.8, sd);
  gl_FragColor = vec4(col * a, a);
}
`;

function makeProgram(gl) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader compile failed');
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link failed');
  return p;
}

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) {
    return false;
  }
}

function shouldSkip() {
  if (!webglAvailable()) return 'no-webgl';
  const mq = (q) => window.matchMedia && window.matchMedia(q).matches;
  if (mq('(prefers-reduced-transparency: reduce)')) return 'reduced-transparency';
  const conn = navigator.connection;
  if (conn && conn.saveData) return 'save-data';
  return null;
}

async function takeSnapshot(nav, maxTex) {
  const { default: html2canvas } = await import('html2canvas');
  if (document.fonts && document.fonts.ready) await document.fonts.ready;

  const root = document.documentElement;
  const pageW = Math.max(root.scrollWidth, window.innerWidth);
  const pageH = Math.max(root.scrollHeight, document.body.scrollHeight);
  const scale = Math.min(0.5, maxTex / pageW, maxTex / pageH);

  const canvas = await html2canvas(root, {
    scale,
    backgroundColor: '#ffffff',
    useCORS: true,
    logging: false,
    width: pageW,
    height: pageH,
    windowWidth: pageW,
    windowHeight: window.innerHeight,
    x: 0,
    y: 0,
    scrollX: 0,
    scrollY: 0,
    ignoreElements: (el) =>
      el === nav ||
      el.id === 'cursor' ||
      el.id === 'cursorDot' ||
      el.id === 'pageLoader' ||
      el.id === 'toast' ||
      (el.classList && (el.classList.contains('hero-fx-live') || el.classList.contains('nav-glass'))),
    onclone: (doc) => {
      const st = doc.createElement('style');
      // show everything that scroll-reveal would otherwise hide
      st.textContent = '[data-anim]{opacity:1!important;transform:none!important;transition:none!important}' +
        '.hero-name-line-inner{transform:none!important}.page-loader{display:none!important}';
      doc.head.appendChild(st);
    },
  });
  return { canvas, pageW, pageH };
}

export async function initGlassNav() {
  const nav = document.getElementById(NAV_ID);
  if (!nav || nav.dataset.glass) return;
  const skip = shouldSkip();
  if (skip) {
    nav.dataset.glass = 'off:' + skip;
    return;
  }
  nav.dataset.glass = 'pending';

  const cv = document.createElement('canvas');
  cv.className = 'nav-glass';
  cv.setAttribute('aria-hidden', 'true');
  nav.insertBefore(cv, nav.firstChild);

  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) {
    cv.remove();
    nav.dataset.glass = 'off:context';
    return;
  }

  let program;
  try {
    program = makeProgram(gl);
  } catch (err) {
    console.warn('[glass-nav] shader failed, using fallback', err);
    cv.remove();
    nav.dataset.glass = 'off:shader';
    return;
  }
  gl.useProgram(program);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const U = {};
  ['u_tex', 'u_size', 'u_origin', 'u_page', 'u_radius', 'u_refract', 'u_blur', 'u_tint', 'u_tintAmt', 'u_dark'].forEach(
    (n) => (U[n] = gl.getUniformLocation(program, n)),
  );

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.uniform1i(U.u_tex, 0);

  const maxTex = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048, 4096);
  const mobile = window.matchMedia('(max-width: 840px)').matches;

  let ready = false;
  let page = { w: 1, h: 1 };
  let raf = 0;

  const state = () => {
    const dark = nav.classList.contains('nav--light');
    return {
      dark,
      tint: dark ? [0.04, 0.04, 0.05] : [1, 1, 1],
      amt: dark ? 0.4 : 0.3,
    };
  };

  function resizeCanvas() {
    const r = nav.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
      gl.viewport(0, 0, w, h);
    }
    return r;
  }

  function draw() {
    raf = 0;
    if (!ready) return;
    const r = resizeCanvas();
    const s = state();
    const radius = parseFloat(getComputedStyle(nav).borderTopLeftRadius) || Math.min(r.width, r.height) / 2;
    gl.uniform2f(U.u_size, r.width, r.height);
    gl.uniform2f(U.u_origin, r.left + window.scrollX, r.top + window.scrollY);
    gl.uniform2f(U.u_page, page.w, page.h);
    gl.uniform1f(U.u_radius, Math.min(radius, Math.min(r.width, r.height) / 2));
    gl.uniform1f(U.u_refract, mobile ? 8 : 12);
    gl.uniform1f(U.u_blur, mobile ? 5 : 6);
    gl.uniform3f(U.u_tint, s.tint[0], s.tint[1], s.tint[2]);
    gl.uniform1f(U.u_tintAmt, s.amt);
    gl.uniform1f(U.u_dark, s.dark ? 1 : 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(draw);
  };

  async function capture() {
    try {
      const snap = await takeSnapshot(nav, maxTex);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, snap.canvas);
      page = { w: snap.pageW, h: snap.pageH };
      ready = true;
      nav.dataset.glass = 'on';
      nav.classList.add('nav--glass-on');
      if (window.__glassDebug) window.__glassDebug.snapshot = snap.canvas;
      schedule();
    } catch (err) {
      console.warn('[glass-nav] snapshot failed, using fallback', err);
      ready = false;
      nav.classList.remove('nav--glass-on');
      nav.dataset.glass = 'off:snapshot';
    }
  }

  window.addEventListener('scroll', schedule, { passive: true });
  new ResizeObserver(schedule).observe(nav);
  new MutationObserver(schedule).observe(nav, { attributes: true, attributeFilter: ['class'] });

  let lastW = window.innerWidth;
  let t = 0;
  window.addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (Math.abs(window.innerWidth - lastW) > 40) {
        lastW = window.innerWidth;
        capture();
      } else schedule();
    }, 450);
  });

  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    ready = false;
    nav.classList.remove('nav--glass-on');
    nav.dataset.glass = 'off:context-lost';
  });

  // The snapshot is the one expensive step (it blocks the main thread for a moment),
  // so wait until the headline intro animation has finished, then run when idle.
  const start = () => {
    const go = () => capture();
    if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 3000 });
    else setTimeout(go, 500);
  };
  const INTRO_MS = 3600;
  if (document.readyState === 'complete') setTimeout(start, INTRO_MS);
  else window.addEventListener('load', () => setTimeout(start, INTRO_MS), { once: true });
}

initGlassNav();
