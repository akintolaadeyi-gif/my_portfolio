# fx: glass nav, liquid logo, hero gradient

Sources for the effects. Output goes to `../js/fx` and is committed, so the site
still deploys with no build step.

    cd fx && npm install && npm run build

- `src/glass-nav.js`    adapted from dashersw/liquid-glass-js (MIT)
- `src/hero-logo.js`    @paper-design/shaders liquid metal (Apache-2.0)
- `src/hero-gradient.jsx` @shadergradient/react (MIT)

`images/akde-mask.png` is the logo processed once with the shaders package's
`toProcessedLiquidMetal()`. Regenerate it if the logo changes.

Every effect falls back to plain CSS for no WebGL, reduced motion and data saver.
