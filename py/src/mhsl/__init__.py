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

For many colours at once, use mhsl.array; for the base space, mhsl.alch26.
"""
from . import alch26, array
from .color import Alch, Color, Hsl, color, from_css, from_hex, from_linear, from_rgb, from_srgb

__all__ = ["color", "from_srgb", "from_rgb", "from_hex", "from_linear", "from_css",
           "Color", "Hsl", "Alch", "array", "alch26"]
__version__ = "0.1.0"
