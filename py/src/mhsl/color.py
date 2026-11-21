"""The mHSL colour object."""
from __future__ import annotations

import colorsys
import re
from functools import cached_property
from typing import Iterable, Mapping, NamedTuple, Optional, Sequence, Tuple, Union

import numpy as np

from . import _surface as sf
from . import alch26
from . import array as mx

Weights = Tuple[float, float, float]


class Hsl(NamedTuple):
    """mHSL coordinates: h in degrees (0–360), s in 0–1, l in 0–100."""
    h: float
    s: float
    l: float


class Alch(NamedTuple):
    """aLCh26 coordinates: lightness l (CAM16 J, 0–100), colourfulness c (CAM16 M), hue h (OKLab, degrees)."""
    l: float
    c: float
    h: float


def _weights(w) -> Weights:
    sf.normalise_weights(w)                         # validates
    return tuple(float(x) for x in (w if w is not None else sf.DEFAULT_WEIGHTS))


class Color:
    """An immutable colour, made from mHSL coordinates or from sRGB, under one weight setting.

    A colour is always exactly what its coordinates and weights describe. One made from RGB, sRGB, linear light
    or a hex code keeps those exact values if the weights can reach it; if not, it is moved to the most colourful
    reachable colour at the same hue and lightness (s = 1), and `reachable` is False."""

    __slots__ = ("_hsl", "_srgb", "_weights", "_reachable", "__dict__")

    def __init__(self, *, hsl: Optional[Hsl] = None, srgb: Optional[Tuple[float, float, float]] = None,
                 weights: Optional[Sequence[float]] = None):
        if (hsl is None) == (srgb is None):
            raise ValueError("give either mHSL coordinates or sRGB")
        self._weights = _weights(weights)
        if hsl is not None:
            h, s, l = (float(x) for x in hsl)
            if not all(np.isfinite([h, s, l])):
                raise ValueError("coordinates must be finite numbers")
            self._hsl = Hsl(h % 360, min(max(s, 0.0), 1.0), min(max(l, 0.0), 100.0))
            self._srgb = None
            self._reachable = True
        else:
            v = tuple(float(x) for x in srgb)
            if len(v) != 3 or not all(np.isfinite(v)):
                raise ValueError("sRGB must be three finite numbers")
            h, s, l = (float(x) for x in mx.from_srgb(np.array(v), self._weights, clamp=False))
            # within 1 %: the narrow peaks of sRGB at its primaries come out a little above s = 1
            self._reachable = s <= 1.01
            if self._reachable:
                self._srgb, self._hsl = v, Hsl(h, min(max(s, 0.0), 1.0), l)
            else:                                   # out of reach: move to s = 1 at the same h and l
                self._srgb, self._hsl = None, Hsl(h, 1.0, l)

    # ------------------------------------------------------------------ forms
    @property
    def weights(self) -> Weights:
        """The weight setting (hue, chroma, lightness) the coordinates refer to."""
        return self._weights

    @property
    def value(self) -> Hsl:
        """mHSL coordinates under this colour's weights."""
        return self._hsl

    @cached_property
    def srgb(self) -> Tuple[float, float, float]:
        """Gamma-encoded sRGB, 0–1, unrounded."""
        if self._srgb is not None:
            return self._srgb
        return tuple(float(x) for x in mx.to_srgb(*self._hsl, self._weights))

    @cached_property
    def linear(self) -> Tuple[float, float, float]:
        """Linear-light sRGB, 0–1."""
        return tuple(float(x) for x in mx.decode(np.array(self.srgb)))

    @cached_property
    def rgb(self) -> Tuple[int, int, int]:
        """8-bit sRGB, 0–255."""
        return tuple(int(round(min(max(x, 0.0), 1.0) * 255)) for x in self.srgb)

    @property
    def hex(self) -> str:
        """'#rrggbb'."""
        return "#{:02x}{:02x}{:02x}".format(*self.rgb)

    @cached_property
    def alch(self) -> Alch:
        """aLCh26 coordinates of the colour."""
        l, c, h = alch26.from_linear(np.array(self.linear))
        return Alch(float(l), float(c), float(h))

    @property
    def reachable(self) -> bool:
        """False if the colour it was made from lies beyond what these weights reach; it was then moved to s = 1
        at the same hue and lightness."""
        return self._reachable

    # ------------------------------------------------------------------ new colours
    def replace(self, *, h=None, s=None, l=None, weights=None) -> "Color":
        """A new colour with some coordinates (or the weights) changed; the rest stay as they are."""
        v = self.value
        return Color(hsl=Hsl(v.h if h is None else h, v.s if s is None else s, v.l if l is None else l),
                     weights=self._weights if weights is None else weights)

    def reweight(self, weights: Sequence[float]) -> "Color":
        """The same colour, expressed under other weights (its s changes, h and l stay). If the weights can't
        reach it, the most colourful reachable colour at the same hue and lightness, with `reachable` False."""
        return Color(srgb=self.srgb, weights=weights)

    # ------------------------------------------------------------------ dunder
    def __str__(self):
        return self.hex

    def __repr__(self):
        h, s, l = self.value
        return f"Color(h={h:.2f}, s={s:.4f}, l={l:.2f}, weights={self._weights}) {self.hex}"

    def __eq__(self, other):
        return isinstance(other, Color) and self.srgb == other.srgb and self._weights == other._weights

    def __hash__(self):
        return hash((self.srgb, self._weights))


# ---------------------------------------------------------------------- ways in
_HEX = re.compile(r"^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")
_NUM = r"\s*([-+]?(?:\d+\.?\d*|\.\d+))\s*"
_RGB = re.compile(rf"^rgba?\({_NUM},{_NUM},{_NUM}(?:,{_NUM})?\)$", re.I)
_HSL = re.compile(rf"^hsla?\({_NUM}(?:deg)?,{_NUM}%,{_NUM}%(?:,{_NUM})?\)$", re.I)


def _check_8bit(v):
    if len(v) != 3 or not all(0 <= x <= 255 for x in v):
        raise ValueError(f"8-bit RGB needs three values from 0 to 255, got {v}")
    return tuple(x / 255 for x in v)


def from_srgb(srgb: Iterable[float], weights=None) -> Color:
    """Gamma-encoded sRGB, 0–1, kept exactly if the weights reach it."""
    v = tuple(float(x) for x in srgb)
    if len(v) != 3 or not all(-1e-9 <= x <= 1 + 1e-9 for x in v):
        raise ValueError(f"sRGB needs three values from 0 to 1, got {v}")
    return Color(srgb=v, weights=weights)


def from_linear(linear: Iterable[float], weights=None) -> Color:
    """Linear-light sRGB, 0–1."""
    v = np.asarray(tuple(float(x) for x in linear))
    if v.shape != (3,) or (v < -1e-9).any() or (v > 1 + 1e-9).any():
        raise ValueError(f"linear sRGB needs three values from 0 to 1, got {tuple(v)}")
    return Color(srgb=tuple(float(x) for x in mx.encode(v)), weights=weights)


def from_rgb(rgb: Iterable[float], weights=None) -> Color:
    """8-bit sRGB, 0–255."""
    return Color(srgb=_check_8bit(tuple(float(x) for x in rgb)), weights=weights)


def from_hex(code: str, weights=None) -> Color:
    """'#rrggbb' or '#rgb', the # optional."""
    m = _HEX.match(code.strip())
    if not m:
        raise ValueError(f"not a hex colour: {code!r}")
    d = m.group(1)
    if len(d) == 3:
        d = "".join(ch * 2 for ch in d)
    return from_rgb([int(d[i:i + 2], 16) for i in (0, 2, 4)], weights)


def from_css(css: str, weights=None) -> Color:
    """CSS rgb() with 0–255 channels, or hsl() read as classic HSL, the way a browser reads it."""
    text = css.strip()
    m = _RGB.match(text)
    if m:
        return from_rgb([float(m.group(i)) for i in (1, 2, 3)], weights)
    m = _HSL.match(text)
    if m:
        h, s, l = (float(m.group(i)) for i in (1, 2, 3))
        r, g, b = colorsys.hls_to_rgb((h % 360) / 360, min(max(l, 0), 100) / 100, min(max(s, 0), 100) / 100)
        return from_srgb((r, g, b), weights)
    raise ValueError(f"not a CSS rgb() or hsl() colour: {css!r}")


ColorInput = Union["Color", Mapping[str, float], Sequence[float], str, None]


def color(value: ColorInput = None, *, h=None, s=None, l=None, weights=None) -> Color:
    """Make a colour.

    color(h=238, s=1, l=50)                  mHSL coordinates (h degrees, s 0–1, l 0–100)
    color({"h": 238, "s": 1, "l": 50})      the same as a mapping
    color("#4a6e9e"), color("rgb(74, 110, 158)"), color("hsl(214, 36%, 46%)")
    color([74, 110, 158])                    8-bit RGB, 0–255
    color(other_colour)                      a copy, optionally under other weights

    weights (hue, chroma, lightness), each 0–1, default (0, 1, 0). 0–1 sRGB goes through from_srgb()."""
    if value is None:
        if None in (h, s, l):
            raise ValueError("give h, s and l, or another colour input")
        return Color(hsl=Hsl(h, s, l), weights=weights)
    if any(x is not None for x in (h, s, l)):
        raise ValueError("give either a colour input or h, s, l, not both")
    if isinstance(value, Color):
        return value if weights is None else value.reweight(weights)
    if isinstance(value, str):
        text = value.strip()
        return from_hex(text, weights) if _HEX.match(text) else from_css(text, weights)
    if isinstance(value, Mapping):
        try:
            return Color(hsl=Hsl(value["h"], value["s"], value["l"]), weights=weights)
        except KeyError as e:
            raise ValueError(f"a mapping needs the keys h, s and l; missing {e}") from None
    if isinstance(value, (Sequence, np.ndarray)):
        return from_rgb(value, weights)
    raise TypeError(f"can't make a colour from {type(value).__name__}")
