"""mHSL conversions on NumPy arrays, for many colours at once (planes, discs, ramps).

Coordinates: h in degrees (0–360, Munsell-spaced, 0 = Munsell 5R), s in 0–1, l in 0–100 (the CIE L* of the grey
with the same CAM16 lightness). Weights are (hue, chroma, lightness), each in 0–1, default (0, 1, 0).
Inputs broadcast against each other; RGB arrays have a last axis of length 3.
"""
from __future__ import annotations

import numpy as np

from . import _surface as sf
from . import alch26

__all__ = ["to_srgb", "to_linear", "from_srgb", "from_linear", "decode", "encode"]


def decode(srgb):
    """Gamma-encoded sRGB (0–1) to linear light."""
    v = np.asarray(srgb, float)
    return np.where(v <= 12.92 * 0.0031308, v / 12.92, np.sign(v) * ((np.abs(v) + 0.055) / 1.055) ** 2.4)


def encode(linear):
    """Linear light to gamma-encoded sRGB, clipped to 0–1."""
    v = np.clip(np.asarray(linear, float), 0, 1)
    return np.where(v <= 0.0031308, 12.92 * v, 1.055 * v ** (1 / 2.4) - 0.055)


def _in_srgb(lin, tol=1e-3):
    top = np.max(lin, -1)
    return np.isfinite(lin).all(-1) & (np.min(lin, -1) >= -tol * np.maximum(top, 0)) & (top <= 1 + tol)


def to_linear(h, s, l, weights=sf.DEFAULT_WEIGHTS):
    """mHSL -> linear-light sRGB (0–1). s and l are clamped; h is periodic."""
    h, s, l = np.broadcast_arrays(*(np.asarray(x, float) for x in (h, s, l)))
    shape = h.shape
    H, S, L = h.ravel() / 360, np.clip(s.ravel(), 0, 1), np.clip(l.ravel() / 100, 0, 1)
    ell, th = sf.ell_of_L(L), sf.theta_of_H(H)
    c = S * sf.c1_at(sf.surface(weights), th, ell)
    lin = alch26.to_linear(ell, c, th)
    # rare points outside sRGB (near black, at the peaks of the primaries): lower the colourfulness at the same
    # hue and lightness until the colour fits and keeps its hue, instead of clipping channels
    bad = ~_in_srgb(lin)
    if bad.any():
        e, cb, tb = ell[bad], c[bad], th[bad]
        lo, hi = np.zeros(bad.sum()), np.ones(bad.sum())
        best = alch26.to_linear(e, 0 * cb, tb)
        for _ in range(20):
            mid = 0.5 * (lo + hi)
            lm = alch26.to_linear(e, mid * cb, tb)
            ok = _in_srgb(lm)
            with np.errstate(all="ignore"):
                tm = alch26.from_linear(np.where(ok[:, None], lm, 0.5))[2]
            ok &= (np.abs((tm - tb + 180) % 360 - 180) < 1.0) | (mid * cb < 0.5)
            best = np.where(ok[:, None], lm, best)
            lo, hi = np.where(ok, mid, lo), np.where(ok, hi, mid)
        lin[bad] = best
    lin = np.clip(np.where(np.isfinite(lin), lin, 0.0), 0, 1)
    return lin.reshape(shape + (3,))


def to_srgb(h, s, l, weights=sf.DEFAULT_WEIGHTS):
    """mHSL -> gamma-encoded sRGB (0–1)."""
    return encode(to_linear(h, s, l, weights))


def from_linear(linear, weights=sf.DEFAULT_WEIGHTS, clamp=True):
    """Linear-light sRGB -> (h, s, l). Greys come back with h 0 and s 0.

    With clamp=False, s may exceed 1: the colour lies beyond what these weights reach."""
    linear = np.asarray(linear, float)
    ell, c, th = alch26.from_linear(linear)
    c1 = sf.c1_at(sf.surface(weights), th, ell)
    grey = (np.ptp(linear, axis=-1) <= 1e-12 * np.maximum(np.max(np.abs(linear), axis=-1), 1)) | (c < 1e-6)
    with np.errstate(divide="ignore", invalid="ignore"):
        S = np.where(grey, 0.0, np.where(c1 > 1e-9, c / np.maximum(c1, 1e-9), np.inf))
    if clamp:
        S = np.clip(S, 0, 1)
    return np.where(grey, 0.0, 360 * sf.H_of_theta(th)), S, 100 * sf.L_of_ell(ell)


def from_srgb(srgb, weights=sf.DEFAULT_WEIGHTS, clamp=True):
    """Gamma-encoded sRGB (0–1) -> (h, s, l). Greys come back with h 0 and s 0."""
    return from_linear(decode(srgb), weights, clamp)
