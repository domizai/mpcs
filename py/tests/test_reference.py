"""mhsl against reference values from the implementation mHSL was developed with (data/golden.npz)."""
from pathlib import Path

import numpy as np
import pytest

from mhsl import _surface as sf
from mhsl import alch26
from mhsl import array as mx

G = np.load(Path(__file__).parent / "data" / "golden.npz")
SETTINGS = range(sum(1 for k in G.files if k.endswith("_weights")))


def test_alch26_forward():
    l, c, h = alch26.from_xyz(G["alch_xyz"])
    assert np.abs(l - G["alch_ell"]).max() < 1e-9
    assert np.abs(c - G["alch_c"]).max() < 1e-9
    chrom = G["alch_c"] > 1e-3
    assert np.abs((h - G["alch_theta"] + 180) % 360 - 180)[chrom].max() < 1e-6


def test_alch26_inverse():
    xyz = alch26.to_xyz(G["inv_ell"], G["inv_c"], G["inv_theta"])
    # the reference values solved the hue to 1e-7°, the package solves it to 1e-10°
    assert np.abs(xyz - G["inv_xyz"]).max() < 5e-9


def test_alch26_inverse_without_a_real_colour():
    # next to black, much colourfulness: the hue search misses h, as no real colour is there
    xyz = alch26.to_xyz([0.5, 2, 50, 60], [90, 90, 30, 0], [285, 285, 30, 0])
    assert np.isnan(xyz[:2]).all() and np.isfinite(xyz[2:]).all()


@pytest.mark.parametrize("k", SETTINGS)
def test_surface(k):
    ours = sf.c1_at(sf.surface(G[f"w{k}_weights"]), G["c1_theta"], G["c1_ell"])
    ref = G[f"w{k}_c1"]
    assert (np.abs(ours - ref) / np.maximum(ref, 1e-3)).max() < 1e-6


@pytest.mark.parametrize("k", SETTINGS)
def test_to_srgb(k):
    hsl = G["hsl"]
    # mhsl inverts the sRGB matrix exactly; the reference values used the rounded inverse from IEC 61966-2-1
    assert np.abs(mx.to_srgb(hsl[:, 0], hsl[:, 1], hsl[:, 2], G[f"w{k}_weights"]) - G[f"w{k}_rgb"]).max() < 5e-4


@pytest.mark.parametrize("k", SETTINGS)
def test_from_srgb(k):
    rgb, ref = G["srgb"], G[f"w{k}_back"]
    w = G[f"w{k}_weights"]
    h, s, l = mx.from_srgb(rgb, w, clamp=False)
    chrom = np.ptp(rgb, axis=1) > 1e-3
    fin = chrom & np.isfinite(ref[:, 1])
    assert np.abs((h - ref[:, 0] + 180) % 360 - 180)[chrom].max() < 1e-6
    # the reference values read c₁ from the table alone; mhsl makes the gamut's corners exact (sf.c1_of)
    l_, _, theta = alch26.from_linear(mx.decode(rgb))
    with np.errstate(divide="ignore", invalid="ignore"):
        corner = sf.c1_at(sf.surface(w), theta, l_) / sf.c1_of(w, theta, l_)
    assert np.abs(s - ref[:, 1] * corner)[fin].max() < 1e-6
    assert np.abs(l - ref[:, 2]).max() < 1e-9
