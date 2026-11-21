import numpy as np
import pytest

import mhsl
from mhsl import array as mx


def test_color_forms():
    col = mhsl.color(h=238, s=1.0, l=50)
    assert col.value == mhsl.Hsl(238.0, 1.0, 50.0)
    assert col.weights == (0.0, 1.0, 0.0)
    assert col.hex == "#{:02x}{:02x}{:02x}".format(*col.rgb) and str(col) == col.hex
    assert all(0 <= x <= 1 for x in col.srgb + col.linear)
    assert mhsl.color({"h": 238, "s": 1.0, "l": 50}) == col


def test_inputs_agree():
    ref = mhsl.color("#ff00ff")
    for x in ("ff00ff", "#f0f", "rgb(255, 0, 255)", "hsl(300, 100%, 50%)", [255, 0, 255]):
        assert mhsl.color(x).srgb == pytest.approx(ref.srgb)
    assert mhsl.from_srgb([1, 0, 1]).srgb == ref.srgb
    assert mhsl.from_linear([1, 0, 1]).srgb == pytest.approx(ref.srgb)


def test_srgb_is_kept_exactly_when_reachable():
    c = mhsl.from_srgb([0.123456789, 0.5, 0.987654321], weights=(0, 1, 0))
    assert c.reachable and c.srgb == (0.123456789, 0.5, 0.987654321)


def test_round_trip_through_coordinates():
    rng = np.random.default_rng(1)
    for w in [(1, 1, 1), (1, 0, 0), (0, 1, 0), (0, 0, 1)]:
        for _ in range(20):
            h, s, l = rng.uniform(0, 360), rng.uniform(0.05, 0.95), rng.uniform(15, 90)
            back = mhsl.from_srgb(mhsl.color(h=h, s=s, l=l, weights=w).srgb, weights=w).value
            assert back.l == pytest.approx(l, abs=1e-3)
            assert back.s == pytest.approx(s, abs=2e-3)
            assert (back.h - h + 180) % 360 - 180 == pytest.approx(0, abs=0.05)


def test_replace_and_reweight():
    col = mhsl.color(h=100, s=0.6, l=60)
    assert col.replace(l=30).value == mhsl.Hsl(100, 0.6, 30)
    assert col.replace(weights=(1, 0, 0)).value == col.value          # same coordinates, other colour
    rw = col.reweight((1, 0, 0))                                       # same colour, other coordinates
    assert rw.srgb == col.srgb and rw.value.l == pytest.approx(60, abs=1e-3)


def test_reach():
    assert mhsl.from_srgb([0, 0, 1], weights=(0, 1, 0)).reachable
    blue = mhsl.from_srgb([0, 0, 1]).reweight((1, 0, 1))
    assert not blue.reachable and blue.value.s == 1.0
    assert blue.hex != "#0000ff"                                       # moved to s = 1 at the same h and l
    rebuilt = mhsl.color(h=blue.value.h, s=blue.value.s, l=blue.value.l, weights=(1, 0, 1))
    assert rebuilt.srgb == pytest.approx(blue.srgb, abs=1e-9)          # a colour is what its coordinates say


def test_greys_white_black():
    g = mhsl.color("#808080")
    assert g.value.s == 0.0 and g.value.h == 0.0
    assert mhsl.color(h=0, s=1, l=100).rgb == (255, 255, 255)
    assert mhsl.color(h=0, s=1, l=0).rgb == (0, 0, 0)


def test_clamping():
    assert mhsl.color(h=400, s=1.5, l=120).value == mhsl.Hsl(40, 1, 100)


def test_errors():
    for bad in ("#12", "rgb(300, 0, 0)", [1, 2], {"h": 1}):
        with pytest.raises(ValueError):
            mhsl.color(bad)
    with pytest.raises(ValueError):
        mhsl.from_srgb([1.2, 0, 0])
    with pytest.raises(ValueError):
        mhsl.color(h=1, s=1, l=50, weights=(2, 0, 0))


def test_array_broadcasting():
    h = np.linspace(0, 360, 12)[:, None]
    l = np.linspace(10, 90, 5)[None, :]
    rgb = mx.to_srgb(h, 1.0, l, weights=(1, 1, 0))
    assert rgb.shape == (12, 5, 3)
    H, S, L = mx.from_srgb(rgb, weights=(1, 1, 0))
    assert H.shape == S.shape == L.shape == (12, 5)
    assert np.allclose(L, np.broadcast_to(l, (12, 5)), atol=1e-3)


def test_default_keeps_every_input():
    for code in ("#0000ff", "#ff0000", "#00ff00", "#ffff00", "#ff00ff", "#00ffff", "#ffffff", "#000000", "#3780a6"):
        col = mhsl.from_hex(code)
        assert col.reachable and col.hex == code
