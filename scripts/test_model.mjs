// Test du modèle converti avec transformers.js (Node) sur des versets récités
import { pipeline, env } from '@huggingface/transformers';
import fs from 'node:fs';
env.allowRemoteModels = false; env.localModelPath = './public/models/';
const asr = await pipeline('automatic-speech-recognition', 'tarteel', { dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' } });
for (const f of fs.readdirSync('/tmp/samples').filter(x => x.endsWith('.f32'))) {
  const b = fs.readFileSync('/tmp/samples/' + f); const a = new Float32Array(b.buffer, b.byteOffset, b.length / 4);
  const t0 = Date.now(); const o = await asr(a, { language: 'arabic', task: 'transcribe' });
  console.log(f, (Date.now() - t0) + 'ms', '=>', o.text);
}
