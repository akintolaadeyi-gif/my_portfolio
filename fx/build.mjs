import esbuild from 'esbuild';
import fs from 'fs';
const out = process.argv[2] || '../js/fx';
fs.rmSync(out, { recursive: true, force: true });
const res = await esbuild.build({
  entryPoints: { 'glass-nav': 'src/glass-nav.js', 'hero-logo': 'src/hero-logo.js', 'hero-gradient': 'src/hero-gradient.jsx' },
  bundle: true, splitting: true, format: 'esm', outdir: out, minify: true, target: ['es2022', 'chrome100', 'safari16', 'firefox100'],
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, metafile: true, legalComments: 'none', chunkNames: 'chunks/[name]-[hash]',
});
for (const [f, m] of Object.entries(res.metafile.outputs)) console.log((m.bytes / 1024).toFixed(1).padStart(8) + ' KB  ' + f);
