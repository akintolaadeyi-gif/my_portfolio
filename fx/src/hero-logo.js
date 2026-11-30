/*
 * Liquid-metal AKDE mark.
 * Uses the Apache-2.0 @paper-design/shaders package (the same engine behind
 * paper-design/liquid-logo). Nothing from the liquid-logo app itself, which is
 * PolyForm Shield licensed, is copied here.
 *
 * The mask in images/akde-mask.png was produced once, offline, with the
 * package's own toProcessedLiquidMetal(), so visitors never pay for that step.
 */
import {
  ShaderMount,
  liquidMetalFragmentShader,
  getShaderColorFromString,
  LiquidMetalShapes,
  ShaderFitOptions,
  defaultObjectSizing,
} from '@paper-design/shaders';

const root = document.getElementById('heroMark');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

let mount = null;
let loading = false;

function webgl() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) {
    return false;
  }
}

function dispose() {
  if (mount) {
    try { mount.dispose(); } catch (e) {}
    mount = null;
  }
  if (root) root.classList.remove('is-live');
  const fx = root && root.querySelector('.hero-mark-fx');
  if (fx) fx.innerHTML = '';
}

function start() {
  if (!root || mount || loading) return;
  const conn = navigator.connection;
  if (reduce.matches || (conn && conn.saveData) || !webgl()) return;
  const fx = root.querySelector('.hero-mark-fx');
  const url = root.dataset.mask;
  if (!fx || !url) return;

  loading = true;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    loading = false;
    if (reduce.matches || mount) return;
    const mobile = window.matchMedia('(max-width: 840px)').matches;
    const uniforms = {
      u_colorBack: [0, 0, 0, 0], // transparent: only the letterforms are drawn
      u_colorTint: getShaderColorFromString('#ffffff'),
      u_image: img,
      u_contour: 0.45,
      u_distortion: 0.06,
      u_softness: 0.12,
      u_repetition: 2,
      u_shiftRed: 0.25,
      u_shiftBlue: 0.25,
      u_angle: 70,
      u_isImage: true,
      u_shape: LiquidMetalShapes.none,
      u_fit: ShaderFitOptions.contain,
      u_scale: 1,
      u_rotation: 0,
      u_offsetX: 0,
      u_offsetY: 0,
      u_originX: 0.5,
      u_originY: 0.5,
      u_worldWidth: 0,
      u_worldHeight: 0,
    };
    try {
      mount = new ShaderMount(
        fx,
        liquidMetalFragmentShader,
        uniforms,
        { alpha: true, premultipliedAlpha: true, antialias: true },
        0.22, // slow drift
        0,
        mobile ? 1 : 2, // min pixel ratio
        mobile ? 1.0e6 : 3.0e6, // pixel budget
        ['u_image'],
      );
      // reveal the live canvas only after it has painted a couple of frames
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => root.classList.add('is-live'), 120)));
    } catch (err) {
      console.warn('[hero-logo] shader failed, keeping static logo', err);
      mount = null;
    }
  };
  img.onerror = () => { loading = false; };
  img.src = url;
}

if (root) {
  reduce.addEventListener
    ? reduce.addEventListener('change', () => (reduce.matches ? dispose() : start()))
    : reduce.addListener(() => (reduce.matches ? dispose() : start()));
  start();
}
