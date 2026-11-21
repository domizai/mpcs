"""aLCh26: the device-independent base space of mHSL ("appearance LCh", version 2026).

Coordinates of a colour, at one reference viewing condition (D65 white at 100 cd/m², adapting luminance
20 cd/m², background Y_b 20, average surround, complete adaptation):

    l   lightness: CAM16 J, 0 (black) to 100 (white); no Helmholtz–Kohlrausch correction
    c   colourfulness: CAM16 M, 0 for greys
    h   hue: the OKLab hue angle in degrees, 0–360

All functions take NumPy arrays of any shape (the last axis of length 3 for XYZ and RGB) and work element by
element. XYZ is relative to the white, with Y = 1 for white. See colour-space.md for the definition.
"""
from __future__ import annotations

import numpy as np

__all__ = ["from_xyz", "to_xyz", "from_linear", "to_linear", "WHITE"]

WHITE = np.array([0.95047, 1.0, 1.08883])          # D65, Y = 1

_M16 = np.array([[0.401288, 0.650173, -0.051461],  # CAT16 (Li et al. 2017)
                 [-0.250268, 1.204414, 0.045854],
                 [-0.002079, 0.048952, 0.953127]])
_M16_INV = np.linalg.inv(_M16)
RGB_TO_XYZ = np.array([[0.4124, 0.3576, 0.1805],   # sRGB (IEC 61966-2-1), linear light
                       [0.2126, 0.7152, 0.0722],
                       [0.0193, 0.1192, 0.9505]])
XYZ_TO_RGB = np.linalg.inv(RGB_TO_XYZ)               # exact inverse, so that round trips are exact
_OK_M1 = np.array([[0.8189330101, 0.3618667424, -0.1288597137],   # OKLab (Ottosson 2020), XYZ -> LMS
                   [0.0329845436, 0.9293118715, 0.0361456387],
                   [0.0482003018, 0.2643662691, 0.6338517070]])
_OK_M2 = np.array([[0.2104542553, 0.7936177850, -0.0040720468],   # LMS' -> Lab
                   [1.9779984951, -2.4285922050, 0.4505937099],
                   [0.0259040371, 0.7827717662, -0.8086757660]])

# viewing condition
_L_A, _Y_B, _C, _N_C = 20.0, 20.0, 0.69, 1.0       # average surround: F = 1, c = 0.69, N_c = 1
_k = 1 / (5 * _L_A + 1)
_F_L = 0.2 * _k ** 4 * (5 * _L_A) + 0.1 * (1 - _k ** 4) ** 2 * (5 * _L_A) ** (1 / 3)
_N = _Y_B / (100 * WHITE[1])
_N_BB = _N_CB = 0.725 * (1 / _N) ** 0.2
_Z = 1.48 + np.sqrt(_N)
_RGB_W = _M16 @ (100 * WHITE)
_D_RGB = 100 * WHITE[1] / _RGB_W                   # complete adaptation, D = 1


def _spow(x, p):
    return np.sign(x) * np.abs(x) ** p


def _compress(rgb):
    f = _spow(_F_L * np.abs(rgb) / 100, 0.42)
    return 400 * np.sign(rgb) * f / (27.13 + f) + 0.1


def _decompress(rgb_a):
    x = rgb_a - 0.1
    return np.sign(x) * 100 / _F_L * _spow(27.13 * np.abs(x) / (400 - np.abs(x)), 1 / 0.42)


def _achromatic(rgb_a):
    return (2 * rgb_a[..., 0] + rgb_a[..., 1] + rgb_a[..., 2] / 20 - 0.305) * _N_BB


_A_W = _achromatic(_compress(_D_RGB * _RGB_W))


def _cam16(xyz):
    """XYZ (white Y = 1) -> CAM16 J and M."""
    rgb_a = _compress(_D_RGB * (100 * np.asarray(xyz, float) @ _M16.T))
    a = rgb_a[..., 0] - 12 * rgb_a[..., 1] / 11 + rgb_a[..., 2] / 11
    b = (rgb_a[..., 0] + rgb_a[..., 1] - 2 * rgb_a[..., 2]) / 9
    h = np.degrees(np.arctan2(b, a)) % 360
    e_t = (np.cos(2 + np.radians(h)) + 3.8) / 4
    with np.errstate(divide="ignore", invalid="ignore"):
        J = 100 * _spow(_achromatic(rgb_a) / _A_W, _C * _Z)
        den = rgb_a[..., 0] + rgb_a[..., 1] + 21 * rgb_a[..., 2] / 20
        t = np.where(den != 0, (50000 / 13) * _N_C * _N_CB * e_t * np.hypot(a, b) / np.where(den != 0, den, 1), 0)
    C = _spow(t, 0.9) * _spow(J / 100, 0.5) * (1.64 - 0.29 ** _N) ** 0.73
    return J, C * _F_L ** 0.25


def _cam16_inverse(J, M, h):
    """CAM16 J, M and hue angle h (degrees) -> XYZ (white Y = 1)."""
    J, M, h = np.broadcast_arrays(*(np.asarray(x, float) for x in (J, M, h)))
    C = M / _F_L ** 0.25
    with np.errstate(divide="ignore", invalid="ignore"):
        t = _spow(C / (np.sqrt(np.maximum(J, 1e-16) / 100) * (1.64 - 0.29 ** _N) ** 0.73), 1 / 0.9)
        e_t = (np.cos(2 + np.radians(h)) + 3.8) / 4
        A = _A_W * _spow(J / 100, 1 / (_C * _Z))
        p1 = np.where(t != 0, (50000 / 13) * _N_C * _N_CB * e_t / np.where(t != 0, t, 1), np.inf)
        p2 = A / _N_BB + 0.305
        p3 = 21 / 20
        hr = np.radians(h)
        s, co = np.sin(hr), np.cos(hr)
        n = p2 * (2 + p3) * (460 / 1403)
        b_s = n / (p1 / s + (2 + p3) * (220 / 1403) * (co / s) - 27 / 1403 + p3 * (6300 / 1403))
        a_c = n / (p1 / co + (2 + p3) * (220 / 1403) - (27 / 1403 - p3 * (6300 / 1403)) * (s / co))
        use_sin = np.abs(s) >= np.abs(co)
        a = np.where(use_sin, b_s * co / s, a_c)
        b = np.where(use_sin, b_s, a_c * s / co)
    a = np.where(t == 0, 0.0, a)
    b = np.where(t == 0, 0.0, b)
    rgb_a = np.stack([460 * p2 + 451 * a + 288 * b, 460 * p2 - 891 * a - 261 * b,
                      460 * p2 - 220 * a - 6300 * b], -1) / 1403
    return (_decompress(rgb_a) / _D_RGB) @ _M16_INV.T / 100


def _oklab_hue(xyz):
    lab = _spow(np.asarray(xyz, float) @ _OK_M1.T, 1 / 3) @ _OK_M2.T
    return np.degrees(np.arctan2(lab[..., 2], lab[..., 1])) % 360


def _wrap(d):
    return (d + 180) % 360 - 180


def from_xyz(xyz):
    """XYZ (white Y = 1) -> (l, c, h) arrays."""
    J, M = _cam16(xyz)
    return J, M, _oklab_hue(xyz)


def to_xyz(l, c, h, iters: int = 30, tol: float = 1e-7):
    """(l, c, h) -> XYZ (white Y = 1). NaN where no real colour has these coordinates.

    CAM16's own hue angle is solved for (Newton's method) so that the colour has OKLab hue h."""
    l, c, h = np.broadcast_arrays(*(np.asarray(x, float) for x in (l, c, h)))
    shape = l.shape
    l, c, theta = l.ravel(), c.ravel(), h.ravel() % 360
    hJ = theta.copy()
    grey = c <= 1e-9
    active = ~grey
    for _ in range(iters):
        if not active.any():
            break
        a = np.where(active)[0]
        t0 = _oklab_hue(_cam16_inverse(l[a], c[a], hJ[a]))
        err = _wrap(t0 - theta[a])
        done = np.abs(err) < tol
        slope = _wrap(_oklab_hue(_cam16_inverse(l[a], c[a], hJ[a] + 0.25)) - t0) / 0.25
        slope = np.where(np.isfinite(slope) & (slope > 0.05), slope, 1.0)
        hJ[a] = np.where(done, hJ[a], (hJ[a] - np.clip(err / slope, -60, 60)) % 360)
        active[a[done]] = False
    xyz = _cam16_inverse(l, np.where(grey, 0.0, c), hJ)
    xyz[(l < 0) & ~grey] = np.nan
    return xyz.reshape(shape + (3,))


def from_linear(rgb):
    """Linear-light sRGB (0–1) -> (l, c, h)."""
    return from_xyz(np.asarray(rgb, float) @ RGB_TO_XYZ.T)


def to_linear(l, c, h):
    """(l, c, h) -> linear-light sRGB, unclipped: values outside 0–1 lie outside sRGB."""
    return to_xyz(l, c, h) @ XYZ_TO_RGB.T
