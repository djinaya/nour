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
    quantize_dynamic(str(TMP / f'{name}.onnx'), str(OUT / 'onnx' / f'{name}_quantized.onnx'), weight_type=QuantType.QUInt8,
                     per_channel=False, reduce_range=False, extra_options={'EnableSubgraph': True})
# fichiers du tokenizer / config produits par optimum
for f in os.listdir(TMP):
    if not f.endswith('.onnx') and not f.endswith('.onnx_data'):
        shutil.copy(TMP / f, OUT / f)
AutoConfig.from_pretrained(SRC).save_pretrained(OUT)
if not (OUT / 'tokenizer.json').exists():
    from transformers import WhisperTokenizerFast
    WhisperTokenizerFast.from_pretrained('openai/whisper-base').save_pretrained(OUT)
# generation_config complet (langues, tâches) depuis whisper-base, modèle de base identique
gc = GenerationConfig.from_pretrained('openai/whisper-base'); gc.save_pretrained(OUT)
for f in sorted(OUT.rglob('*')): print(f, f.stat().st_size if f.is_file() else '')
total = sum(f.stat().st_size for f in OUT.rglob('*') if f.is_file())
print('taille totale', total // 1_000_000, 'Mo')
if not (OUT / 'tokenizer.json').exists() or total > 220_000_000:
    print('ÉCHEC: modèle incomplet ou trop gros'); shutil.rmtree(OUT); sys.exit(1)
