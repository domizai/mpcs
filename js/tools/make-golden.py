"""Write js/test/golden.json: reference values from the Python package (py/), for the JavaScript tests.

Usage (from the repository root):
    uv run --project py python js/tools/make-golden.py
"""
import json
from pathlib import Path

import numpy as np

from mhsl import alch26
from mhsl import array as mx

ROOT = Path(__file__).resolve().parents[2]
WEIGHTS = [(1, 1, 1), (1, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 1), (1, 1, 0), (0, 1, 1), (0.3, 0.5, 0.2)]

rng = np.random.default_rng(11)
srgb = rng.uniform(0, 1, (300, 3))
srgb[:6] = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1], [1, 0, 1]]
hsl = np.stack([rng.uniform(0, 360, 300), rng.uniform(0, 1, 300), rng.uniform(0, 100, 300)], -1)
hsl[:20, 1] = 1.0
hsl[20:30, 2] = rng.uniform(0, 5, 10)
hsl[30:40, 2] = rng.uniform(95, 100, 10)
l, c, h = alch26.from_linear(mx.decode(srgb))
out = {"srgb": srgb.tolist(), "hsl": hsl.tolist(), "alch": np.stack([l, c, h], -1).tolist(), "weights": {}}
for w in WEIGHTS:
    H, S, L = mx.from_srgb(srgb, w, clamp=False)
    out["weights"][json.dumps(w)] = {
        "to_srgb": mx.to_srgb(hsl[:, 0], hsl[:, 1], hsl[:, 2], w).tolist(),
        "from_srgb": np.stack([H, np.where(np.isfinite(S), S, -1), L], -1).tolist()}
path = ROOT / "js" / "test" / "golden.json"
path.write_text(json.dumps(out))
print(f"wrote {path.name}: {path.stat().st_size / 1e3:.0f} kB")
