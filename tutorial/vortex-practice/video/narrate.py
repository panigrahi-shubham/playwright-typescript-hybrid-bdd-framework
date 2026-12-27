"""Voice-over for the tutorial videos, with the open-source Kokoro text-to-speech model.

  python3 video/narrate.py speak <lines.json> <out_dir>      one WAV per line, prints {"id": seconds}
  python3 video/narrate.py mix <plan.json> <total_s> <out.wav>  places the clips on one track

Setup (once): pip install kokoro-onnx soundfile, and download kokoro-v1.0.onnx and voices-v1.0.bin
from the kokoro-onnx GitHub releases (model-files-v1.0) into a folder; set KOKORO_DIR to it.
KOKORO_VOICE picks the voice (default af_heart), KOKORO_SPEED the speed (default 1.0).
"""
import json
import os
import sys

import numpy as np
import soundfile as sf

SR = 24000


def speak(lines_file: str, out_dir: str) -> None:
    from kokoro_onnx import Kokoro
    model = os.environ.get("KOKORO_DIR")
    if not model:
        sys.exit("Set KOKORO_DIR to the folder with kokoro-v1.0.onnx and voices-v1.0.bin")
    voice = os.environ.get("KOKORO_VOICE", "af_heart")
    speed = float(os.environ.get("KOKORO_SPEED", "1.0"))
    kokoro = Kokoro(os.path.join(model, "kokoro-v1.0.onnx"), os.path.join(model, "voices-v1.0.bin"))
    os.makedirs(out_dir, exist_ok=True)
    durations = {}
    lines = json.load(open(lines_file, encoding="utf-8"))
    for n, line in enumerate(lines):
        path = os.path.join(out_dir, f"{line['id']}.wav")
        cache = path + ".txt"
        key = f"{voice}|{speed}|{line['text']}"
        if not (os.path.exists(path) and os.path.exists(cache) and open(cache, encoding="utf-8").read() == key):
            samples, sr = kokoro.create(line["text"], voice=voice, speed=speed, lang="en-us")
            sf.write(path, samples, sr)
            open(cache, "w", encoding="utf-8").write(key)
        durations[line["id"]] = sf.info(path).duration
        if n % 10 == 0:
            print(f"  voice {n + 1}/{len(lines)}", file=sys.stderr)
    print(json.dumps(durations))


def mix(plan_file: str, total: str, out: str) -> None:
    plan = json.load(open(plan_file, encoding="utf-8"))  # [{"file": ..., "start": seconds}]
    track = np.zeros(int(float(total) * SR) + SR, dtype=np.float32)
    for clip in plan:
        data, sr = sf.read(clip["file"], dtype="float32")
        if data.ndim > 1:
            data = data.mean(axis=1)
        if sr != SR:
            sys.exit(f"{clip['file']}: expected {SR} Hz, got {sr}")
        start = int(clip["start"] * SR)
        end = min(len(track), start + len(data))
        track[start:end] += data[: end - start]
    peak = float(np.abs(track).max()) or 1.0
    track *= min(1.0, 0.89 / peak)  # about -1 dB peak, never louder than the model made it
    sf.write(out, track, SR)


if __name__ == "__main__":
    {"speak": speak, "mix": mix}[sys.argv[1]](*sys.argv[2:])
