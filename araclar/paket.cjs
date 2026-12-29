// npm install && npm run build
const fs = require('node:fs'), path = require('node:path');
const out = path.join(__dirname, '../lib');
require('esbuild').buildSync({
  entryPoints: [path.join(__dirname, 'giris.js')],
  outfile: path.join(out, 'paket.js'),
  bundle: true, minify: true, format: 'iife', globalName: 'Paket', target: 'es2020',
  loader: { '.wasm': 'binary' },
  // Emscripten'in Node dalı tarayıcıda çalışmaz.
  external: ['module', 'node:module', 'fs', 'path', 'url'],
  define: { 'globalThis.process': 'undefined', 'import.meta.url': '"file:///paket.js"' },
  legalComments: 'none',
  banner: { js: '/* three 0.188.0 (MIT) · manifold-3d 4.0.0 (Apache-2.0). Lisanslar bu klasörde. */' },
});
for (const [from, to] of [['three', 'three-0.188.0'], ['manifold-3d', 'manifold-3d-4.0.0']])
  fs.copyFileSync(path.join(__dirname, 'node_modules', from, 'LICENSE'), path.join(out, to + '-LICENSE.txt'));
console.log((fs.statSync(path.join(out, 'paket.js')).size / 1024).toFixed(0) + ' KB');
