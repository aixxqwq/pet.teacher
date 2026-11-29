"""
Делает аудиозаписи для Listening из текстов в js/ielts-lr.js.
Голоса — открытая модель Kokoro-82M (Apache 2.0, https://huggingface.co/hexgrad/Kokoro-82M), работает на этом компьютере без интернета.

Подготовка:
    python -m pip install onnxruntime numpy scipy lameenc espeakng-loader
    скачать с https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX:
        onnx/model.onnx, tokenizer.json и voices/*.bin (голоса из VOICES)
Запуск:
    KOKORO=папка_с_моделью python tools/make_listening_audio.py [папка_для_mp3] [только L1]
"""
import ctypes
import json
import os
import re
import shutil
import sys
import tempfile

import espeakng_loader
import lameenc
import numpy as np
import onnxruntime as ort

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KOKORO = os.environ["KOKORO"]
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "audio", "ielts")
ONLY = sys.argv[2] if len(sys.argv) > 2 else None
RATE = 24000
# роль в тексте -> голос для каждого акцента; speed — темп
VOICES = {
    "GB": {"female": "bf_emma", "female2": "bf_isabella", "male": "bm_george"},
    "US": {"female": "af_heart", "female2": "af_bella", "male": "am_michael"},
}
SPEED = {"L1": 0.84, "L5": 0.84}        # Part 1 медленнее, остальное — 0.9
PAUSE_NEW_SPEAKER, PAUSE_SAME, PAUSE_SENT = 0.55, 0.3, 0.16

vocab = json.load(open(os.path.join(KOKORO, "tokenizer.json"), encoding="utf-8"))["model"]["vocab"]
sess = ort.InferenceSession(os.path.join(KOKORO, "model.onnx"), providers=["CPUExecutionProvider"])
styles = {}

# ---------- произношение: espeak-ng напрямую ----------
lib = ctypes.CDLL(espeakng_loader.get_library_path())
lib.espeak_TextToPhonemes.restype = ctypes.c_char_p
lib.espeak_TextToPhonemes.argtypes = [ctypes.POINTER(ctypes.c_void_p), ctypes.c_int, ctypes.c_int]
lib.espeak_SetVoiceByName.argtypes = [ctypes.c_char_p]
lib.espeak_Initialize.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_char_p, ctypes.c_int]
_data = os.path.join(tempfile.gettempdir(), "espk", "espeak-ng-data")      # espeak не понимает длинных путей — копируем словари в короткий
shutil.copytree(espeakng_loader.get_data_path(), _data, dirs_exist_ok=True)
if lib.espeak_Initialize(2, 0, _data.encode(), 0) < 0 or lib.espeak_SetVoiceByName(b"en") != 0:
    raise RuntimeError("espeak-ng не запустился: " + _data)
DROPPED = {}


def ipa(text, accent):
    err = lib.espeak_SetVoiceByName(b"en" if accent == "GB" else b"en-us")
    assert err == 0, f"espeak: нет голоса ({err})"
    out = []
    for part in re.split(r"([.,!?;:—…])", text):          # знаки препинания espeak съедает, а модели они нужны для интонации
        if re.fullmatch(r"[.,!?;:—…]", part or " "):
            out.append(part)
        elif part.strip():
            buf = ctypes.c_char_p(part.strip().encode())
            ptr = ctypes.pointer(ctypes.cast(buf, ctypes.c_void_p))
            res = []
            while ptr.contents.value:
                r = lib.espeak_TextToPhonemes(ptr, 1, 0x02 | (ord("^") << 8) | 0x80)
                res.append((r or b"").decode())
            out.append((" " if out else "") + " ".join(res).strip())
    p = "".join(out)
    p = p.replace("e^ə", "ɛː").replace("eə", "ɛː").replace("ɚɹ", "ɚ")      # chair, there; другой — чтобы r не удваивалась
    for a, b in (("a^ɪ", "I"), ("a^ʊ", "W"), ("d^ʒ", "ʤ"), ("e^ɪ", "A"), ("t^ʃ", "ʧ"), ("ɔ^ɪ", "Y"), ("ə^l", "ᵊl"),
                 ("o^ʊ", "O"), ("ə^ʊ", "Q"), ("ʔˌn̩", "tᵊn"), ("n̩", "ᵊn"), ("e", "A"), ("r", "ɹ"), ("x", "k"), ("ɚ", "əɹ"),
                 ("ʲ", ""), ("ɐ", "ə"), ("ɬ", "l"), ("ː ", "ː "), ("̃", "")):
        p = p.replace(a, b)
    if accent == "GB":
        p = p.replace("e^ə", "ɛː").replace("iə", "ɪə").replace("ə^ʊ", "Q")
    else:
        p = p.replace("ɜːɹ", "ɜɹ").replace("ɜː", "ɜɹ").replace("ɪə", "iə").replace("ː", "").replace("ɾ", "T").replace("ʔ", "t")
    p = p.replace("^", "").replace("o", "ɔ") if accent == "US" else p.replace("^", "").replace("o", "ɔ").replace("ɾ", "t")
    for ch in p:
        if ch not in vocab:
            DROPPED[ch] = DROPPED.get(ch, 0) + 1
    return "".join(ch for ch in p if ch in vocab)


def synth(text, voice, accent, speed):
    """Фраза (до ~500 знаков произношения) → звук."""
    if voice not in styles:
        styles[voice] = np.fromfile(os.path.join(KOKORO, "voices", voice + ".bin"), dtype=np.float32).reshape(-1, 1, 256)
    ids = [vocab[c] for c in ipa(text, accent)]
    assert 0 < len(ids) <= 508, (len(ids), text[:60])
    feed = {"input_ids": np.array([[0, *ids, 0]], dtype=np.int64), "style": styles[voice][len(ids)], "speed": np.array([speed], dtype=np.float32)}
    x = sess.run(None, feed)[0].reshape(-1)
    loud = np.where(np.abs(x) > 0.012)[0]                     # обрезаем тишину по краям — паузы ставим сами
    x = x[max(0, loud[0] - 900):loud[-1] + 2400] if len(loud) else x
    return x, len(ids)


def sentences(text):
    """Делим длинную реплику на куски по предложениям (короткие склеиваем)."""
    out = []
    for s in re.split(r"(?<=[.!?…])\s+", text.strip()):
        if out and len(out[-1]) + len(s) < 220:
            out[-1] += " " + s
        else:
            out.append(s)
    return out


def read_tests():
    src = open(os.path.join(ROOT, "js", "ielts-lr.js"), encoding="utf-8").read()
    part = src[src.index("const LISTENING"):src.index("const READING")]
    tests = []
    for chunk in re.split(r'\n\s*\{\s*\n\s*id: "', part)[1:]:
        tid = chunk[:chunk.index('"')]
        voices = dict(re.findall(r'(\w+): "(\w+)"', re.search(r"voices: \{([^}]*)\}", chunk).group(1)))
        script = re.search(r"script: \[(.*?)\n\s*\],", chunk, re.S).group(1)
        tests.append((tid, voices, re.findall(r'\["(\w+)", "((?:[^"\\]|\\.)*)"\]', script)))
    return tests


def quiet(sec):
    return np.zeros(round(RATE * sec), dtype=np.float32)


def make(tid, voices, lines, accent):
    parts, odd = [quiet(0.6)], []
    for i, (who, text) in enumerate(lines):
        for j, s in enumerate(sentences(text.replace('\\"', '"'))):
            x, n = synth(s, VOICES[accent][voices[who]], accent, SPEED.get(tid, 0.9))
            rate = n / (len(x) / RATE)
            if not 8 <= rate <= 24:                              # слишком быстро/медленно — похоже на пропуск или сбой
                odd.append((round(rate, 1), s[:60]))
            if j:
                parts.append(quiet(PAUSE_SENT))
            parts.append(x * (0.07 / max(1e-6, np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2)))))      # одинаковая громкость голосов
        if i + 1 < len(lines):
            parts.append(quiet(PAUSE_NEW_SPEAKER if lines[i + 1][0] != who else PAUSE_SAME))
    parts.append(quiet(1.0))
    a = np.concatenate(parts)
    peak = np.abs(a).max()
    a = np.tanh(a / 0.9) * 0.9 if peak > 0.9 else a
    enc = lameenc.Encoder()
    enc.set_bit_rate(56)
    enc.set_in_sample_rate(RATE)
    enc.set_channels(1)
    enc.set_quality(2)
    mp3 = bytes(enc.encode((a * 32767).astype(np.int16).tobytes()) + enc.flush())
    path = os.path.join(OUT, f"{tid}-{accent}.mp3")
    open(path, "wb").write(mp3)
    sec = len(a) / RATE
    words = sum(len(t.split()) for _, t in lines)
    print(f"{tid}-{accent}  {len(mp3) // 1024} КБ  {int(sec // 60)}:{int(sec % 60):02d}  {words / sec * 60:.0f} слов/мин  пик {peak:.2f}  странных фраз: {odd}", flush=True)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    tests = read_tests()
    for tid, voices, lines in tests:
        if ONLY and tid != ONLY:
            continue
        for accent in VOICES:
            make(tid, voices, lines, accent)
    print("не вошли в словарь модели:", DROPPED)
    if not ONLY and OUT.replace("\\", "/").endswith("audio/ielts"):
        index = {tid: {a: f"audio/ielts/{tid}-{a}.mp3?v=2" for a in VOICES} for tid, _, _ in tests}
        with open(os.path.join(ROOT, "js", "ielts-audio.js"), "w", encoding="utf-8", newline="\n") as f:
            f.write("// Сделано tools/make_listening_audio.py — аудиозаписи Listening (открытая модель Kokoro-82M, Apache 2.0).\n")
            f.write("IELTS_LR.AUDIO = " + json.dumps(index, indent=2) + ";\n")
