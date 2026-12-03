"""mHSL internals: the hue and lightness axes and the S = 1 surface c₁(θ, ℓ) for a weight setting.

Angles θ are OKLab hue in degrees; ℓ is aLCh26 lightness (CAM16 J). H and L here are in [0, 1]; the public
API scales them to degrees and 0–100. See colour-space.md, section "Saturation and the weights".
"""
from __future__ import annotations

import json
from functools import lru_cache
from importlib import resources

import numpy as np

from . import alch26
from . import gamuts

K = 0.004            # evenness across hue: largest change of log c₁ per degree at strength 0 -> ∞ ... 1 -> 0
TAU = 0.01           # soft-minimum temperature, in log colourfulness
TOP_TAPER = 0.5      # ℓ units below white over which c₁ falls to 0, so that L = 1 is white
BAND = (25.0, 75.0)  # lightness band of the plateau


def _data(name):
    return resources.files("mhsl").joinpath("data", name)


# The sRGB gamut table, for the tools that read it directly; the conversions take each gamut's own (mhsl.gamuts).
THETA = gamuts.srgb.theta                           # 0, 0.25, … 359.75
ELL = gamuts.srgb.ell
CMAX = gamuts.srgb.cmax                             # (θ, ℓ): largest colourfulness inside sRGB
DTH = gamuts.srgb.dth
# Where rays of constant hue and lightness leave sRGB and come back in, near the blue primary: OKLab hue from, to,
# and lightness up to. Found in the gamut table by glsl/tools/build-tables.py, which checks this value. There a
# colour just outside sRGB is fitted in by bisection, whose result can lie on the inner stretch.
SPLIT = gamuts.srgb.split

# Munsell hue knots: OKLab hue angle -> H, piecewise linear and periodic
_k = json.loads(_data("munsell_hue.json").read_text())
_o = np.argsort(_k["theta"])
_kt = np.asarray(_k["theta"], float)[_o]
_kH = np.unwrap(np.asarray(_k["H"], float)[_o] * 2 * np.pi) / (2 * np.pi)
KNOT_THETA = np.r_[_kt[-1] - 360, _kt, _kt[0] + 360]
KNOT_H = np.r_[_kH[-1] - 1, _kH, _kH[0] + 1]

# lightness: L = L* of the grey with the same ℓ, as a table of ℓ against L*
_Ls = np.linspace(0, 100, 2001)
_Yg = np.where(_Ls > 8, ((_Ls + 16) / 116) ** 3, _Ls / 903.2963)
_ELL_G = alch26.from_xyz(np.outer(_Yg, alch26.WHITE))[0]
_ELL_G[0] = 0.0


def H_of_theta(theta):
    t = np.asarray(theta, float) % 360
    t = np.where(t < KNOT_THETA[1], t + 360, t)
    return np.interp(t, KNOT_THETA, KNOT_H) % 1


def theta_of_H(H):
    h = np.asarray(H, float) % 1
    h = np.where(h < KNOT_H[1], h + 1, h)
    return np.interp(h, KNOT_H, KNOT_THETA) % 360


def ell_of_L(L):
    return np.interp(100 * np.asarray(L, float), _Ls, _ELL_G)


def L_of_ell(ell):
    return np.interp(np.asarray(ell, float), _ELL_G, _Ls) / 100


# ---------------------------------------------------------------------------- weights
DEFAULT_WEIGHTS = (0, 1, 0)   # chroma only: S = 1 is the gamut edge, every colour is reachable


def normalise_weights(w):
    """Weights (hue, chroma, lightness), each in [0, 1], normalised to sum 1; all zero counts as equal."""
    w = np.asarray(w if w is not None else DEFAULT_WEIGHTS, float)
    if w.shape != (3,) or not np.isfinite(w).all() or (w < 0).any() or (w > 1).any():
        raise ValueError("weights must be three numbers (hue, chroma, lightness), each between 0 and 1")
    s = w.sum()
    return np.full(3, 1 / 3) if s == 0 else w / s


def strengths(w):
    """Evenness strengths (s_θ, s_ℓ) from normalised weights (w_H, w_C, w_L)."""
    w_H, w_C, w_L = w
    return w_H / max(w_H + w_C, w_L), w_L / max(w_L + w_C, w_H)


# ---------------------------------------------------------------------------- the surface
def _window_lse(U, kappa, W):
    """G[k] = log Σ_{t=0}^{W-1} exp(U[k-t] − κ t) along axis 0, for k ≥ W−1 (block decomposition, exact)."""
    n, m = U.shape
    nb = -(-n // W)
    pad = np.full((nb * W - n, m), -np.inf)
    B = np.concatenate([U, pad]).reshape(nb, W, m)
    ramp = (kappa * np.arange(W))[None, :, None]
    with np.errstate(invalid="ignore"):
        P = np.logaddexp.accumulate(B + ramp, axis=1) - ramp                       # Σ_{s ≤ j} in the block
        Q = np.logaddexp.accumulate((B + ramp)[:, ::-1], axis=1)[:, ::-1] - kappa * (W - 1)   # Σ_{s ≥ j}
    G = P.copy()
    j = np.arange(W - 1)
    cross = Q[:-1, 1:, :] - (kappa * (j + 1))[None, :, None]                      # tail of the previous block
    G[1:, :W - 1, :] = np.logaddexp(P[1:, :W - 1, :], cross)
    return G.reshape(nb * W, m)[:n]


def _hue_envelope(logc, s, dth=None):
    """Soft lower envelope over hue with slope limit k = K (1 − s) / s per degree (circular, exact); dth is the hue
    step of the table (that of sRGB if None)."""
    n = logc.shape[0]
    h = n // 2                                        # half circle in table steps; the opposite point once
    kappa = K * (1 - s) / s * (DTH if dth is None else dth) / TAU   # decay per table step, in units of τ
    u = -logc / TAU
    fwd = _window_lse(np.concatenate([u[n - h:], u]), kappa, h + 1)[h:]          # t = 0 … h behind
    ur = u[(-np.arange(n)) % n]                                                    # reversed
    bwd = _window_lse(np.concatenate([ur[n - (h - 1):], ur]), kappa, h - 1)[h - 1:]
    bwd = bwd[(-np.arange(n) - 1) % n] - kappa                                     # t = 1 … h − 1 ahead
    return np.minimum(-TAU * np.logaddexp(fwd, bwd), logc)


def _softmin2(a, b):
    m = np.minimum(a, b)
    return m - TAU * np.log(np.exp(-(a - m) / TAU) + np.exp(-(b - m) / TAU))


@lru_cache(maxsize=32)
def _surface(key, gamut):
    s_th, s_l = strengths(np.array(key))
    ELL = gamut.ell
    cmax = gamut.cmax.copy()
    cmax[:, 0] = 0.0
    logc = np.log(np.maximum(cmax, 1e-6))
    log_ct = logc if s_th <= 0 else _hue_envelope(logc, s_th, gamut.dth)
    if s_l > 0:
        band = (ELL >= BAND[0]) & (ELL <= BAND[1])
        lo, hi = log_ct[:, band].min(1), log_ct[:, band].max(1)
        log_c1 = _softmin2(log_ct, ((1 - s_l) * hi + s_l * lo)[:, None])
    else:
        log_c1 = log_ct
    c1 = np.where(cmax > 0, np.exp(np.minimum(log_c1, logc)), 0.0)
    c1[:, 0] = 0.0
    x = np.clip((100.0 - ELL) / TOP_TAPER, 0, 1)
    c1 *= (x * x * (3 - 2 * x))[None, :]
    # each hue cell takes the larger of itself and its neighbour, so peaks narrower than a cell survive
    lookup = np.maximum(c1, np.roll(c1, -1, axis=0))
    lookup.setflags(write=False)
    return lookup


def surface(weights, gamut=None):
    """The S = 1 lookup table c₁(θ, ℓ) for a weight setting in a gamut, sRGB if None (built once per setting and
    gamut, then cached)."""
    return _surface(tuple(np.round(normalise_weights(weights), 12)), gamuts.check(gamut))


CORNER_TOUCH = 0.02  # the corner correction fades in as c₁ rises from 98 % to 100 % of the gamut edge


@lru_cache(maxsize=8)
def _corners(gamut):
    """The six corners of the gamut that lie on the S = 1 surface (red, yellow, green, cyan, blue, magenta): their
    OKLab hue, lightness, the lightness step of the table there, and how much colourfulness the table falls short of
    each corner by."""
    rgb = np.array([(1, 0, 0), (1, 1, 0), (0, 1, 0), (0, 1, 1), (0, 0, 1), (1, 0, 1)], float)
    ell, c, theta = alch26.from_xyz(rgb @ gamut.rgb_to_xyz.T)
    j = np.clip(np.searchsorted(gamut.ell, ell), 1, len(gamut.ell) - 1)
    step = gamut.ell[j] - gamut.ell[j - 1]
    short = c - c1_at(surface(DEFAULT_WEIGHTS, gamut), theta, ell, gamut)
    return theta, ell, step, short


def c1_of(weights, theta, ell, gamut=None):
    """c₁(θ, ℓ) for a weight setting in a gamut (sRGB if None): the table, read bilinearly, with the gamut's six
    corners made exact. Each corner is a sharp peak of the gamut that falls between the rows and columns of the
    table, so the bilinear reading cuts its tip off. Within one table cell of a corner, a tent-shaped correction
    adds what the table falls short by, wherever the surface touches the gamut there, so that S = 1 reaches the
    corner exactly. Elsewhere, and where the weights keep the surface inside the gamut, it is the table."""
    gamut = gamuts.check(gamut)
    theta, ell = np.broadcast_arrays(np.asarray(theta, float), np.asarray(ell, float))
    c1 = c1_at(surface(weights, gamut), theta, ell, gamut)
    c_theta, c_ell, c_step, c_short = _corners(gamut)
    tent = np.zeros(theta.shape)
    add = np.zeros(theta.shape)
    for k in range(6):
        u = np.abs((theta - c_theta[k] + 180) % 360 - 180) / gamut.dth
        v = np.abs(ell - c_ell[k]) / c_step[k]
        t = np.clip(1 - u, 0, 1) * np.clip(1 - v, 0, 1)      # the cells of the corners don't overlap
        tent += t
        add += t * c_short[k]
    near = tent > 0
    if near.any():
        edge = c1_at(surface(DEFAULT_WEIGHTS, gamut), theta[near], ell[near], gamut)
        ratio = c1[near] / np.maximum(edge, 1e-9)              # 1 where the surface is the gamut edge
        touch = np.clip((ratio - (1 - CORNER_TOUCH)) / CORNER_TOUCH, 0, 1)
        c1 = np.array(c1, float)
        c1[near] += touch * ratio * add[near]
    return c1


def c1_at(table, theta, ell, gamut=None):
    """Bilinear lookup of c₁ at OKLab hue θ (degrees) and lightness ℓ, in the table of a gamut (sRGB if None)."""
    gamut = gamuts.check(gamut)
    ELL = gamut.ell
    n = table.shape[0]
    t = (np.asarray(theta, float) % 360) / gamut.dth
    e = np.clip(np.asarray(ell, float), 0, 100)
    i0 = np.floor(t).astype(int) % n
    i1 = (i0 + 1) % n
    wt = t - np.floor(t)
    j1 = np.clip(np.searchsorted(ELL, e), 1, len(ELL) - 1)
    j0 = j1 - 1
    we = np.clip((e - ELL[j0]) / (ELL[j1] - ELL[j0]), 0, 1)
    return ((1 - wt) * (1 - we) * table[i0, j0] + wt * (1 - we) * table[i1, j0]
            + (1 - wt) * we * table[i0, j1] + wt * we * table[i1, j1])
