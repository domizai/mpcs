"""mHSL (modulated HSL) is a perceptual colour space.

Other perceptual colour spaces decide for you whether colours stay inside the screen's gamut or stay
equally colourful. mHSL lets you choose, with three additional weights for hue, chroma and lightness.

https://github.com/domizai/mpcs
License: MIT

    import mhsl
    col = mhsl.color(h=238, s=1, l=50, weights=(1, 0, 0))
    col.hex, col.rgb, col.srgb, col.linear, col.alch
    col.replace(l=30)
    mhsl.from_srgb([1.0, 0.0, 1.0])

    from mhsl.gamuts import p3
    col = mhsl.color(h=30, s=1, l=60, gamut=p3)   # s = 1 on the edge of Display P3
    col.css, col.channels, col.in_srgb

For many colours at once, use mhsl.array; for the base space, mhsl.alch26; for gamuts, mhsl.gamuts.
"""
from . import alch26, array, gamuts
from .color import Alch, Color, Hsl, color, from_channels, from_css, from_hex, from_linear, from_rgb, from_srgb
from .gamuts import Gamut

__all__ = ["color", "from_srgb", "from_rgb", "from_hex", "from_linear", "from_css", "from_channels",
           "Color", "Hsl", "Alch", "Gamut", "array", "alch26", "gamuts"]
__version__ = "0.1.0"
