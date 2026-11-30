# Akinola Adeyi, portfolio

Live site: https://akintolaadeyi.vercel.app

Plain HTML, CSS and JavaScript, deployed on Vercel with no build step.

## Run locally

    npm run dev

Then open http://localhost:5500.

## Effects

The homepage and navigation use three WebGL effects: a glass nav, a liquid-metal AKDE logo and a slow hero gradient. Sources are in `fx/` and the built bundles are committed in `js/fx/`, so deploys need no build.

    cd fx && npm install && npm run build

Each effect falls back to plain CSS when WebGL is unavailable, when reduced motion is on, or when data saver is enabled.

## Credits

- Glass nav adapted from [liquid-glass-js](https://github.com/dashersw/liquid-glass-js) (MIT)
- Liquid-metal logo uses [@paper-design/shaders](https://github.com/paper-design/shaders) (Apache-2.0)
- Hero gradient uses [@shadergradient/react](https://github.com/ruucm/shadergradient) (MIT)
- Page snapshots for the glass nav use [html2canvas](https://github.com/niklasvh/html2canvas) (MIT)
