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
  constructor() { this.buf = new Float32Array(0); this.on = false; }
  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    this.ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.node = this.ctx.createScriptProcessor(4096, 1, 1);
    const sr = this.ctx.sampleRate;
    this.node.onaudioprocess = e => {
      let d = e.inputBuffer.getChannelData(0);
      if (sr !== 16000) d = resample(d, sr, 16000);
      const n = new Float32Array(Math.min(this.buf.length + d.length, 16000 * 20));
      const keep = n.length - d.length;
      n.set(this.buf.subarray(this.buf.length - keep), 0); n.set(d, keep); this.buf = n;
    };
    src.connect(this.node); this.node.connect(this.ctx.destination); this.on = true;
  }
  last(sec) { const n = Math.min(this.buf.length, Math.round(sec * 16000)); return this.buf.slice(this.buf.length - n); }
  trim(keepSec) { const n = Math.min(this.buf.length, Math.round(keepSec * 16000)); this.buf = this.buf.slice(this.buf.length - n); }
  rms(sec) { const a = this.last(sec); let s = 0; for (const x of a) s += x * x; return Math.sqrt(s / (a.length || 1)); }
  async stop() { this.on = false; try { this.node && this.node.disconnect(); } catch {} try { this.stream && this.stream.getTracks().forEach(t => t.stop()); } catch {} try { this.ctx && await this.ctx.close(); } catch {} }
}
function resample(d, from, to) { const r = from / to, n = Math.floor(d.length / r), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = d[Math.floor(i * r)]; return o; }

/* ---------- Session IA : transcrit en continu des fenêtres glissantes ---------- */
export class AISession {
  constructor(onText) { this.onText = onText; this.mic = new Mic(); this.busy = false; }
  async start() {
    await this.mic.start(); this.active = true;
    const loop = async () => {
      if (!this.active) return;
      if (!this.busy && this.mic.buf.length > 16000 * 1.2 && this.mic.rms(1.5) > 0.006) {
        this.busy = true;
        try {
          const audio = this.mic.last(8);
          const out = await pipe(audio, { language: 'arabic', task: 'transcribe', chunk_length_s: 0 });
          if (this.active && out && out.text) this.onText(out.text.trim());
        } catch (e) { console.warn('asr', e); }
        this.busy = false;
      }
      this.timer = setTimeout(loop, 700);
    };
    loop();
  }
  consumed() { this.mic.trim(1.2); }
  async stop() { this.active = false; clearTimeout(this.timer); await this.mic.stop(); }
}

/* ---------- Session Android (repli) ---------- */
export class SysSession {
  constructor(onText, onPartial) { this.onText = onText; this.onPartial = onPartial; }
  static async available() {
    if (!Capacitor.isNativePlatform()) return false;
    try { const r = await SpeechRecognition.available(); return r.available; } catch { return false; }
  }
  async start() {
    const p = await SpeechRecognition.requestPermissions().catch(() => null);
    if (p && p.speechRecognition && p.speechRecognition !== 'granted') throw new Error('denied');
    this.active = true;
    this.h = await SpeechRecognition.addListener('partialResults', d => { const t = (d.matches || [])[0]; if (t) this.onPartial(t); });
    const run = async () => {
      while (this.active) {
        try {
          const r = await SpeechRecognition.start({ language: 'ar-SA', maxResults: 1, partialResults: true, popup: false });
          const t = r && r.matches && r.matches[0]; if (t) this.onText(t);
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
