"""RGB gamuts for mHSL: s = 1 lies on the edge of a gamut, sRGB by default.

    from mhsl.gamuts import srgb, p3
    mhsl.color(h=30, s=1, l=60, gamut=p3)

Each gamut holds its linear RGB to XYZ matrix and its gamut edge c_max(θ, ℓ), read from the package's data the first
time it's used. Every gamut uses the sRGB transfer curve. Display P3's table is made by js/tools/build-gamut.py.
"""
from __future__ import annotations

from importlib import resources

import numpy as np

from . import alch26

__all__ = ["Gamut", "srgb", "p3"]


class Gamut:
    """An RGB gamut: its name (the CSS colour space, e.g. 'srgb', 'display-p3'), its linear RGB to XYZ matrix and its
    gamut edge c_max(θ, ℓ) on a grid of OKLab hue θ and aLCh26 lightness ℓ."""

    __slots__ = ("name", "_file", "_matrix", "_split", "_loaded")

    def __init__(self, name: str, file: str, rgb_to_xyz=None, split=None):
        self.name = name
        self._file = file
        self._matrix = None if rgb_to_xyz is None else np.array(rgb_to_xyz, float)   # a copy, made read-only
        self._split = split
        self._loaded = None

    def _load(self):
        if self._loaded is None:
            with resources.files("mhsl").joinpath("data", self._file).open("rb") as f:
                d = np.load(f)
                theta, ell = np.asarray(d["theta"], float), np.asarray(d["ell"], float)
                cmax = np.asarray(d["cmax"], float)
                m = self._matrix if self._matrix is not None else np.asarray(d["rgb_to_xyz"], float)
                split = self._split if self._split is not None else tuple(float(x) for x in d["split"])
            for a in (theta, ell, cmax, m):
                a.setflags(write=False)
            inv = np.linalg.inv(m)                  # exact inverse, so that round trips are exact
            inv.setflags(write=False)
            self._loaded = (theta, ell, cmax, m, inv, split, float(theta[1] - theta[0]))
        return self._loaded

    @property
    def theta(self) -> np.ndarray:
        """OKLab hue angles of the table, in degrees."""
        return self._load()[0]

    @property
    def ell(self) -> np.ndarray:
        """aLCh26 lightnesses of the table."""
        return self._load()[1]

    @property
    def cmax(self) -> np.ndarray:
        """(θ, ℓ): the largest colourfulness inside the gamut."""
        return self._load()[2]

    @property
    def rgb_to_xyz(self) -> np.ndarray:
        """Linear RGB to CIE XYZ (white Y = 1)."""
        return self._load()[3]

    @property
    def xyz_to_rgb(self) -> np.ndarray:
        return self._load()[4]

    @property
    def split(self) -> tuple:
        """Where rays of constant hue and lightness leave the gamut and come back in: OKLab hue from, to, and
        lightness up to (none if the range is empty). There a colour just outside is fitted in by bisection."""
        return self._load()[5]

    @property
    def dth(self) -> float:
        """The hue step of the table, in degrees."""
        return self._load()[6]

    def __repr__(self):
        return f"Gamut({self.name!r})"


# sRGB with the matrix of the sRGB standard (IEC 61966-2-1); its table holds the split stretch near blue
srgb = Gamut("srgb", "gamut_srgb.npz", rgb_to_xyz=alch26.RGB_TO_XYZ, split=(263.5, 264.5, 31.0))
# Display P3, with the white of the sRGB matrix, so that greys are the same in both gamuts
p3 = Gamut("display-p3", "gamut_display-p3.npz")


def check(gamut) -> Gamut:
    """The gamut, sRGB if None; raises TypeError for anything else."""
    if gamut is None:
        return srgb
    if not isinstance(gamut, Gamut):
        raise TypeError(f"gamut must be a Gamut, such as mhsl.gamuts.p3, not {type(gamut).__name__}")
    return gamut
