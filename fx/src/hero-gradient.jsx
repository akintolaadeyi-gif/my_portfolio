/*
 * Slow-moving hero gradient using @shadergradient/react (MIT).
 *
 * Palette (kept pale so the near-black headline stays well above AA contrast):
 *   mint  #c2e8d1  fresh, a quiet nod to green
 *   lilac #d9ccfa  soft dusk tone that cools the mix
 *   peach #ffd9b8  warm paper tone
 * The "plane" type is deliberate: the water-plane variants pushed these pastels
 * toward saturated blue under the library's lighting.
 *
 * Cost control:
 *   - loaded only after the page has loaded and the browser is idle
 *   - static CSS gradient is already on screen, so nothing flashes in
 *   - mobile: ~half the render resolution and a slower drift
 *   - the canvas unmounts when scrolled out of view (lazyLoad) and the render
 *     loop pauses with the tab
 *   - not mounted at all for reduced motion, data saver, or no WebGL
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ShaderGradientCanvas, ShaderGradient } from '@shadergradient/react';

const host = document.getElementById('heroGradientLive');
const wrap = document.getElementById('heroGradient');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

let root = null;

function webgl() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch (e) {
    return false;
  }
}

function canRun() {
  if (!host || !wrap) return false;
  if (reduce.matches) return false;
  const conn = navigator.connection;
  if (conn && conn.saveData) return false;
  return webgl();
}

function stop() {
  if (root) {
    root.unmount();
    root = null;
  }
  if (wrap) wrap.classList.remove('is-live');
  if (host) host.innerHTML = '';
}

function start() {
  if (root || !canRun()) return;
  const mobile = window.matchMedia('(max-width: 840px)').matches;
  host.classList.add('hero-fx-live');
  root = createRoot(host);
  root.render(
    <ShaderGradientCanvas
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
      pixelDensity={mobile ? 0.55 : 1}
      fov={45}
      pointerEvents="none"
      lazyLoad={true}
      threshold={0.01}
      powerPreference={mobile ? 'low-power' : 'default'}
    >
      <ShaderGradient
        control="props"
        type="plane"
        animate="on"
        uTime={0.2}
        uSpeed={mobile ? 0.06 : 0.1}
        uStrength={2.6}
        uDensity={1.1}
        uFrequency={5.5}
        uAmplitude={0}
        color1="#c2e8d1"
        color2="#d9ccfa"
        color3="#ffd9b8"
        grain="off"
        lightType="3d"
        brightness={1.35}
        reflection={0.1}
        cAzimuthAngle={180}
        cPolarAngle={90}
        cDistance={3.6}
        cameraZoom={1}
        positionX={0}
        positionY={0}
        positionZ={0}
        rotationX={0}
        rotationY={0}
        rotationZ={50}
        enableTransition={false}
      />
    </ShaderGradientCanvas>,
  );

  // fade the live canvas in once WebGL has produced a canvas and had time to paint
  let tries = 0;
  const poll = () => {
    if (!root) return;
    if (host.querySelector('canvas')) {
      setTimeout(() => wrap.classList.add('is-live'), 500);
    } else if (tries++ < 60) {
      setTimeout(poll, 100);
    }
  };
  poll();
}

function whenIdle(fn) {
  const go = () => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1200));
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
}

if (host && wrap) {
  const onChange = () => (reduce.matches ? stop() : start());
  reduce.addEventListener ? reduce.addEventListener('change', onChange) : reduce.addListener(onChange);
  whenIdle(start);
}
