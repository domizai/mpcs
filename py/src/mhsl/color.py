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
from . import gamuts
from .gamuts import Gamut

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
    """An immutable colour, made from mHSL coordinates or from RGB, under one weight setting and in one gamut.

    A colour is always exactly what its coordinates, weights and gamut describe. One made from RGB, sRGB, linear
    light or a hex code keeps those exact values if the weights can reach it in its gamut; if not, it is moved to the
    most colourful reachable colour at the same hue and lightness, and `reachable` is False. Its RGB is kept in its
    own gamut (`channels`); `srgb`, `linear`, `rgb` and `hex` are always sRGB."""

    __slots__ = ("_hsl", "_rgb", "_weights", "_gamut", "_reachable", "__dict__")

    def __init__(self, *, hsl: Optional[Hsl] = None, srgb: Optional[Tuple[float, float, float]] = None,
                 channels: Optional[Tuple[float, float, float]] = None, weights: Optional[Sequence[float]] = None,
                 gamut: Optional[Gamut] = None):
        if sum(x is not None for x in (hsl, srgb, channels)) != 1:
            raise ValueError("give one of mHSL coordinates, sRGB or channels")
        self._weights = _weights(weights)
        self._gamut = gamuts.check(gamut)
        if hsl is not None:
            h, s, l = (float(x) for x in hsl)
            if not all(np.isfinite([h, s, l])):
                raise ValueError("coordinates must be finite numbers")
            self._hsl = Hsl(h % 360, min(max(s, 0.0), 1.0), min(max(l, 0.0), 100.0))
            self._rgb = None
            self._reachable = True
            return
        v = tuple(float(x) for x in (srgb if srgb is not None else channels))
        if len(v) != 3 or not all(np.isfinite(v)):
            raise ValueError("RGB must be three finite numbers")
        if srgb is not None:
            v = _convert(v, gamuts.srgb, self._gamut)
        h, s, l = (float(x) for x in mx.from_channels(np.array(v), self._weights, clamp=False, gamut=self._gamut))
        # within 1 %: the narrow peaks of the gamut at its primaries come out a little above s = 1
        self._reachable = s <= 1.01 and bool(mx._in_gamut(mx.decode(np.array(v))))
        self._rgb = v if self._reachable else None
        # out of reach: moved to s = 1 (or kept at s, if only outside the gamut) at the same h and l
        self._hsl = Hsl(h, min(max(s, 0.0), 1.0), l)

    # ------------------------------------------------------------------ forms
    @property
    def weights(self) -> Weights:
        """The weight setting (hue, chroma, lightness) the coordinates refer to."""
        return self._weights

    @property
    def gamut(self) -> Gamut:
        """The gamut whose edge s refers to: mhsl.gamuts.srgb or another, such as mhsl.gamuts.p3."""
        return self._gamut

    @property
    def value(self) -> Hsl:
        """mHSL coordinates under this colour's weights."""
        return self._hsl

    @cached_property
    def channels(self) -> Tuple[float, float, float]:
        """Gamma-encoded RGB of the colour's gamut, 0–1, unrounded. For sRGB the same as srgb."""
        if self._rgb is not None:
            return self._rgb
        return tuple(float(x) for x in mx.to_channels(*self._hsl, self._weights, gamut=self._gamut))

    @cached_property
    def srgb(self) -> Tuple[float, float, float]:
        """Gamma-encoded sRGB, 0–1, unrounded. A colour outside sRGB (only possible in a wider gamut) is brought in
        at the same hue and lightness, with less colourfulness."""
        if self._gamut is gamuts.srgb:
            return self.channels
        lin = mx._srgb_linear_of(mx.decode(np.array(self.channels))[None], self._gamut)[0]
        return tuple(float(x) for x in mx.encode(lin))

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
        """'#rrggbb' (sRGB)."""
        return "#{:02x}{:02x}{:02x}".format(*self.rgb)

    @property
    def css(self) -> str:
        """CSS in the colour's gamut: '#rrggbb' for sRGB, 'color(display-p3 r g b)' for Display P3; also what
        str(color) gives."""
        if self._gamut is gamuts.srgb:
            return self.hex
        return f"color({self._gamut.name} {' '.join(_css_number(x) for x in self.channels)})"

    @cached_property
    def in_srgb(self) -> bool:
        """False if the colour lies outside sRGB (only possible in a wider gamut); srgb, linear, rgb and hex then
        give it brought into sRGB at the same hue and lightness, with less colourfulness."""
        if self._gamut is gamuts.srgb:
            return True
        return bool(mx._in_gamut(mx.decode(np.array(_convert(self.channels, self._gamut, gamuts.srgb)))))

    @cached_property
    def alch(self) -> Alch:
        """aLCh26 coordinates of the colour."""
        l, c, h = alch26.from_xyz(mx.decode(np.array(self.channels)) @ self._gamut.rgb_to_xyz.T)
        return Alch(float(l), float(c), float(h))

    @property
    def reachable(self) -> bool:
        """False if the colour it was made from lies beyond what these weights reach in the gamut; it was then moved
        to s = 1 at the same hue and lightness."""
        return self._reachable

    # ------------------------------------------------------------------ new colours
    def replace(self, *, h=None, s=None, l=None, weights=None, gamut=None) -> "Color":
        """A new colour with some coordinates (or the weights, or the gamut) changed; the rest stay as they are. New
        weights or a new gamut keep the coordinates, so the colour changes; reweight() and regamut() keep the
        colour."""
        v = self.value
        return Color(hsl=Hsl(v.h if h is None else h, v.s if s is None else s, v.l if l is None else l),
                     weights=self._weights if weights is None else weights,
                     gamut=self._gamut if gamut is None else gamut)

    def reweight(self, weights: Sequence[float]) -> "Color":
        """The same colour, expressed under other weights (its s changes, h and l stay). If the weights can't
        reach it, the most colourful reachable colour at the same hue and lightness, with `reachable` False."""
        return _recast(self, weights, self._gamut)

    def regamut(self, gamut: Gamut) -> "Color":
        """The same colour, expressed in another gamut (its s changes, h and l stay). If it lies outside the gamut
        or beyond what the weights reach there, the most colourful reachable colour at the same hue and lightness,
        with `reachable` False."""
        return _recast(self, self._weights, gamuts.check(gamut))

    # ------------------------------------------------------------------ dunder
    def __str__(self):
        return self.css

    def __repr__(self):
        h, s, l = self.value
        where = "" if self._gamut is gamuts.srgb else f", gamut={self._gamut.name!r}"
        return f"Color(h={h:.2f}, s={s:.4f}, l={l:.2f}, weights={self._weights}{where}) {self.css}"

    def __eq__(self, other):
        return (isinstance(other, Color) and self.channels == other.channels and self._weights == other._weights
                and self._gamut is other._gamut)

    def __hash__(self):
        return hash((self.channels, self._weights, self._gamut.name))


def _convert(rgb, source: Gamut, target: Gamut) -> Tuple[float, float, float]:
    """Gamma-encoded channels of one gamut in another, unclipped: values outside 0–1 lie outside the target."""
    if source is target:
        return tuple(rgb)
    lin = mx.decode(np.array(rgb, float)) @ source.rgb_to_xyz.T @ target.xyz_to_rgb.T
    return tuple(float(x) for x in mx._encode_signed(lin))


def _recast(col: Color, weights, gamut: Gamut) -> Color:
    """The same colour under new weights and in a new gamut."""
    return Color(channels=_convert(col.channels, col.gamut, gamut), weights=weights, gamut=gamut)


def _css_number(x: float) -> str:
    """A channel for CSS: 0–1, at most four decimals, no trailing zeros."""
    return format(round(min(max(x, 0.0), 1.0), 4) + 0.0, "g")


# ---------------------------------------------------------------------- ways in
_HEX = re.compile(r"^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")
_NUM = r"\s*([-+]?(?:\d+\.?\d*|\.\d+))\s*"
_RGB = re.compile(rf"^rgba?\({_NUM},{_NUM},{_NUM}(?:,{_NUM})?\)$", re.I)
_HSL = re.compile(rf"^hsla?\({_NUM}(?:deg)?,{_NUM}%,{_NUM}%(?:,{_NUM})?\)$", re.I)
_SP = r"\s+([-+]?(?:\d+\.?\d*|\.\d+))"
_COLOR = re.compile(rf"^color\(\s*([a-z0-9-]+){_SP}{_SP}{_SP}\s*(?:/\s*[-+.\d%]+\s*)?\)$", re.I)


def _check_8bit(v):
    if len(v) != 3 or not all(0 <= x <= 255 for x in v):
        raise ValueError(f"8-bit RGB needs three values from 0 to 255, got {v}")
    return tuple(x / 255 for x in v)


def _check_unit(values, what):
    v = tuple(float(x) for x in values)
    if len(v) != 3 or not all(-1e-9 <= x <= 1 + 1e-9 for x in v):
        raise ValueError(f"{what} needs three values from 0 to 1, got {v}")
    return v


def from_srgb(srgb: Iterable[float], weights=None, *, gamut: Optional[Gamut] = None) -> Color:
    """Gamma-encoded sRGB, 0–1, kept exactly if the weights reach it."""
    return Color(srgb=_check_unit(srgb, "sRGB"), weights=weights, gamut=gamut)


def from_linear(linear: Iterable[float], weights=None, *, gamut: Optional[Gamut] = None) -> Color:
    """Linear-light sRGB, 0–1."""
    v = _check_unit(linear, "linear sRGB")
    return Color(srgb=tuple(float(x) for x in mx.encode(np.array(v))), weights=weights, gamut=gamut)


def from_rgb(rgb: Iterable[float], weights=None, *, gamut: Optional[Gamut] = None) -> Color:
    """8-bit sRGB, 0–255."""
    return Color(srgb=_check_8bit(tuple(float(x) for x in rgb)), weights=weights, gamut=gamut)


def from_hex(code: str, weights=None, *, gamut: Optional[Gamut] = None) -> Color:
    """'#rrggbb' or '#rgb', the # optional."""
    m = _HEX.match(code.strip())
    if not m:
        raise ValueError(f"not a hex colour: {code!r}")
    d = m.group(1)
    if len(d) == 3:
        d = "".join(ch * 2 for ch in d)
    return from_rgb([int(d[i:i + 2], 16) for i in (0, 2, 4)], weights, gamut=gamut)


def from_css(css: str, weights=None, *, gamut: Optional[Gamut] = None) -> Color:
    """CSS rgb() with 0–255 channels, hsl() read as classic HSL, the way a browser reads it, color(srgb r g b), or
    color(<the gamut's name> r g b), e.g. color(display-p3 1 0 0) with gamut=p3."""
    g = gamuts.check(gamut)
    text = css.strip()
    m = _COLOR.match(text)
    if m:
        space, v = m.group(1).lower(), tuple(float(m.group(i)) for i in (2, 3, 4))
        if space == "srgb":
            return Color(srgb=v, weights=weights, gamut=g)
        if space == g.name:
            return Color(channels=v, weights=weights, gamut=g)
        raise ValueError(f"color({space} …) needs its gamut: pass it as gamut=")
    m = _RGB.match(text)
    if m:
        return from_rgb([float(m.group(i)) for i in (1, 2, 3)], weights, gamut=g)
    m = _HSL.match(text)
    if m:
        h, s, l = (float(m.group(i)) for i in (1, 2, 3))
        r, gr, b = colorsys.hls_to_rgb((h % 360) / 360, min(max(l, 0), 100) / 100, min(max(s, 0), 100) / 100)
        return from_srgb((r, gr, b), weights, gamut=g)
    raise ValueError(f"not a CSS rgb(), hsl() or color() colour: {css!r}")


def from_channels(channels: Iterable[float], weights=None, *, gamut: Optional[Gamut] = None) -> Color:
    """Gamma-encoded RGB of the gamut itself, 0–1, kept exactly if the weights reach it."""
    g = gamuts.check(gamut)
    return Color(channels=_check_unit(channels, f"{g.name} RGB"), weights=weights, gamut=g)


ColorInput = Union["Color", Mapping[str, float], Sequence[float], str, None]


def color(value: ColorInput = None, *, h=None, s=None, l=None, weights=None, gamut: Optional[Gamut] = None) -> Color:
    """Make a colour.

    color(h=238, s=1, l=50)                  mHSL coordinates (h degrees, s 0–1, l 0–100)
    color({"h": 238, "s": 1, "l": 50})      the same as a mapping, or as Hsl (e.g. another colour's value)
    color("#4a6e9e"), color("rgb(74, 110, 158)"), color("hsl(214, 36%, 46%)")
    color([74, 110, 158])                    8-bit RGB, 0–255
    color(other_colour)                      the same colour, optionally under other weights or in another gamut

    weights (hue, chroma, lightness), each 0–1, default (0, 1, 0). gamut: the gamut s refers to, mhsl.gamuts.srgb
    if None, e.g. mhsl.gamuts.p3. RGB, hex, rgb() and hsl() are sRGB. 0–1 sRGB goes through from_srgb(), RGB of the
    gamut through from_channels()."""
    if value is None:
        if None in (h, s, l):
            raise ValueError("give h, s and l, or another colour input")
        return Color(hsl=Hsl(h, s, l), weights=weights, gamut=gamut)
    if any(x is not None for x in (h, s, l)):
        raise ValueError("give either a colour input or h, s, l, not both")
    if isinstance(value, Color):
        if weights is None and gamut is None:
            return value
        return _recast(value, value.weights if weights is None else weights,
                       value.gamut if gamut is None else gamuts.check(gamut))
    if isinstance(value, str):
        text = value.strip()
        return from_hex(text, weights, gamut=gamut) if _HEX.match(text) else from_css(text, weights, gamut=gamut)
    if isinstance(value, Hsl):                   # before sequences: Hsl is a tuple, but not RGB
        return Color(hsl=value, weights=weights, gamut=gamut)
    if isinstance(value, Mapping):
        try:
            return Color(hsl=Hsl(value["h"], value["s"], value["l"]), weights=weights, gamut=gamut)
        except KeyError as e:
            raise ValueError(f"a mapping needs the keys h, s and l; missing {e}") from None
    if isinstance(value, (Sequence, np.ndarray)):
        return from_rgb(value, weights, gamut=gamut)
    raise TypeError(f"can't make a colour from {type(value).__name__}")
