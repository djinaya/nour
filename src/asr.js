// Moteurs de reconnaissance de la récitation.
// 1) IA Coran hors ligne : tarteel-ai/whisper-base-ar-quran (Apache-2.0) converti en ONNX, exécuté par transformers.js.
// 2) Repli : reconnaissance vocale Android (ar-SA) via @capacitor-community/speech-recognition.
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capacitor-community/speech-recognition';

const MODEL = 'tarteel';
let pipe = null, loading = null;

export async function aiAvailable() {
  try { const r = await fetch('./models/' + MODEL + '/config.json'); return r.ok; } catch { return false; }
}

export async function loadAI(onProgress) {
  if (pipe) return pipe;
  if (loading) return loading;
  loading = (async () => {
    const T = await import('@huggingface/transformers');
    const { env, pipeline } = T;
    env.allowRemoteModels = false;
    env.allowLocalModels = true;
    env.localModelPath = new URL('./models/', location.href).href;
    env.useBrowserCache = false;
    env.backends.onnx.wasm.wasmPaths = new URL('./ort/', location.href).href;
    env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
    pipe = await pipeline('automatic-speech-recognition', MODEL, {
      dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' }, device: 'wasm',
      progress_callback: p => { if (p.status === 'progress' && onProgress) onProgress(p.progress / 100); }
    });
    return pipe;
  })();
  try { return await loading; } finally { loading = null; }
}

/* ---------- Capture du micro à 16 kHz ---------- */
export class Mic {
  constructor(onChunk) { this.onChunk = onChunk; this.on = false; }
  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
    const AC = window.AudioContext || window.webkitAudioContext;
    try { this.ctx = new AC({ sampleRate: 16000 }); } catch { this.ctx = new AC(); }
    if (this.ctx.state !== 'running') { try { await this.ctx.resume(); } catch {} }
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.node = this.ctx.createScriptProcessor(4096, 1, 1);
    const sr = this.ctx.sampleRate;
    this.node.onaudioprocess = e => {
      let d = new Float32Array(e.inputBuffer.getChannelData(0));
      if (sr !== 16000) d = resample(d, sr, 16000);
      this.onChunk(d);
    };
    // sortie muette (nécessaire pour que le traitement tourne, sans renvoyer le son au haut-parleur)
    this.gain = this.ctx.createGain(); this.gain.gain.value = 0;
    src.connect(this.node); this.node.connect(this.gain); this.gain.connect(this.ctx.destination); this.on = true;
  }
  async stop() { this.on = false; try { this.node && this.node.disconnect(); } catch {} try { this.stream && this.stream.getTracks().forEach(t => t.stop()); } catch {} try { this.ctx && await this.ctx.close(); } catch {} }
}
function resample(d, from, to) { const r = from / to, n = Math.floor(d.length / r), o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i * r, j = Math.floor(x), f = x - j; o[i] = d[j] * (1 - f) + (d[j + 1] ?? d[j]) * f; } return o; }
const cat = arr => { const n = arr.reduce((a, x) => a + x.length, 0), o = new Float32Array(n); let k = 0; for (const x of arr) { o.set(x, k); k += x.length; } return o; };
const rmsOf = d => { let s = 0; for (const x of d) s += x * x; return Math.sqrt(s / (d.length || 1)); };

/* ---------- Session IA : découpe la voix en phrases (pauses) et les transcrit ---------- */
// onText(text, final) · onStatus({level, state:'listen'|'speak'|'busy', err})
export class AISession {
  constructor(onText, onStatus) {
    this.onText = onText; this.onStatus = onStatus || (() => {});
    this.mic = new Mic(d => this.chunk(d));
    this.seg = []; this.pre = []; this.speech = 0; this.sil = 0; this.floor = 0.004; this.q = []; this.busy = false; this.lastInterim = 0; this.id = 0;
  }
  async start() { this.active = true; await this.mic.start(); }
  chunk(d) {
    if (!this.active) return;
    const dur = d.length / 16000, r = rmsOf(d);
    this.floor = r < this.floor ? this.floor * 0.7 + r * 0.3 : this.floor * 0.995 + r * 0.005;
    const thr = Math.max(0.006, this.floor * 2.2), voiced = r > thr;
    this.onStatus({ level: Math.min(1, r / 0.08), state: this.busy ? 'busy' : voiced ? 'speak' : 'listen' });
    if (!this.seg.length && !voiced) { this.pre.push(d); if (this.pre.length > 2) this.pre.shift(); return; }
    if (!this.seg.length) { this.seg = [...this.pre]; this.pre = []; this.speech = 0; this.sil = 0; this.lastInterim = 0; this.id++; }
    this.seg.push(d);
    if (voiced) { this.speech += dur; this.sil = 0; } else this.sil += dur;
    const segDur = this.seg.reduce((a, x) => a + x.length, 0) / 16000;
    if (this.sil >= 0.7) {                       // fin de phrase
      if (this.speech >= 0.35) this.push(cat(this.seg), true);
      this.seg = []; this.speech = 0; this.sil = 0;
    } else if (segDur >= 14) {                   // phrase très longue : on coupe
      this.push(cat(this.seg), true); this.seg = this.seg.slice(-2); this.speech = 0; this.lastInterim = 0; this.id++;
    } else if (this.speech > 0.8 && segDur - this.lastInterim >= 1.2 && !this.busy && !this.q.length) {
      this.lastInterim = segDur; this.push(cat(this.seg), false);   // aperçu pendant que l'on récite
    }
  }
  push(audio, final) { this.q.push({ audio, final, id: this.id }); this.run(); }
  async run() {
    if (this.busy) return;
    this.busy = true;
    while (this.active && this.q.length) {
      // garde la dernière version finale ; un aperçu n'est utile que s'il est le plus récent
      let job = this.q.shift();
      if (!job.final && this.q.length) continue;
      this.onStatus({ state: 'busy' });
      try {
        const out = await pipe(job.audio, { language: 'arabic', task: 'transcribe' });
        const txt = (out && out.text || '').trim();
        if (this.active && txt && !/^[.…\s]*$/.test(txt)) this.onText(txt, job.final, job.id);
      } catch (e) { console.warn('asr', e); this.onStatus({ err: String(e && e.message || e) }); }
    }
    this.busy = false;
  }
  consumed() {}
  async stop() { this.active = false; this.q = []; await this.mic.stop(); }
}

/* ---------- Session Android (repli) ---------- */
export class SysSession {
  constructor(onText, onPartial) { this.onText = onText; this.onPartial = onPartial; this.id = 0; }
  static async available() {
    if (!Capacitor.isNativePlatform()) return false;
    try { const r = await SpeechRecognition.available(); return r.available; } catch { return false; }
  }
  async start() {
    const p = await SpeechRecognition.requestPermissions().catch(() => null);
    if (p && p.speechRecognition && p.speechRecognition !== 'granted') throw new Error('denied');
    this.active = true;
    this.h = await SpeechRecognition.addListener('partialResults', d => { const t = (d.matches || [])[0]; if (t) this.onPartial(t, false, this.id); });
    const run = async () => {
      while (this.active) {
        try {
          this.id++;
          const r = await SpeechRecognition.start({ language: 'ar-SA', maxResults: 1, partialResults: true, popup: false });
          const t = r && r.matches && r.matches[0]; if (t) this.onText(t, true, this.id);
        } catch (e) { await new Promise(r => setTimeout(r, 300)); }
      }
    };
    run();
  }
  consumed() {}
  async stop() { this.active = false; try { await SpeechRecognition.stop(); } catch {} try { this.h && this.h.remove(); } catch {} }
}

/* ---------- Comparaison des mots ---------- */
export const norm = w => w.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـࣰ-ࣿ]/g, '')
  .replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^ء-ي]/g, '');
const skel = w => norm(w).replace(/[اويء]/g, '');
function lev(a, b) { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
export const same = (x, y) => { const a = norm(x), b = norm(y); if (!a || !b) return false; if (a === b || skel(x) === skel(y)) return true;
  const n = Math.max(a.length, b.length); return lev(a, b) / n <= .25 || (skel(x).length > 2 && lev(skel(x), skel(y)) <= 1); };

/* ---------- Alignement transcription ↔ texte attendu (début libre, fin libre) ---------- */
// Renvoie {ops:[{t:'ok'|'wrong'|'skip', e:index, h:mot entendu}], used: nb de mots attendus couverts}
export function align(T, E, final) {
  const n = T.length, m = E.length, INF = 1e9;
  const d = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(INF)), bt = Array.from({ length: n + 1 }, () => new Int8Array(m + 1));
  d[0][0] = 0; for (let j = 1; j <= m; j++) { d[0][j] = j; bt[0][j] = 2; }
  for (let i = 1; i <= n; i++) { d[i][0] = i * 0.6; bt[i][0] = 1; }
  const eq = []; for (let i = 0; i < n; i++) { eq.push(new Uint8Array(m)); for (let j = 0; j < m; j++) eq[i][j] = same(T[i], E[j]) ? 1 : 0; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    let c = d[i - 1][j - 1] + (eq[i - 1][j - 1] ? 0 : 1), b = 0;
    if (d[i - 1][j] + 1 < c) { c = d[i - 1][j] + 1; b = 1; }          // mot en trop
    if (d[i][j - 1] + 1 < c) { c = d[i][j - 1] + 1; b = 2; }          // mot oublié
    d[i][j] = c; bt[i][j] = b;
  }
  let jb = 0; for (let j = 0; j <= m; j++) if (d[n][j] < d[n][jb] - 1e-9 || (Math.abs(d[n][j] - d[n][jb]) < 1e-9 && j > jb && eq[n - 1] && eq[n - 1][j - 1])) jb = j;
  const ops = []; let i = n, j = jb;
  while (i > 0 || j > 0) { const b = i === 0 ? 2 : j === 0 ? 1 : bt[i][j];
    if (b === 0) { ops.push({ t: eq[i - 1][j - 1] ? 'ok' : 'wrong', e: j - 1, h: T[i - 1] }); i--; j--; }
    else if (b === 1) i--; else { ops.push({ t: 'skip', e: j - 1 }); j--; } }
  ops.reverse();
  if (!final) { let last = -1; ops.forEach((o, k) => { if (o.t === 'ok') last = k; }); ops.length = last + 1; }
  // pas d'« oubli » en tête de phrase si rien n'a encore été reconnu juste
  const firstOk = ops.findIndex(o => o.t === 'ok'); if (firstOk < 0 && !final) ops.length = 0;
  return { ops, used: ops.length ? ops[ops.length - 1].e + 1 : 0 };
}
