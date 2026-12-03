"""Gamuts: sRGB by default, Display P3 from mhsl.gamuts, passed as gamut=."""
import numpy as np
import pytest

import mhsl
from mhsl import alch26
from mhsl import array as mx
from mhsl.gamuts import Gamut, p3, srgb


def test_srgb_is_the_default():
    for w in [(0, 1, 0), (1, 0, 0), (1, 1, 1)]:
        assert mhsl.color(h=238, s=0.8, l=50, weights=w, gamut=srgb).hex == mhsl.color(h=238, s=0.8, l=50, weights=w).hex
        assert mhsl.color(h=238, s=0.8, l=50, weights=w).gamut is srgb
        assert np.array_equal(mx.to_channels(238, 0.8, 50, w), mx.to_srgb(238, 0.8, 50, w))
        c = mhsl.color(h=238, s=0.8, l=50, weights=w)
        assert c.channels == c.srgb and c.css == c.hex
    assert str(mhsl.color("#3780a6")) == "#3780a6"


def test_p3_default_weights_keep_every_p3_colour():
    for v in [(1, 0, 0), (0, 1, 0), (0, 0, 1), (1, 1, 0), (1, 0, 1), (0, 1, 1), (1, 1, 1), (0, 0, 0), (0.3, 0.6, 0.2)]:
        col = mhsl.from_channels(v, gamut=p3)
        assert col.reachable, v
        assert col.channels == tuple(float(x) for x in v)
        # the narrow peaks at the primaries come out a little above s = 1, as in sRGB; rebuilt from the coordinates
        # only colours up to s = 1 come back exactly (white within 1e-4, as in sRGB)
        if float(mx.from_channels(np.array(v, float), (0, 1, 0), False, gamut=p3)[1]) > 1:
            continue
        back = mhsl.color(col.value, gamut=p3).channels
        assert np.allclose(back, v, atol=1e-4), v


def test_p3_cube_edges_reachable_below_l99():
    for a, b in [(0, 1), (0, 2), (1, 0), (1, 2), (2, 0), (2, 1)]:
        v = np.zeros((256, 3))
        v[:, a] = 1
        v[:, 3 - a - b] = np.arange(256) / 255
        _, s, l = mx.from_channels(v, (0, 1, 0), False, gamut=p3)
        assert (s[l < 99] <= 1.01).all()


def test_p3_s1_on_the_p3_edge():
    h, l = np.meshgrid(np.arange(0, 360, 15.0), np.arange(10, 91, 20.0))
    lin = mx.decode(mx.to_channels(h, 1.0, l, (0, 1, 0), gamut=p3))
    assert (np.minimum(lin.min(-1), 1 - lin.max(-1)) < 3e-3).all()


@pytest.mark.parametrize("gamut", [srgb, p3])
def test_corners_at_s1(gamut):
    # red, yellow, green, cyan, blue and magenta lie at s = 1, and s = 1 at their h and l gives them exactly
    corners = np.array([(1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1), (1, 0, 1)], float)
    h, s, l = mx.from_channels(corners, (0, 1, 0), clamp=False, gamut=gamut)
    assert np.abs(s - 1).max() < 1e-9
    assert np.abs(mx.to_channels(h, 1.0, l, (0, 1, 0), gamut=gamut) - corners).max() < 1e-9
    for v in corners:
        col = mhsl.from_channels(v, gamut=gamut)
        assert col.reachable and col.value.s == pytest.approx(1.0, abs=1e-9)
        assert col.replace(s=1).channels == pytest.approx(tuple(v), abs=1e-9)


def test_p3_to_srgb_is_srgb_as_the_colour_object():
    rng = np.random.default_rng(3)
    for w in [(0, 1, 0), (1, 1, 1)]:
        for h, s, l in zip(rng.uniform(0, 360, 100), rng.uniform(0, 1, 100), rng.uniform(0, 100, 100)):
            assert np.allclose(mx.to_srgb(h, s, l, w, gamut=p3), mhsl.color(h=h, s=s, l=l, weights=w, gamut=p3).srgb,
                               atol=1e-9)
    lin = mx.to_linear(rng.uniform(0, 360, 500), 1.0, rng.uniform(0, 100, 500), gamut=p3)
    assert ((lin >= 0) & (lin <= 1)).all()


def test_p3_from_srgb_reads_srgb():
    _, s, _ = mx.from_srgb(np.array([1.0, 0, 0]), (0, 1, 0), gamut=p3)
    assert float(s) == pytest.approx(mhsl.color("#ff0000", gamut=p3).value.s, abs=1e-12)
    assert float(s) < 0.9
    assert float(mx.from_channels(np.array([1.0, 0, 0]), (0, 1, 0), gamut=p3)[1]) > 0.99


def test_p3_srgb_colours_keep_h_and_l():
    for code in ["#808080", "#ff0000", "#00ff00", "#3780a6", "#0000ff"]:
        a, b = mhsl.color(code), mhsl.color(code, gamut=p3)
        assert b.value.h == pytest.approx(a.value.h, abs=1e-9) and b.value.l == pytest.approx(a.value.l, abs=1e-9)
        assert b.value.s <= a.value.s + 1e-9
        assert b.hex == code and b.in_srgb
    assert mhsl.color("#808080", gamut=p3).value.s == 0


def test_p3_colours_outside_srgb():
    red = mhsl.from_channels([1, 0, 0], gamut=p3)
    assert not red.in_srgb
    assert red.hex == "#ff3025"                      # brought into sRGB at the same hue and lightness
    inside = mhsl.color(red.hex)
    assert inside.value.h == pytest.approx(red.value.h, abs=0.5) and inside.value.l == pytest.approx(red.value.l, abs=0.5)
    moved = red.regamut(srgb)                         # out of reach in sRGB-mHSL: moved to s = 1
    assert not moved.reachable and moved.value.s == 1
    assert moved.value.h == pytest.approx(red.value.h, abs=1e-9) and moved.value.l == pytest.approx(red.value.l, abs=1e-9)
    assert red.alch.c > float(alch26.from_linear(np.array(red.linear))[1])


def test_regamut_and_replace():
    col = mhsl.color("#3780a6", weights=(1, 0, 0))
    kept = col.regamut(p3)
    assert kept.hex == col.hex and kept.value.s < col.value.s
    moved = col.replace(gamut=p3)
    assert np.allclose(moved.value, col.value, atol=1e-12) and moved.hex != col.hex
    assert mhsl.color(col, gamut=p3).hex == col.hex and mhsl.color(col, gamut=p3).gamut is p3
    assert mhsl.color(kept, weights=(0, 1, 0)).gamut is p3      # new weights only: the gamut stays


def test_css_out_and_back():
    assert mhsl.color(h=30, s=1, l=60, gamut=p3).css == "color(display-p3 0.8532 0.42 0)"   # as in JavaScript
    col = mhsl.color(h=30, s=1, l=60, weights=(1, 1, 0), gamut=p3)
    assert str(col) == col.css
    back = mhsl.color(col.css, weights=(1, 1, 0), gamut=p3).value
    assert back.h == pytest.approx(30, abs=0.1) and back.s == pytest.approx(1, abs=1e-3) and back.l == pytest.approx(60, abs=0.01)
    assert mhsl.color("color(srgb 1 0 0)").hex == "#ff0000"


def test_hsl_value_is_read_as_coordinates():
    col = mhsl.color(h=9.2, s=1.0, l=58.6, gamut=p3)
    assert mhsl.color(col.value, gamut=p3).channels == col.channels


def test_gamut_errors():
    with pytest.raises(TypeError):
        mhsl.color(h=0, s=1, l=50, gamut="display-p3")
    with pytest.raises(TypeError):
        mx.to_srgb(0, 1, 50, gamut=object())
    with pytest.raises(TypeError):
        mx.to_srgb(0, 1, 50, (0, 1, 0), p3)           # gamut is keyword-only
    with pytest.raises(ValueError):
        mhsl.color("color(display-p3 1 0 0)")
    assert repr(p3) == "Gamut('display-p3')" and isinstance(p3, Gamut)
