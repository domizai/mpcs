# M4-3: lightness with the Helmholtz–Kohlrausch effect

17 November 2026; decision adopted the same day. Brief v2, section 4: the picker's lightness L should include the Helmholtz–Kohlrausch effect, so that colours at the same L look equally light. The published model (Hellwig, Stolitzka & Fairchild 2022) builds on the revised CAM16, which M4-1 did not accept as the base. This step checks how to obtain it on the original CAM16.

## The published model

    J_HK = J + f(h) · C^0.587,   f(h) = −0.160 cos h + 0.132 cos 2h − 0.405 sin h + 0.080 sin 2h + 0.792

J, C and h are lightness, chroma and hue angle of the revised CAM16 (coefficients from colour-science's implementation, `hue_angle_dependency_Hellwig2022`).

## Data

Loader: `research/src/mpcs_research/loaders/hk.py`. Each record pairs a chromatic test colour with the achromatic colour observers matched to it.

| Set | Matches | Conditions | White luminance |
|---|---|---|---|
| Fairchild & Pirrotta 1991 | 36 Munsell papers, lightness, 11 observers | illuminant C, 2° | assumed 100 cd/m² |
| Wyszecki 1967 | 43 ceramic tiles against grey tiles, 76 observers | illuminant C | assumed 100 cd/m² |
| Sanders & Wyszecki 1964 | 95 stimuli at 20 cd/m², brightness, 20 observers | 10° field, CIE 1964 chromaticities, white surround | assumed 100 cd/m² |
| Zhang et al. 2023 | 30 saturated laser-display stimuli, brightness, 16 observers | display, D65 assumed | assumed 250 cd/m² |

Notes:
- **Assumptions:** the white luminances are assumed, and Sanders & Wyszecki use 10° chromaticities in a 2° model. Only 9 of Zhang's 30 stimuli lie inside sRGB.
- **Overlap with the model's own data:** the paper reports fitting on newer data sets and testing on older ones, but which of these four were used is not verified here. So some of these sets may not be independent of the published model.

## Step 1: descriptive check (17 November 2026)

Script: `research/experiments/m4/hk_check.py`; output in `research/results/m4/hk_check.txt`. Nothing fitted.

**Error measure:** J_pred(test) − J(matching grey), in CAM16 lightness units; 0 is perfect.

**Variants:**
- **V0:** CAM16 J, no correction.
- **V1:** the published formula applied to the original CAM16's J, C and h.
- **V2:** the revised model's own J_HK, with the grey also in that model.
- **V3:** CAM16 J plus the revised model's increment (J_HK − J).

| Set | V0 bias / RMS | V1 | V2 | V3 | Rank correlation of predicted and observed effect (V1) |
|---|---|---|---|---|---|
| Fairchild & Pirrotta | −4.43 / 6.85 | **+1.14 / 4.17** | −1.35 / 4.35 | −0.40 / 4.23 | 0.56 |
| Wyszecki 1967 | −5.84 / 6.28 | **−0.33 / 1.58** | −2.00 / 2.41 | −1.74 / 2.20 | 0.84 |
| Sanders & Wyszecki | −4.80 / 5.51 | +1.54 / 2.28 | −1.04 / 1.74 | **−0.08 / 1.38** | 0.91 |
| Zhang 2023 | −26.8 / 28.6 | **−15.3 / 17.2** | −18.5 / 20.2 | −17.5 / 19.3 | 0.68 |

**Reading:**
- **Without a correction, CAM16 lightness underestimates chromatic colours systematically,** by 4.4–5.8 units on the three classic sets. That is the Helmholtz–Kohlrausch effect, and it is large enough to see in a picker.
- **Every variant removes most of it.** RMS falls to 1.4–4.4, and the predicted effect follows the observed one (rank correlation 0.5–0.9).
- **V1, the published formula on the original CAM16, is as good as the alternatives:** best on both object-colour sets, slightly over-predicting on Sanders & Wyszecki. The differences between V1–V3 are small next to the gain over V0.
- **Zhang's very saturated laser colours are underestimated by every variant** (by 15–18 units). Most lie outside sRGB, and the white is assumed. This set says little about a sRGB picker.

**Reach.** With V1 on the original CAM16 at the reference viewing condition, white has 102.2 and the lightest sRGB colour 103.0, a near-white cyan; 0.01 % of sRGB lies above white. Saturated yellow comes out at 98.7 and cyan at 98.4. As assumed in brief v2, the correction costs essentially no reach.

## Decision (adopted 17 November 2026)

**The picker's lightness is ℓ = J + f(h) · C^0.587, the published formula on the original CAM16 (V1), unchanged. No refit.**

*Amended 20 November 2026 (M5-7):* below CAM16 J 30 the increment now fades out, and the whole increment is scaled by 0.87. RMS on these data: Fairchild & Pirrotta 4.17 → 4.30, Wyszecki 1967 1.58 → 1.75, Sanders & Wyszecki 2.28 → 1.56. See [M5-7](M5-7-hk-dark-fade.md).

Reasons:
- It removes most of the effect on all four sets.
- It is the simplest variant, and as good as the others.
- M4-2 showed that refits on these small, heterogeneous sets don't transfer, so there is no case for refitting.

**For transparency:** this choice among three existing variants was made after seeing the check above. No protocol was fixed beforehand, because nothing is fitted.

**Consequences for M4-4:**
- **The inverse:** for given ℓ, C and h, J = ℓ − f(h) · C^0.587, in closed form.
- **Normalisation:** L = 1 should be white, so ℓ is divided by white's value (102.2 at the reference condition). The 0.01 % of sRGB above that is clamped or left at S slightly beyond the box.
- **The hue inside f(h)** is CAM16's internal hue h, not the picker's OKLab hue. The formula was defined on CAM16 hue.
