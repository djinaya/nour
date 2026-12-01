// Copie les fichiers WebAssembly d'onnxruntime dans public/ort pour un fonctionnement hors ligne
import fs from 'node:fs'; import path from 'node:path';
const cands = ['node_modules/onnxruntime-web/dist', 'node_modules/@huggingface/transformers/node_modules/onnxruntime-web/dist'];
const src = cands.find(d => fs.existsSync(d));
if (!src) { console.warn('onnxruntime-web introuvable'); process.exit(0); }
fs.mkdirSync('public/ort', { recursive: true });
for (const f of fs.readdirSync(src)) if (/^ort-wasm-simd-threaded\.jsep\.(wasm|mjs)$/.test(f)) fs.copyFileSync(path.join(src, f), path.join('public/ort', f));
console.log('ort copié depuis', src, fs.readdirSync('public/ort'));
