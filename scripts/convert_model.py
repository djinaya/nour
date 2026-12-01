"""Convertit tarteel-ai/whisper-base-ar-quran (Apache-2.0) en ONNX quantifié pour transformers.js."""
import os, shutil, sys
from pathlib import Path
from optimum.exporters.onnx import main_export
from onnxruntime.quantization import quantize_dynamic, QuantType
from transformers import WhisperProcessor, GenerationConfig, AutoConfig

SRC = 'tarteel-ai/whisper-base-ar-quran'
OUT = Path('public/models/tarteel'); TMP = Path('/tmp/onnx_tarteel')
shutil.rmtree(TMP, ignore_errors=True); shutil.rmtree(OUT, ignore_errors=True)
main_export(SRC, output=TMP, task='automatic-speech-recognition-with-past', opset=17)
print('export:', sorted(os.listdir(TMP)))
(OUT / 'onnx').mkdir(parents=True)
for name in ['encoder_model', 'decoder_model_merged']:
    quantize_dynamic(str(TMP / f'{name}.onnx'), str(OUT / 'onnx' / f'{name}_quantized.onnx'), weight_type=QuantType.QUInt8)
AutoConfig.from_pretrained(SRC).save_pretrained(OUT)
try:
    proc = WhisperProcessor.from_pretrained(SRC)
except Exception as e:
    print('processeur tarteel indisponible, on prend celui de whisper-base', e); proc = WhisperProcessor.from_pretrained('openai/whisper-base')
proc.save_pretrained(OUT)
# generation_config complet (langues, tâches) depuis whisper-base, modèle de base identique
gc = GenerationConfig.from_pretrained('openai/whisper-base'); gc.save_pretrained(OUT)
for f in sorted(OUT.rglob('*')): print(f, f.stat().st_size if f.is_file() else '')
if not (OUT / 'tokenizer.json').exists(): print('ATTENTION: tokenizer.json manquant'); sys.exit(1)
