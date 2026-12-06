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

import math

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


HUE_TOL = 1e-10      # degrees


def _cam16_hue(xyz):
    """CAM16's own hue angle (degrees) of XYZ colours."""
    rgb_a = _compress(_D_RGB * (100 * np.asarray(xyz, float) @ _M16.T))
    a = rgb_a[..., 0] - 12 * rgb_a[..., 1] / 11 + rgb_a[..., 2] / 11
    b = (rgb_a[..., 0] + rgb_a[..., 1] - 2 * rgb_a[..., 2]) / 9
    return np.degrees(np.arctan2(b, a)) % 360


# Where the search starts: CAM16 hue minus OKLab hue, and the slope of OKLab hue against CAM16 hue, at OKLab hues
# 0°, 1°, …, 360°, for a middling lightness and colourfulness. Both change little with lightness and
# colourfulness, so the search starts within about a degree. Filled at import, below.
_START = np.zeros(361)
_START_SLOPE = np.ones(361)


# ---- a single colour in plain Python: the same formulas without NumPy's overhead on arrays of one element
_T_FACTOR = float((1.64 - 0.29 ** _N) ** 0.73)
_F_L4 = float(_F_L ** 0.25)
_CZ = float(_C * _Z)
_DR, _DG, _DB = (float(x) for x in _D_RGB)
_MI = [[float(x) for x in row] for row in _M16_INV]
_O1 = [[float(x) for x in row] for row in _OK_M1]
_O2 = [[float(x) for x in row] for row in _OK_M2]
_AW, _NBB, _NCB = float(_A_W), float(_N_BB), float(_N_CB)


def _spow1(x, p):
    return math.copysign(abs(x) ** p, x)


def _decompress1(x):
    y = x - 0.1
    if y == 0:
        return 0.0
    return (1.0 if y > 0 else -1.0) * 100 / _F_L * _spow1(27.13 * abs(y) / (400 - abs(y)), 1 / 0.42)


def _xyz1(t, p2, h):
    """The CAM16 inverse for one colour from its hue-independent parts (t, p2) and CAM16 hue h (degrees)."""
    a = b = 0.0
    if t != 0:
        hr = math.radians(h)
        p1 = (50000 / 13) * _N_C * _NCB * ((math.cos(2 + hr) + 3.8) / 4) / t
        p3 = 21 / 20
        s, co = math.sin(hr), math.cos(hr)
        n = p2 * (2 + p3) * (460 / 1403)
        if abs(s) >= abs(co):
            b = n / (p1 / s + (2 + p3) * (220 / 1403) * (co / s) - 27 / 1403 + p3 * (6300 / 1403))
            a = b * co / s
        else:
            a = n / (p1 / co + (2 + p3) * (220 / 1403) - (27 / 1403 - p3 * (6300 / 1403)) * (s / co))
            b = a * s / co
    r = _decompress1((460 * p2 + 451 * a + 288 * b) / 1403) / _DR
    g = _decompress1((460 * p2 - 891 * a - 261 * b) / 1403) / _DG
    bl = _decompress1((460 * p2 - 220 * a - 6300 * b) / 1403) / _DB
    return tuple((m[0] * r + m[1] * g + m[2] * bl) / 100 for m in _MI)


def _oklab_hue1(x, y, z):
    l, m, s = (_spow1(o[0] * x + o[1] * y + o[2] * z, 1 / 3) for o in _O1)
    return math.degrees(math.atan2(_O2[2][0] * l + _O2[2][1] * m + _O2[2][2] * s,
                                   _O2[1][0] * l + _O2[1][1] * m + _O2[1][2] * s)) % 360


def _wrap1(d):
    return (d + 180) % 360 - 180


def _solve1(l, c, theta, hJ, slope, iters, tol):
    """_solve for one colour, in plain Python."""
    if c <= 1e-9:
        c, hJ = 0.0, theta
    t = _spow1(c / _F_L4 / (math.sqrt(max(l, 1e-16) / 100) * _T_FACTOR), 1 / 0.9)
    p2 = _AW * _spow1(l / 100, 1 / _CZ) / _NBB + 0.305
    xyz = _xyz1(t, p2, hJ)
    if c > 0:
        prev_h = prev_err = 0.0
        for i in range(iters):
            err = _wrap1(_oklab_hue1(*xyz) - theta)
            if not abs(err) >= tol:                # NaN counts as done: no real colour there
                break
            if i > 0:
                dh = _wrap1(hJ - prev_h)
                s = (err - prev_err) / dh if dh != 0 else 0.0
                if 0.05 < s < 20:
                    slope = s
            prev_h, prev_err = hJ, err
            hJ = (hJ - min(max(err / slope, -60), 60)) % 360
            xyz = _xyz1(t, p2, hJ)
    if l < 0 and c > 0:
        xyz = (math.nan,) * 3
    return xyz, hJ, slope


def _solve(l, c, theta, hJ=None, slope=None, iters: int = 40, tol: float = HUE_TOL):
    """Flat arrays (l, c, OKLab hue theta) -> (XYZ, CAM16 hue, slope). CAM16's own hue is solved for so that the
    colour has OKLab hue theta, by the secant method: each step inverts CAM16 once and learns the slope of OKLab
    hue against CAM16 hue from the step before. It starts from hJ and slope if given (a nearby solution), else
    from the start table."""
    theta = theta % 360
    if hJ is None:
        k = np.floor(theta).astype(int)
        f = theta - k
        hJ = (theta + _START[k] + f * (_START[k + 1] - _START[k])) % 360
        slope = _START_SLOPE[k] + f * (_START_SLOPE[k + 1] - _START_SLOPE[k])
    hJ, slope = np.array(hJ, float), np.array(slope, float)
    if theta.size == 1:
        try:
            xyz, h1, s1 = _solve1(float(l[0]), float(c[0]), float(theta[0]), float(hJ[0]), float(slope[0]), iters, tol)
        except (OverflowError, ValueError, ZeroDivisionError):
            xyz, h1, s1 = (math.nan,) * 3, float(hJ[0]), float(slope[0])
        return np.array([xyz]), np.array([h1]), np.array([s1])
    grey = c <= 1e-9
    hJ[grey] = theta[grey]
    prev_h, prev_err = np.zeros_like(hJ), np.zeros_like(hJ)
    active = ~grey
    for i in range(iters):
        if not active.any():
            break
        a = np.where(active)[0]
        err = _wrap(_oklab_hue(_cam16_inverse(l[a], c[a], hJ[a])) - theta[a])
        done = ~(np.abs(err) >= tol)                # NaN counts as done: no real colour there
        if i > 0:
            dh = _wrap(hJ[a] - prev_h[a])
            with np.errstate(divide="ignore", invalid="ignore"):
                s = np.where(dh != 0, (err - prev_err[a]) / dh, 0.0)
            slope[a] = np.where((s > 0.05) & (s < 20), s, slope[a])
        prev_h[a], prev_err[a] = hJ[a], err
        step = np.clip(err / slope[a], -60, 60)
        hJ[a] = np.where(done, hJ[a], (hJ[a] - step) % 360)
        active[a[done]] = False
    xyz = _cam16_inverse(l, np.where(grey, 0.0, c), hJ)
    xyz[(l < 0) & ~grey] = np.nan
    return xyz, hJ, slope


def to_xyz(l, c, h):
    """(l, c, h) -> XYZ (white Y = 1). Coordinates no real colour has give NaN or a colour outside every gamut.

    CAM16's own hue angle is solved for (secant method) so that the colour has OKLab hue h. Where the search ends
    1° or more from h, at c of 0.5 or more, no real colour has these coordinates, and it returns NaN."""
    l, c, h = np.broadcast_arrays(*(np.asarray(x, float) for x in (l, c, h)))
    shape = l.shape
    c, h = c.ravel(), h.ravel()
    xyz = _solve(l.ravel(), c, h)[0]
    xyz[(c >= 0.5) & ~(np.abs(_wrap(_oklab_hue(xyz) - h % 360)) < 1)] = np.nan
    return xyz.reshape(shape + (3,))


def _fill_start():
    hues = np.arange(361.0)
    xyz = _solve(np.full(361, 50.0), np.full(361, 30.0), hues)[0]   # still a cold start: the table is zero
    _START[:] = _wrap(_cam16_hue(xyz) - hues)
    d = 1 + np.gradient(_START, hues)
    _START_SLOPE[:] = np.where(d > 0.05, 1 / np.maximum(d, 0.05), 1.0)


_fill_start()


def from_linear(rgb):
    """Linear-light sRGB (0–1) -> (l, c, h)."""
    return from_xyz(np.asarray(rgb, float) @ RGB_TO_XYZ.T)


def to_linear(l, c, h):
    """(l, c, h) -> linear-light sRGB, unclipped: values outside 0–1 lie outside sRGB. NaN as to_xyz()."""
    return to_xyz(l, c, h) @ XYZ_TO_RGB.T
