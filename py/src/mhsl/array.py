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


def _fit_margin(xyz, c, theta, tol=1e-3):
    """How far colours lie inside sRGB (negative outside), as the fit judges them: inside, and, unless very weak,
    still of OKLab hue theta to within 1°."""
    lin = xyz @ alch26.XYZ_TO_RGB.T
    top = lin.max(-1)
    m = np.minimum(lin.min(-1) + tol * np.maximum(top, 0), 1 + tol - top)
    with np.errstate(invalid="ignore"):
        off = np.abs((alch26._oklab_hue(xyz) - theta + 180) % 360 - 180) >= 1
    return np.where(np.isnan(m), -1.0, np.where((m >= 0) & (c >= 0.5) & off, -1.0, m)), lin


def _bisect_in(e, cb, tb):
    """Largest colourfulness below cb that fits, by bisection from 0 to cb (20 halvings): linear light."""
    best = alch26.to_linear(e, 0 * cb, tb)
    lo, hi = np.zeros(len(cb)), np.ones(len(cb))
    for _ in range(20):
        mid = 0.5 * (lo + hi)
        g, lm = _fit_margin(alch26._solve(e, mid * cb, tb)[0], mid * cb, tb)
        ok = g >= 0
        best = np.where(ok[:, None], lm, best)
        lo, hi = np.where(ok, mid, lo), np.where(ok, hi, mid)
    return best


def _fit_in(e, cb, tb, xyz_hi, hj_hi, sl_hi):
    """Colours just outside sRGB: the largest colourfulness below cb at the same hue and lightness that fits, as
    linear light. Bisection from 0 to cb defines it; this searches between 0.998 cb (or 0.98 cb) and cb by false
    position (Illinois) to 1e-9 of cb (the bisection resolves 1e-6), each step starting from the last hue
    solution. Where rays leave sRGB and come back in (SPLIT), or if 0.98 cb doesn't fit either, it bisects, since
    bisection can land on another stretch."""
    n = len(cb)
    out = np.zeros((n, 3))
    g_hi, _ = _fit_margin(xyz_hi, cb, tb)
    hi = cb.copy()
    lo = np.zeros(n)
    g_lo = np.full(n, -1.0)
    lin_lo = np.zeros((n, 3))
    hj_lo, sl_lo = hj_hi.copy(), sl_hi.copy()
    split = (tb >= sf.SPLIT[0]) & (tb <= sf.SPLIT[1]) & (e <= sf.SPLIT[2])
    todo = ~split
    for f in (0.998, 0.98):                 # usually just below c: the gamut table was made with a rounded matrix
        i = np.where(todo)[0]
        if not len(i):
            break
        xyz, hj, sl = alch26._solve(e[i], f * cb[i], tb[i], hj_hi[i], sl_hi[i])
        g, lin = _fit_margin(xyz, f * cb[i], tb[i])
        ok = g >= 0
        j, k = i[ok], i[~ok]
        lo[j], g_lo[j], lin_lo[j], hj_lo[j], sl_lo[j] = f * cb[j], g[ok], lin[ok], hj[ok], sl[ok]
        hi[k], g_hi[k], hj_hi[k], sl_hi[k] = f * cb[k], g[~ok], hj[~ok], sl[~ok]
        todo[j] = False
    bis = split | todo                      # neither fits: bisect
    if bis.any():
        out[bis] = _bisect_in(e[bis], cb[bis], tb[bis])
    kept = np.zeros(n, int)                 # the end kept by the last step: 1 lo, 2 hi
    active = ~bis
    for _ in range(40):
        active &= hi - lo > 1e-9 * cb
        i = np.where(active)[0]
        if not len(i):
            break
        m = lo[i] + (hi[i] - lo[i]) * g_lo[i] / (g_lo[i] - g_hi[i])
        bad = ~((m > lo[i]) & (m < hi[i]))
        m[bad] = 0.5 * (lo[i] + hi[i])[bad]
        xyz, hj, sl = alch26._solve(e[i], m, tb[i], hj_lo[i], sl_lo[i])
        g, lin = _fit_margin(xyz, m, tb[i])
        ok = g >= 0
        j, k = i[ok], i[~ok]
        lo[j], g_lo[j], lin_lo[j], hj_lo[j], sl_lo[j] = m[ok], g[ok], lin[ok], hj[ok], sl[ok]
        g_hi[j] = np.where(kept[j] == 2, 0.5 * g_hi[j], g_hi[j])
        kept[j] = 2
        hi[k], g_hi[k] = m[~ok], g[~ok]
        g_lo[k] = np.where(kept[k] == 1, 0.5 * g_lo[k], g_lo[k])
        kept[k] = 1
    out[~bis] = lin_lo[~bis]
    return out


def to_linear(h, s, l, weights=sf.DEFAULT_WEIGHTS):
    """mHSL -> linear-light sRGB (0–1). s and l are clamped; h is periodic."""
    h, s, l = np.broadcast_arrays(*(np.asarray(x, float) for x in (h, s, l)))
    shape = h.shape
    H, S, L = h.ravel() / 360, np.clip(s.ravel(), 0, 1), np.clip(l.ravel() / 100, 0, 1)
    ell, th = sf.ell_of_L(L), sf.theta_of_H(H)
    c = S * sf.c1_at(sf.surface(weights), th, ell)
    xyz, hj, sl = alch26._solve(ell, c, th)
    lin = xyz @ alch26.XYZ_TO_RGB.T
    # points just outside sRGB (near black, at the peaks of the primaries, and on the gamut edge, which the table
    # holds as found with a rounded matrix): lower the colourfulness at the same hue and lightness until the colour
    # fits and keeps its hue, instead of clipping channels
    bad = ~_in_srgb(lin)
    if bad.any():
        lin[bad] = _fit_in(ell[bad], c[bad], th[bad], xyz[bad], hj[bad], sl[bad])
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
