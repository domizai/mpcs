# M5-6: hue spacing and the role of the lightness weight

17 November 2026; decided the same day. Script: `research/experiments/m5/hue_spacing.py`; output `research/results/m5/hue_spacing.txt`, figure `figures/m5_hue_spacing.png`.

## Hue spacing

**What it means.** How H is distributed around the hue circle: which hue sits at H = 0.25, and whether equal steps in H look equal. Every option is one monotone map from OKLab hue to H, the same at every lightness and saturation, so lines of constant H stay lines of constant hue. Spacing costs no reach.

**The options:**

| Option | H steps are equal in… | Based on |
|---|---|---|
| (a) OKLab angle (current) | OKLab hue angle | OKLab's construction |
| (b) unique hues | red, yellow, green, blue at H = 0, ¼, ½, ¾; linear in angle between | Xiao et al. 2011, 185 observers |
| (c) Munsell hue | Munsell's 100 hues (40 hue pages), designed as equal-appearing steps | Munsell renotation, value 3–8, chroma ≥ 4 |
| (d) CAM16 angle | CAM16 hue angle: equal colour differences around the circle at constant colourfulness | CAM16-UCS |

**Results.** Each option is favoured by one measure by construction (in bold).

| Option | Munsell hue steps, CV of ΔH | Unique hues off from ¼ steps | Hue-corner circle at L = 0.6, CV of steps in CAM16-UCS |
|---|---|---|---|
| (a) OKLab angle | 0.40 | R −16°, Y −36°, G −47°, B −58° | 0.057 |
| (b) unique hues | 0.33 | **0** | 0.26 |
| (c) Munsell hue | **0.15** | R −11°, Y −29°, G −40°, B −27° | 0.39 |
| (d) CAM16 angle | 0.43 | R +13°, Y −8°, G −16°, B −27° | **0.013** |

In OKLab angle, Xiao's unique hues lie at red 13.7°, yellow 83.1°, green 162.1° and blue 240.7°.

**Reading:**
- **(c) and (d) disagree strongly.**
  - Munsell's hue steps come from observers judging equal-appearing hue differences directly. CAM16-UCS's come from a colour-difference model fitted mainly to small differences.
  - With Munsell spacing, equal H steps differ in colour difference by a CV of 0.39; with CAM16 spacing, Munsell's equal hue steps become uneven (CV 0.43).
  - E04 found the same tension for chroma: formulas fitted to colour differences don't reproduce Munsell's equal steps.
- **No data set independent of both** could decide between them. The choice is about which kind of evidence should define "equal hue steps".
- **(b) anchors the four unique hues** at memorable positions. The spacing between them is arbitrary (linear), and its circle is the second least even.
- **(a) is close to (d) on the circle** (CV 0.057), but places the unique hues furthest from equal spacing.

**Recommendation: (c) Munsell hue.**
- It is consistent with how the lightness slider is now defined: L follows L*, which descends from Munsell value, so that equal L steps look equal (M5-5).
- It is the only option based on direct judgements of equal hue steps.
- The price is less even colour differences along H. Option (d) is the alternative if equal colour difference matters more than equal appearance.

## The role of the lightness weight

**The open question (brief v2):** the lightness weight acts only by making room. The evenness across hue has strength 1 − w_L; it has no effect of its own.

**Proposal: keep the mechanism and name its meaning.** Lightness priority means "every lightness keeps its whole colour range": L is perceived lightness, and nothing else is sacrificed to it. That is HSLuv's and Okhsl's idea of a lightness-first picker, now with Helmholtz–Kohlrausch lightness and L*-spaced steps.
- **Hue spacing can't be its role,** because spacing costs nothing and needs no trade-off.
- **H–K strictness can't be its role either,** because the correction costs no reach in sRGB, so it is always on (M4-3).
- **A real alternative:** a third control, the lightness weight trading the L slider's colourfulness consistency against reach (as the chroma weight's plateau does). But it would compete with the chroma weight for the same effect, and it would take full reach away from the lightness corner, which the user wanted.

## Decisions (17 November 2026)

- **Hue spacing: (c) Munsell hue,** the user's choice.
  - H follows the 40 Munsell hue pages, linear in OKLab hue angle between them; H = 0 is 5R (OKLab 21.8°), and sRGB red lies at H = 0.026.
  - The knots are stored in `research/results/m5/hue_spacing_munsell.json`: 40 angles, written by `hue_spacing.py`. The picker reads them (`hue_spacing="munsell"`, the default) and round-trips H exactly (error 10⁻¹⁶). 144 tests pass.
- **The lightness weight:** the mechanism stays, with the meaning proposed above: lightness first, every lightness keeps its whole colour range. The user raised no objection.

*Amended 20 November 2026 (M5-8):* the weights now name the quantities being worked with. "Lightness first" (every lightness keeps its whole colour range) is now the chroma corner (0, 1, 0); the lightness weight keeps S comparable as L moves. See [M5-8](M5-8-weight-mapping.md).
