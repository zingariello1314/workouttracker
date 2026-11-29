"""Energy-based speech segmentation for hillz-end.mp3 (dev only)."""
import math
import os
import struct
from pathlib import Path

raw_path = Path(os.environ["TEMP"]) / "hillz.raw"
raw = raw_path.read_bytes()
n = len(raw) // 4
samples = struct.unpack(f"<{n}f", raw)
sr = 16000
win = int(0.025 * sr)
hop = int(0.010 * sr)
rms = []
for i in range(0, n - win, hop):
    chunk = samples[i : i + win]
    e = math.sqrt(sum(x * x for x in chunk) / win)
    rms.append(e)
mx = max(rms) or 1
norm = [e / mx for e in rms]

print("full energy 100ms bins (speech>0.10):")
for ms in range(0, 23200, 100):
    i = int(ms / 1000 * sr / hop)
    if 0 <= i < len(norm) and norm[i] > 0.10:
        bar = "#" * int(norm[i] * 40)
        print(f"{ms:5d} {norm[i]:.2f} {bar}")

# Write CSV for calibration tool
out = Path("src/modules/intelligence/trinity/timelines/_hillz_energy.csv")
out.parent.mkdir(parents=True, exist_ok=True)
with out.open("w", encoding="utf-8") as f:
    f.write("ms,rms\n")
    for i, v in enumerate(norm):
        f.write(f"{int(i * hop / sr * 1000)},{v:.4f}\n")
print(f"wrote {out}")
