// mHSL 0.1.0, chroma only
//
// mHSL with its weights fixed to (0, 1, 0), chroma only: s = 1 is the edge of sRGB. It has no table of the gamut. For
// each colour it works out the gamut edge at the nodes of the libraries' gamut table around it, by the procedure the
// table was made with, and reads them as the libraries read the table. In double precision it gives the values of
// js/mhsl-chroma.js, s to within 10⁻⁶. On the GPU, in single precision, it is as close as the floats allow (see
// glsl/README.md). Other weights and Display P3 need mhsl.glsl.
//
// https://github.com/domizai/mpcs
// License: MIT
//
// GLSL ES 3.00 (WebGL2). Paste it after #version and the precision line. It needs highp floats.
//
// Written in the shader dialect of color-space (https://github.com/colorjs/color-space, gl/index.js): scalar maths,
// no ternaries, no uniforms, loops of fixed length. The part between BEGIN CHUNK and END CHUNK is its chunk for mHSL.
// The four helpers above it are color-space's own, which its composer adds by itself. The functions below it are for
// use without color-space.
//
// Coordinates (mHSL), as vec3(h, s, l):
//   h  hue in degrees [0, 360), spaced by the Munsell hue circle (0 = Munsell 5R, 90 = 10Y, 180 = 5BG)
//   s  saturation [0, 1]: 0 is grey, 1 the most colourful sRGB colour at that hue and lightness
//   l  lightness [0, 100]: the CIE L* of the grey with the same CAM16 lightness
//
// Functions:
//   vec3 mhslToSrgb(vec3 hsl)      mHSL to gamma-encoded sRGB, 0–1. s and l are clamped, h wraps.
//   vec3 mhslFromSrgb(vec3 rgb)    gamma-encoded sRGB, 0–1, to mHSL. Greys come back with h 0 and s 0.
//   vec3 mhslToLinear(vec3 hsl)    mHSL to linear-light sRGB, 0–1 (the chunk's mhsl_lrgb)
//   vec3 mhslFromLinear(vec3 rgb)  linear-light sRGB, 0–1, to mHSL (the chunk's lrgb_mhsl)
//
// aLCh26: lightness l (CAM16 J), colourfulness c (CAM16 M), hue h (OKLab hue angle), at D65, 100 cd/m², adapting
// luminance 20 cd/m², background 20, average surround, complete adaptation. See colour-space.md in the repository.

// --- color-space's helpers (gl/util.js), the same functions. Leave them out where color-space composes the chunk.

float cbrt_(float x) {
	float a = abs(x);
	float y = pow(a, 1.0 / 3.0);
	y = y - (y * y * y - a) / (3.0 * y * y + 1.0e-30);
	return sign(x) * y;
}
float spow_(float x, float p) { return sign(x) * pow(abs(x), p); }
float atan2_(float y, float x) { return atan(y, x); }
float mod_(float x, float y) { return x - y * floor(x / y); }

// BEGIN CHUNK

// BEGIN GENERATED (glsl/tools/build-chroma.mjs, from js/mhsl-chroma.js; don't edit)
const float MHSL_DEG_ = 0.017453292519943295;
// linear sRGB to XYZ (white Y = 1), its exact inverse, and the rounded inverse with which the table was made
const float MHSL_R00_ = 0.4124;
const float MHSL_R01_ = 0.3576;
const float MHSL_R02_ = 0.1805;
const float MHSL_R10_ = 0.2126;
const float MHSL_R11_ = 0.7152;
const float MHSL_R12_ = 0.0722;
const float MHSL_R20_ = 0.0193;
const float MHSL_R21_ = 0.1192;
const float MHSL_R22_ = 0.9505;
const float MHSL_X00_ = 3.2406254773200533;
const float MHSL_X01_ = -1.5372079722103185;
const float MHSL_X02_ = -0.4986285986982477;
const float MHSL_X10_ = -0.9689307147293194;
const float MHSL_X11_ = 1.8757560608852413;
const float MHSL_X12_ = 0.04151752384295396;
const float MHSL_X20_ = 0.05571012044551061;
const float MHSL_X21_ = -0.2040210505984867;
const float MHSL_X22_ = 1.0569959422543882;
const float MHSL_T00_ = 3.2406;
const float MHSL_T01_ = -1.5372;
const float MHSL_T02_ = -0.4986;
const float MHSL_T10_ = -0.9689;
const float MHSL_T11_ = 1.8758;
const float MHSL_T12_ = 0.0415;
const float MHSL_T20_ = 0.0557;
const float MHSL_T21_ = -0.204;
const float MHSL_T22_ = 1.057;
// CAM16: M16, its inverse and the viewing condition of aLCh26
const float MHSL_M00_ = 0.401288;
const float MHSL_M01_ = 0.650173;
const float MHSL_M02_ = -0.051461;
const float MHSL_M10_ = -0.250268;
const float MHSL_M11_ = 1.204414;
const float MHSL_M12_ = 0.045854;
const float MHSL_M20_ = -0.002079;
const float MHSL_M21_ = 0.048952;
const float MHSL_M22_ = 0.953127;
const float MHSL_I00_ = 1.8620678550872327;
const float MHSL_I01_ = -1.0112546305316843;
const float MHSL_I02_ = 0.14918677544445175;
const float MHSL_I10_ = 0.3875265432361371;
const float MHSL_I11_ = 0.6214474419314753;
const float MHSL_I12_ = -0.00897398516761252;
const float MHSL_I20_ = -0.015841498849333856;
const float MHSL_I21_ = -0.03412293802851556;
const float MHSL_I22_ = 1.0499644368778493;
const float MHSL_DR_ = 1.0250597119338924;
const float MHSL_DG_ = 0.9837978481337839;
const float MHSL_DB_ = 0.9218550445387449;
const float MHSL_FL_ = 0.46415906663639567;  // F_L
const float MHSL_FL4_ = 0.8254042667465984;  // F_L^¼
const float MHSL_NBB_ = 1.0003040045593807;  // N_bb = N_cb
const float MHSL_CZ_ = 1.3297773808949709;  // c · z
const float MHSL_AW_ = 31.739314276507915;  // A_w
const float MHSL_TF_ = 0.8952178848134279;  // (1.64 − 0.29^n)^0.73
const float MHSL_ELL_WHITE_ = 100.0;  // aLCh26 lightness of white, where L = 100
// OKLab: XYZ to LMS, and the rows of LMS' (cube roots) to a and b
const float MHSL_O00_ = 0.8189330101;
const float MHSL_O01_ = 0.3618667424;
const float MHSL_O02_ = -0.1288597137;
const float MHSL_O10_ = 0.0329845436;
const float MHSL_O11_ = 0.9293118715;
const float MHSL_O12_ = 0.0361456387;
const float MHSL_O20_ = 0.0482003018;
const float MHSL_O21_ = 0.2643662691;
const float MHSL_O22_ = 0.633851707;
const float MHSL_Q10_ = 1.9779984951;
const float MHSL_Q11_ = -2.428592205;
const float MHSL_Q12_ = 0.4505937099;
const float MHSL_Q20_ = 0.0259040371;
const float MHSL_Q21_ = 0.7827717662;
const float MHSL_Q22_ = -0.808675766;
// The Munsell hue knots: OKLab hue (degrees) and H (0–1), sorted, unwrapped, one more at each end.
const float MHSL_KT_[42] = float[42](
	-5.981690026699312, 1.3646706074757664, 8.63361114737455, 15.0288120917322,
	21.787933549269113, 28.716275401970808, 37.767927518854144, 47.714133018575396,
	57.55466548154857, 66.97639702948068, 76.53179837568227, 85.56078241638458,
	94.45457276733896, 101.3310716521722, 107.37829462423717, 114.87533709310813,
	122.49442793529774, 133.9263631402693, 144.27856645967785, 157.58634979907376,
	166.2128748035302, 171.19404955419407, 176.1348335997777, 181.65917979141886,
	188.55097072098906, 194.61607638865885, 201.45867318844324, 207.9417699268645,
	215.9797965012102, 223.38437266802154, 230.25220683785025, 241.08700834212658,
	251.31163457557955, 273.7628937472415, 291.5815822388643, 305.32887323466156,
	314.9078419108945, 325.88018235263394, 334.65472290874555, 344.10268458832303,
	354.0183099733007, 361.3646706074758
);
const float MHSL_KH_[42] = float[42](
	0.8999999999999999, 0.925, 0.95, 0.975,
	1.0, 1.025, 1.05, 1.075,
	1.1, 1.125, 1.15, 1.175,
	1.2, 1.225, 1.25, 1.275,
	1.3, 1.325, 1.35, 1.375,
	1.4, 1.425, 1.45, 1.475,
	1.5, 1.525, 1.55, 1.575,
	1.6, 1.625, 1.65, 1.675,
	1.7, 1.725, 1.75, 1.775,
	1.8, 1.825, 1.85, 1.875,
	1.9, 1.925
);
// Where the hue solve starts: CAM16 hue minus OKLab hue, and the slope of OKLab hue against CAM16 hue, at
// OKLab hue 0°, 5°, …, 360°, for lightness 50 and colourfulness 30.
const float MHSL_START_[73] = float[73](
	1.2083542104815024, 0.5403532102186546, -0.12327595578790351, -0.7616285538597367,
	-1.3529999043519183, -1.8756322057896568, -2.3087830371160862, -2.634233508997113,
	-2.8382859079843, -2.9141138533314006, -2.863997148000635, -2.7005907858222145,
	-2.4462335539019477, -2.1297673385722646, -1.7814371130684776, -1.427520744438766,
	-1.0865218745750553, -0.7678970736196788, -0.4731195179737142, -0.19818562669047424,
	0.06339515048853173, 0.31782705978002923, 0.5688927987444004, 0.8166918985438087,
	1.05735675365122, 1.2837045501870534, 1.4866070683707449, 1.6567076513122174,
	1.7860640481552537, 1.8693798231901155, 1.9046614095975656, 1.8933168623491383,
	1.8398288596929433, 1.751171259227931, 1.636117324139832, 1.5045418500450296,
	1.3667740524406327, 1.233025207919809, 1.1128967571435169, 1.0149680064516815,
	0.9464634033607808, 0.9130034489996888, 0.9184471718857594, 0.9648350828983894,
	1.0524380494160823, 1.179909330309897, 1.344525410660708, 1.5424889202155327,
	1.769257123142097, 2.0198550426284783, 2.2891346361652722, 2.571950117370534,
	2.8632326026910278, 3.1579622153910805, 3.4510503811450235, 3.737157894384495,
	4.01048478957091, 4.264575746914943, 4.492188974804208, 4.685275729598288,
	4.83510973421528, 4.932588916991335, 4.9687061514785, 4.935154450635537,
	4.825002481539286, 4.633357362758716, 4.3579307263750025, 3.9994425775166746,
	3.561830085460315, 3.0522646724548395, 2.481009813118135, 1.8611667577208664,
	1.2083542104815024
);
const float MHSL_SLOPE_[73] = float[73](
	1.1533865446070266, 1.154485726147013, 1.1505942254432584, 1.141127027742862,
	1.1262382308643173, 1.1064551674605698, 1.0827021346412264, 1.0562942540724414,
	1.0288841304367597, 1.0023407216867115, 0.9785460020142153, 0.9591193237900354,
	0.9451227469370889, 0.9368425517794469, 0.9337436766331028, 0.9346330722590905,
	0.9379767361012877, 0.9422573613076494, 0.9462669425959461, 0.9492778231133528,
	0.9510852200228043, 0.9519433316325855, 0.9524280211976666, 0.9532615621413142,
	0.9551348366427658, 0.9585595674329551, 0.9637750208092873, 0.9707196143549002,
	0.9790616635701671, 0.988271046144084, 0.9977089199910725, 1.0067155693479073,
	1.0146835066993842, 1.0211102635816678, 1.0256305950549123, 1.0280306401182795,
	1.0282475329938594, 1.0263578803007807, 1.0225580728504675, 1.01713894922108,
	1.010457037136584, 1.0029044562397476, 0.9948795255072339, 0.9867600733018369,
	0.9788813059421634, 0.9715197764312059, 0.9648844868937606, 0.959115481604689,
	0.954289540948533, 0.9504318815571707, 0.9475322201307822, 0.9455632352336989,
	0.9444993719548882, 0.9443340343268855, 0.9450934275961668, 0.9468455781669782,
	0.9497033335734245, 0.9538204330550306, 0.9593800877250935, 0.9665759939750503,
	0.9755863962944306, 0.986542739339916, 0.9994955293605085, 1.0143810629314258,
	1.0309933794260395, 1.0489658535714037, 1.0677661018310527, 1.0867064098920958,
	1.1049700223439656, 1.1216518202420134, 1.1358105463995967, 1.1465290295436277,
	1.1525713128220685
);
// The six corners of sRGB (red, yellow, green, cyan, blue, magenta): OKLab hue, lightness, the lightness step
// of the table there, and how much colourfulness the table falls short of the corner by.
const float MHSL_CORNER_[24] = float[24](
	29.223194045468915, 46.17367576750257, 0.5, 0.24107786258073816,
	109.78280772663243, 94.71288230162452, 0.04999999999999716, 0.14464920978689122,
	142.51117284256134, 79.18869058117741, 0.5, 0.6618695168418043,
	194.80686888097276, 85.12265757731561, 0.5, 0.25069118689451386,
	264.0729338401259, 25.170925727073108, 0.5, 0.060003605686816286,
	328.3519636612751, 55.00148004317047, 0.5, 0.06881407694490349
);
// END GENERATED

float mhsl_wrap180_(float d) { return mod_(d + 180.0, 360.0) - 180.0; }

// --- aLCh26: CAM16 lightness and colourfulness, OKLab hue ------------------------------------------------------

float mhsl_compress_(float x) {
	float f = spow_(MHSL_FL_ * abs(x) / 100.0, 0.42);
	return 400.0 * sign(x) * f / (27.13 + f) + 0.1;
}

float mhsl_decompress_(float x) {
	float y = x - 0.1;
	return sign(y) * 100.0 / MHSL_FL_ * spow_(27.13 * abs(y) / (400.0 - abs(y)), 1.0 / 0.42);
}

// XYZ (white Y = 1) to CAM16 lightness J and colourfulness M
vec2 mhsl_jm_(float x, float y, float z) {
	float r = mhsl_compress_(MHSL_DR_ * 100.0 * (MHSL_M00_ * x + MHSL_M01_ * y + MHSL_M02_ * z));
	float g = mhsl_compress_(MHSL_DG_ * 100.0 * (MHSL_M10_ * x + MHSL_M11_ * y + MHSL_M12_ * z));
	float b = mhsl_compress_(MHSL_DB_ * 100.0 * (MHSL_M20_ * x + MHSL_M21_ * y + MHSL_M22_ * z));
	float a = r - 12.0 * g / 11.0 + b / 11.0;
	float bb = (r + g - 2.0 * b) / 9.0;
	float et = (cos(2.0 + atan2_(bb, a)) + 3.8) / 4.0;
	float j = 100.0 * spow_((2.0 * r + g + b / 20.0 - 0.305) * MHSL_NBB_ / MHSL_AW_, MHSL_CZ_);
	float den = r + g + 21.0 * b / 20.0;
	float t = 0.0;
	if (den != 0.0) { t = 50000.0 / 13.0 * MHSL_NBB_ * et * sqrt(a * a + bb * bb) / den; }
	return vec2(j, spow_(t, 0.9) * spow_(j / 100.0, 0.5) * MHSL_TF_ * MHSL_FL4_);
}

// XYZ (white Y = 1) to OKLab hue, in degrees
float mhsl_okhue_(float x, float y, float z) {
	float l = cbrt_(MHSL_O00_ * x + MHSL_O01_ * y + MHSL_O02_ * z);
	float m = cbrt_(MHSL_O10_ * x + MHSL_O11_ * y + MHSL_O12_ * z);
	float s = cbrt_(MHSL_O20_ * x + MHSL_O21_ * y + MHSL_O22_ * z);
	float a = MHSL_Q10_ * l + MHSL_Q11_ * m + MHSL_Q12_ * s;
	float b = MHSL_Q20_ * l + MHSL_Q21_ * m + MHSL_Q22_ * s;
	return mod_(atan2_(b, a) / MHSL_DEG_, 360.0);
}

// The parts of the CAM16 inverse that don't depend on hue, for lightness ell and colourfulness c
vec2 mhsl_pre_(float ell, float c) {
	float t = spow_(c / MHSL_FL4_ / (sqrt(max(ell, 1.0e-16) / 100.0) * MHSL_TF_), 1.0 / 0.9);
	return vec2(t, MHSL_AW_ * spow_(ell / 100.0, 1.0 / MHSL_CZ_) / MHSL_NBB_ + 0.305);
}

// The rest of the CAM16 inverse, at CAM16 hue h (degrees), into XYZ (white Y = 1)
vec3 mhsl_post_(vec2 pre, float h) {
	float a = 0.0;
	float b = 0.0;
	if (pre.x != 0.0) {
		float hr = h * MHSL_DEG_;
		float et = (cos(2.0 + hr) + 3.8) / 4.0;
		float p1 = 50000.0 / 13.0 * MHSL_NBB_ * et / pre.x;
		float p3 = 21.0 / 20.0;
		float sn = sin(hr);
		float co = cos(hr);
		float n = pre.y * (2.0 + p3) * (460.0 / 1403.0);
		if (abs(sn) >= abs(co)) {
			b = n / (p1 / sn + (2.0 + p3) * (220.0 / 1403.0) * (co / sn) - 27.0 / 1403.0 + p3 * (6300.0 / 1403.0));
			a = b * co / sn;
		} else {
			a = n / (p1 / co + (2.0 + p3) * (220.0 / 1403.0) - (27.0 / 1403.0 - p3 * (6300.0 / 1403.0)) * (sn / co));
			b = a * sn / co;
		}
	}
	float r = mhsl_decompress_((460.0 * pre.y + 451.0 * a + 288.0 * b) / 1403.0) / MHSL_DR_;
	float g = mhsl_decompress_((460.0 * pre.y - 891.0 * a - 261.0 * b) / 1403.0) / MHSL_DG_;
	float bl = mhsl_decompress_((460.0 * pre.y - 220.0 * a - 6300.0 * b) / 1403.0) / MHSL_DB_;
	return vec3(
		(MHSL_I00_ * r + MHSL_I01_ * g + MHSL_I02_ * bl) / 100.0,
		(MHSL_I10_ * r + MHSL_I11_ * g + MHSL_I12_ * bl) / 100.0,
		(MHSL_I20_ * r + MHSL_I21_ * g + MHSL_I22_ * bl) / 100.0);
}

// aLCh26 (ell, c, theta) into XYZ, and how far that colour lies inside sRGB. CAM16's own hue is solved for, by the
// secant method, so that the colour has OKLab hue theta, to within tol degrees. It starts at hJ0 with slope slope0,
// or from the table of starts if hJ0 is negative.
// Returns vec4(margin, CAM16 hue, slope, fit margin). The margin is negative outside sRGB, −1 where no real colour
// has these coordinates. With table, it is measured with the rounded matrix the libraries' gamut table was made
// with. The fit margin is also −1 if the colour, unless it is very weak, has lost its hue by 1° or more.
vec4 mhsl_solve_(float ell, float c, float theta, float hJ0, float slope0, float tol, float table) {
	float th = mod_(theta, 360.0);
	float m = c;
	if (c <= 1.0e-9) { m = 0.0; }
	vec2 pre = mhsl_pre_(ell, m);
	// In single precision, as on the GPU, the hue can't be found to tol. It stops at what the floats resolve:
	// 0.001° for colourful colours, less closely for weak ones, where a hue error moves the colour less.
	float tolf = tol;
	float one = th + 1.0;
	if (one + 1.0e-9 * one == one) { tolf = max(tol, max(1.0e-3, 0.05 / max(m, 1.0e-6))); }
	float hJ = th;
	float slope = 1.0;
	if (m > 0.0) {
		if (hJ0 >= 0.0) {
			hJ = hJ0;
			slope = slope0;
		} else {
			float k = min(floor(th / 5.0), 71.0);
			float f = th / 5.0 - k;
			int ik = int(k);
			hJ = mod_(th + MHSL_START_[ik] + f * (MHSL_START_[ik + 1] - MHSL_START_[ik]), 360.0);
			slope = MHSL_SLOPE_[ik] + f * (MHSL_SLOPE_[ik + 1] - MHSL_SLOPE_[ik]);
		}
	}
	vec3 xyz = vec3(0.0, 0.0, 0.0);
	float err = 0.0;
	float prevH = 0.0;
	float prevErr = 0.0;
	for (int i = 0; i < 40; i++) {
		xyz = mhsl_post_(pre, hJ);
		if (m == 0.0) { break; }
		err = mhsl_wrap180_(mhsl_okhue_(xyz.x, xyz.y, xyz.z) - th);
		if (!(abs(err) >= tolf)) { break; }  // also where err isn't a number: no real colour there
		// Where no colour this weak has exactly this hue (next to grey and white), or below what the floats
		// resolve, a step no longer halves the error
		if (i >= 2 && abs(err) > 0.5 * abs(prevErr) && abs(err) < 0.5 / max(m, 1.0e-6)) { break; }
		if (i > 0) {
			float dh = mhsl_wrap180_(hJ - prevH);
			float s = 0.0;
			if (dh != 0.0) { s = (err - prevErr) / dh; }
			if (s > 0.05 && s < 20.0) { slope = s; }
		}
		prevH = hJ;
		prevErr = err;
		hJ = mod_(hJ - clamp(err / slope, -60.0, 60.0), 360.0);
	}
	float x = xyz.x;
	float y = xyz.y;
	float z = xyz.z;
	float r = MHSL_X00_ * x + MHSL_X01_ * y + MHSL_X02_ * z;
	float g = MHSL_X10_ * x + MHSL_X11_ * y + MHSL_X12_ * z;
	float b = MHSL_X20_ * x + MHSL_X21_ * y + MHSL_X22_ * z;
	if (table > 0.5) {
		r = MHSL_T00_ * x + MHSL_T01_ * y + MHSL_T02_ * z;
		g = MHSL_T10_ * x + MHSL_T11_ * y + MHSL_T12_ * z;
		b = MHSL_T20_ * x + MHSL_T21_ * y + MHSL_T22_ * z;
	}
	// inside within the libraries' tolerance: every channel at least −0.001 times the brightest, at most 1.001
	float top = max(r, max(g, b));
	float gm = min(min(r, min(g, b)) + 1.0e-3 * max(top, 0.0), 1.0 + 1.0e-3 - top);
	if (!(gm >= 0.0) && !(gm < 0.0)) { gm = -1.0; }
	float gf = gm;
	if (gm >= 0.0 && m >= 0.5 && abs(err) >= 1.0) { gf = -1.0; }
	return vec4(gm, hJ, slope, gf);
}

// --- The gamut edge, as the libraries' gamut table was made -------------------------------------------------

// The largest colourfulness inside sRGB at lightness ell and OKLab hue theta, as the table was made: by bisection
// from 0 to 160. Where a ray leaves sRGB only once, false position (the Illinois variant) finds the same edge, to
// 10⁻⁶ of it, in far fewer steps. It starts from guess, a neighbouring node's edge, if guess is above 0, times
// 1 ± width, and widens to 0 and 160 where these don't bracket the edge. Where rays leave sRGB and come back in (OKLab
// hue 263.5–264.5°, up to lightness 31), it bisects from 0 to 160 as the table was made, since false position can
// land on the far stretch. One loop with one solve per step, so that the solve is compiled once.
// off0 and slope0 start the first hue solve: CAM16 hue minus OKLab hue at the neighbour, and its slope.
// Returns vec4(edge, CAM16 hue minus OKLab hue at the edge, slope, 0).
vec4 mhsl_edge_(float ell, float theta, float guess, float width, float off0, float slope0) {
	float t = mod_(theta, 360.0);
	float phase = 0.0;                  // 0 checks lo, 1 checks hi, 2 false position, 3 bisection
	float lo = 0.0;
	float hi = 160.0;
	float hLo = -1.0;                   // the hue solve to start the next one from, -1 for none
	float sLo = 1.0;
	if (guess > 0.0) {
		lo = (1.0 - width) * guess;
		hi = (1.0 + width) * guess;
		hLo = mod_(t + off0, 360.0);
		sLo = slope0;
	}
	if (t >= 263.5 && t <= 264.5 && ell <= 31.0) {
		phase = 3.0;
		lo = 0.0;
		hi = 160.0;
	}
	// to 10⁻⁶ of the edge, or in single precision, which resolves little finer, to 10⁻⁵
	float tol = 1.0e-6;
	float one = t + 1.0;
	if (one + 1.0e-9 * one == one) { tol = 1.0e-5; }
	float gLo = 0.0;
	float gHi = 0.0;
	float hiOut = 0.0;                  // 1 once hi is known to lie outside
	float kept = 0.0;                   // the end the last step kept: 1 lo, 2 hi
	float n = 0.0;
	for (int i = 0; i < 106; i++) {
		float c = 0.5 * (lo + hi);
		float h0 = hLo;
		float s0 = sLo;
		if (phase < 0.5) { c = lo; }
		if (phase > 0.5 && phase < 1.5) { c = hi; }
		if (phase > 1.5 && phase < 2.5) {
			if (!(hi - lo > tol * hi) || n >= 100.0) { break; }
			c = lo + (hi - lo) * gLo / (gLo - gHi);
			if (!(c > lo && c < hi)) { c = 0.5 * (lo + hi); }
			if (!(c > lo && c < hi)) { break; }    // floats can't narrow the bracket any further
		}
		if (phase > 2.5) {
			if (n >= 28.0 || !(c > lo && c < hi)) { break; }
		}
		vec4 r = mhsl_solve_(ell, c, t, h0, s0, 1.0e-6, 1.0);
		// Far outside, the margin is often huge, and false position would creep up from lo. Only its sign decides.
		float g = max(r.x, -1.0);
		if (r.x >= 0.0 && c > 1.0e-9) {
			hLo = r.y;
			sLo = r.z;
		}
		if (phase < 0.5) {
			if (r.x >= 0.0) {
				gLo = g;
				phase = 1.0;
				if (hiOut > 0.5) { phase = 2.0; }
			} else if (lo > 0.0) {
				hi = lo;                    // outside already: check the grey next
				gHi = g;
				hiOut = 1.0;
				lo = 0.0;
			} else {
				return vec4(0.0, 0.0, 1.0, 0.0);      // not even the grey fits
			}
		} else if (phase < 1.5) {
			if (r.x < 0.0) {
				gHi = g;
				phase = 2.0;
			} else if (hi < 160.0) {
				lo = hi;                    // inside still: search up to 160
				gLo = g;
				hi = 160.0;
			} else {
				return vec4(hi, mhsl_wrap180_(hLo - t), sLo, 0.0);
			}
		} else if (phase < 2.5) {
			n = n + 1.0;
			if (r.x >= 0.0) {
				lo = c;
				gLo = g;
				if (kept > 1.5) { gHi = gHi / 2.0; }
				kept = 2.0;
			} else {
				hi = c;
				gHi = g;
				if (kept > 0.5 && kept < 1.5) { gLo = gLo / 2.0; }
				kept = 1.0;
			}
		} else {
			n = n + 1.0;
			if (r.x >= 0.0) { lo = c; } else { hi = c; }
		}
	}
	float off = 0.0;
	if (hLo >= 0.0) { off = mhsl_wrap180_(hLo - t); }
	return vec4(lo, off, sLo, 0.0);
}

// The lightness of node j of the table: every 0.1 below 20, every 0.5 up to 90, every 0.05 above
float mhsl_ell_(float j) {
	if (j < 200.0) { return j / 10.0; }
	if (j < 340.0) { return (40.0 + (j - 200.0)) / 2.0; }
	return (1800.0 + (j - 340.0)) / 20.0;
}

// The last node below lightness e (or 0), as the libraries look it up
float mhsl_ell_index_(float e) {
	float j = 340.0 + floor((e - 90.0) * 20.0);
	if (e < 90.0) { j = 200.0 + floor((e - 20.0) * 2.0); }
	if (e < 20.0) { j = floor(e * 10.0); }
	j = clamp(j, 0.0, 539.0);
	if (j > 0.0 && mhsl_ell_(j) >= e) { j = j - 1.0; }
	if (j < 539.0 && mhsl_ell_(j + 1.0) < e) { j = j + 1.0; }
	return j;
}

// c₁ at OKLab hue theta and lightness ell: the table nodes around it, read as the libraries read the table. A node
// (hue every 0.25°, lightness as mhsl_ell_) holds the gamut edge, at least 10⁻⁶ where there is any colour, faded to 0
// over the last 0.5 of lightness below white. Each hue node takes the larger of itself and the next one, so that
// narrow peaks survive, and the four are read bilinearly. So six nodes, two rows of three, of which those without
// weight are skipped. The middle one of the lower row comes first, and each search starts from the last edge found.
float mhsl_c1_at_(float theta, float ell) {
	float t = mod_(theta, 360.0) / 0.25;
	float ft = floor(t);
	float i0 = mod_(ft, 1440.0);
	float wt = t - ft;
	float e = clamp(ell, 0.0, 100.0);
	float j0 = mhsl_ell_index_(e);
	float e0 = mhsl_ell_(j0);
	float we = clamp((e - e0) / (mhsl_ell_(j0 + 1.0) - e0), 0.0, 1.0);
	float n0 = 0.0;
	float n1 = 0.0;
	float n2 = 0.0;
	float n3 = 0.0;
	float n4 = 0.0;
	float n5 = 0.0;
	float guess = 0.0;
	float lastRow = 0.0;
	float off = 0.0;
	float slope = 1.0;
	for (int k = 0; k < 6; k++) {
		// the order 1, 0, 2, 4, 3, 5: (col, row) = (1, 0), (0, 0), (2, 0), (1, 1), (0, 1), (2, 1)
		float row = 0.0;
		if (k >= 3) { row = 1.0; }
		float col = 0.0;
		if (k == 0 || k == 3) { col = 1.0; }
		if (k == 2 || k == 5) { col = 2.0; }
		float wr = 1.0 - we;
		if (row > 0.5) { wr = we; }
		float used = 0.0;
		if (col < 1.5 && wt < 1.0) { used = 1.0; }
		if (col > 0.5 && wt > 0.0) { used = 1.0; }
		float j = j0 + row;
		float ej = mhsl_ell_(j);
		float x = clamp((100.0 - ej) / 0.5, 0.0, 1.0);
		if (wr > 0.0 && used > 0.5 && j > 0.5 && x > 0.0) {
			// neighbouring edges differ by less than 1 % along a row, as a rule, and by less than 2 % across rows
			float width = 0.012;
			if (row != lastRow) { width = 0.025; }
			vec4 edge = mhsl_edge_(ej, mod_(i0 + col, 1440.0) * 0.25, guess, width, off, slope);
			float v = 0.0;
			if (edge.x > 0.0) {
				v = max(edge.x, 1.0e-6) * x * x * (3.0 - 2.0 * x);
				guess = edge.x;
				lastRow = row;
				off = edge.y;
				slope = edge.z;
			}
			float slot = 3.0 * row + col;
			if (slot < 0.5) { n0 = v; }
			if (slot > 0.5 && slot < 1.5) { n1 = v; }
			if (slot > 1.5 && slot < 2.5) { n2 = v; }
			if (slot > 2.5 && slot < 3.5) { n3 = v; }
			if (slot > 3.5 && slot < 4.5) { n4 = v; }
			if (slot > 4.5) { n5 = v; }
		}
	}
	float a0 = max(n0, n1);
	float a1 = max(n1, n2);
	float b0 = max(n3, n4);
	float b1 = max(n4, n5);
	return (1.0 - wt) * (1.0 - we) * a0 + wt * (1.0 - we) * a1 + (1.0 - wt) * we * b0 + wt * we * b1;
}

// c₁(θ, ℓ), the colourfulness at s = 1, with the six corners of sRGB made exact as in the libraries: within one table
// cell of a corner, a tent adds what the table falls short of the corner by
float mhsl_c1_(float theta, float ell) {
	float c1 = mhsl_c1_at_(theta, ell);
	float tent = 0.0;
	float add = 0.0;
	for (int i = 0; i < 6; i++) {
		float u = abs(mhsl_wrap180_(theta - MHSL_CORNER_[4 * i])) / 0.25;
		float v = abs(ell - MHSL_CORNER_[4 * i + 1]) / MHSL_CORNER_[4 * i + 2];
		if (u < 1.0 && v < 1.0) {
			float w = (1.0 - u) * (1.0 - v);
			tent = tent + w;
			add = add + w * MHSL_CORNER_[4 * i + 3];
		}
	}
	if (tent == 0.0) { return c1; }
	float ratio = c1 / max(c1, 1.0e-9);
	float touch = clamp((ratio - 0.98) / 0.02, 0.0, 1.0);
	return c1 + touch * ratio * add;
}

// --- mHSL axes ------------------------------------------------------------------------------------------------

float mhsl_knot_(float i, float inverse) {
	int k = int(i);
	if (inverse > 0.5) { return MHSL_KH_[k]; }
	return MHSL_KT_[k];
}

// Piecewise linear between the Munsell hue knots: OKLab hue to H, or with inverse H to OKLab hue
float mhsl_knots_(float x, float inverse) {
	float other = 1.0 - inverse;
	if (x <= mhsl_knot_(0.0, inverse)) { return mhsl_knot_(0.0, other); }
	if (x >= mhsl_knot_(41.0, inverse)) { return mhsl_knot_(41.0, other); }
	float lo = 0.0;
	float hi = 41.0;
	for (int k = 0; k < 6; k++) {
		if (hi - lo > 1.0) {
			float mid = floor((lo + hi) / 2.0);
			if (mhsl_knot_(mid, inverse) <= x) { lo = mid; } else { hi = mid; }
		}
	}
	float x0 = mhsl_knot_(lo, inverse);
	float y0 = mhsl_knot_(lo, other);
	return y0 + (mhsl_knot_(hi, other) - y0) * (x - x0) / (mhsl_knot_(hi, inverse) - x0);
}

// OKLab hue (degrees) to H (0–1)
float mhsl_hue_of_theta_(float theta) {
	float t = mod_(theta, 360.0);
	if (t < MHSL_KT_[1]) { t = t + 360.0; }
	return mod_(mhsl_knots_(t, 0.0), 1.0);
}

// H (0–1) to OKLab hue (degrees)
float mhsl_theta_of_hue_(float h) {
	float x = mod_(h, 1.0);
	if (x < MHSL_KH_[1]) { x = x + 1.0; }
	return mod_(mhsl_knots_(x, 1.0), 360.0);
}

// aLCh26 lightness of the grey with CIE L* = ls
float mhsl_grey_(float ls) {
	if (ls <= 0.0) { return 0.0; }
	float y = ls / 903.2963;
	if (ls > 8.0) { y = pow((ls + 16.0) / 116.0, 3.0); }
	vec2 jm = mhsl_jm_(0.95047 * y, y, 1.08883 * y);
	return jm.x;
}

// L (0–100) to aLCh26 lightness: between the greys at every 0.05 of L*, as the libraries' table of them
float mhsl_ell_of_l_(float l) {
	float x = clamp(l, 0.0, 100.0) * 20.0;
	float i = min(floor(x), 1999.0);
	float e0 = mhsl_grey_(i / 20.0);
	return e0 + (mhsl_grey_((i + 1.0) / 20.0) - e0) * (x - i);
}

// aLCh26 lightness to L (0–100), the inverse
float mhsl_l_of_ell_(float ell) {
	if (ell <= 0.0) { return 0.0; }
	if (ell >= MHSL_ELL_WHITE_) { return 100.0; }
	// the L* of the grey with this lightness finds the step of the table
	float ra = (MHSL_AW_ * spow_(ell / 100.0, 1.0 / MHSL_CZ_) / MHSL_NBB_ + 0.305) / 3.05;
	float y = mhsl_decompress_(ra) / 100.0;
	float ls = 903.2963 * y;
	if (y > 216.0 / 24389.0) { ls = 116.0 * cbrt_(y) - 16.0; }
	float i = clamp(floor(ls * 20.0), 0.0, 1999.0);
	float e0 = mhsl_grey_(i / 20.0);
	float e1 = mhsl_grey_((i + 1.0) / 20.0);
	if (ell < e0 && i > 0.0) {
		i = i - 1.0;
		e1 = e0;
		e0 = mhsl_grey_(i / 20.0);
	} else if (ell >= e1 && i < 1999.0) {
		i = i + 1.0;
		e0 = e1;
		e1 = mhsl_grey_((i + 1.0) / 20.0);
	}
	float l0 = i / 20.0;
	return l0 + ((i + 1.0) / 20.0 - l0) * (ell - e0) / (e1 - e0);
}

// --- mHSL -----------------------------------------------------------------------------------------------------

// A channel of the result: 0–1, and 0 where it isn't a number
float mhsl_fin01_(float x) {
	if (x >= 0.0 && x <= 1.0) { return x; }
	if (x > 1.0 && x < 3.0e38) { return 1.0; }
	return 0.0;
}

// Linear-light sRGB, 0–1, to mHSL vec3(h, s, l). Greys come back with h 0 and s 0. s is clamped to 1.
vec3 lrgb_mhsl(vec3 c) {
	float r = c.x;
	float g = c.y;
	float b = c.z;
	float x = MHSL_R00_ * r + MHSL_R01_ * g + MHSL_R02_ * b;
	float y = MHSL_R10_ * r + MHSL_R11_ * g + MHSL_R12_ * b;
	float z = MHSL_R20_ * r + MHSL_R21_ * g + MHSL_R22_ * b;
	vec2 jm = mhsl_jm_(x, y, z);
	float l = mhsl_l_of_ell_(jm.x);
	float range = max(r, max(g, b)) - min(r, min(g, b));
	if (jm.y < 1.0e-6 || range <= 1.0e-12 * max(max(abs(r), abs(g)), max(abs(b), 1.0))) { return vec3(0.0, 0.0, l); }
	float theta = mhsl_okhue_(x, y, z);
	float c1 = mhsl_c1_(theta, jm.x);
	float s = 1.0;
	if (c1 > 1.0e-9) { s = jm.y / c1; }
	return vec3(360.0 * mhsl_hue_of_theta_(theta), clamp(s, 0.0, 1.0), l);
}

// mHSL vec3(h, s, l) to linear-light sRGB, 0–1. s and l are clamped, h wraps.
// Usually the colour itself. For the rare points just outside sRGB (near black, next to the corners, and on the
// edge, which the table holds as found with a rounded matrix), the libraries lower the colourfulness at the same hue
// and lightness until the colour fits and keeps its hue: from just below it by false position (Illinois) to 10⁻⁹ of
// it, or else, and next to the blue primary, by bisection from 0. One loop with one solve per step.
vec3 mhsl_lrgb(vec3 c) {
	float ell = mhsl_ell_of_l_(clamp(c.z, 0.0, 100.0));
	float theta = mhsl_theta_of_hue_(c.x / 360.0);
	float cc = clamp(c.y, 0.0, 1.0) * mhsl_c1_(theta, ell);
	float split = 0.0;
	if (theta >= 263.5 && theta <= 264.5 && ell <= 31.0) { split = 1.0; }
	float phase = 0.0;                  // 0 the colour, 1 just below it, 2 false position, 3 bisection, 4 done
	float best = cc;                    // the colourfulness shown, and its CAM16 hue
	float hBest = theta;
	float f = 0.998;
	float lo = 0.0;
	float hi = cc;
	float gLo = -1.0;
	float gHi = 0.0;
	float hLo = -1.0;
	float sLo = 1.0;
	float hHi = -1.0;
	float sHi = 1.0;
	float kept = 0.0;
	float n = 0.0;
	float a = 0.0;                      // the bisection, as fractions of cc
	float b = 1.0;
	for (int i = 0; i < 64; i++) {
		if (phase > 3.5) { break; }
		float x = cc;
		float h0 = -1.0;
		float s0 = 1.0;
		if (phase > 0.5 && phase < 1.5) {
			x = f * cc;
			h0 = hHi;
			s0 = sHi;
		}
		if (phase > 1.5 && phase < 2.5) {
			if (!(hi - lo > 1.0e-9 * cc) || n >= 40.0) { break; }
			x = lo + (hi - lo) * gLo / (gLo - gHi);
			if (!(x > lo && x < hi)) { x = 0.5 * (lo + hi); }
			if (!(x > lo && x < hi)) { break; }    // floats can't narrow the bracket any further
			h0 = hLo;
			s0 = sLo;
		}
		if (phase > 2.5) {
			if (n >= 20.0) { break; }
			x = 0.5 * (a + b) * cc;
		}
		vec4 r = mhsl_solve_(ell, x, theta, h0, s0, 1.0e-10, 0.0);
		if (phase < 0.5) {
			hBest = r.y;
			if (r.x >= 0.0) {
				phase = 4.0;
			} else {
				gHi = r.w;
				hHi = r.y;
				sHi = r.z;
				phase = 1.0;
				if (split > 0.5) {
					phase = 3.0;
					best = 0.0;
					hBest = theta;
				}
			}
		} else if (phase < 1.5) {
			if (r.w >= 0.0) {
				lo = x;
				gLo = r.w;
				hLo = r.y;
				sLo = r.z;
				best = x;
				hBest = r.y;
				phase = 2.0;
			} else {
				hi = x;
				gHi = r.w;
				hHi = r.y;
				sHi = r.z;
				if (f > 0.99) {
					f = 0.98;
				} else {
					phase = 3.0;
					best = 0.0;
					hBest = theta;
				}
			}
		} else if (phase < 2.5) {
			n = n + 1.0;
			if (r.w >= 0.0) {
				lo = x;
				gLo = r.w;
				hLo = r.y;
				sLo = r.z;
				best = x;
				hBest = r.y;
				if (kept > 1.5) { gHi = gHi / 2.0; }
				kept = 2.0;
			} else {
				hi = x;
				gHi = r.w;
				if (kept > 0.5 && kept < 1.5) { gLo = gLo / 2.0; }
				kept = 1.0;
			}
		} else {
			n = n + 1.0;
			if (r.w >= 0.0) {
				best = x;
				hBest = r.y;
				a = 0.5 * (a + b);
			} else {
				b = 0.5 * (a + b);
			}
		}
	}
	float m = best;
	if (best <= 1.0e-9) {
		m = 0.0;
		hBest = theta;
	}
	vec3 xyz = mhsl_post_(mhsl_pre_(ell, m), hBest);
	return vec3(
		mhsl_fin01_(MHSL_X00_ * xyz.x + MHSL_X01_ * xyz.y + MHSL_X02_ * xyz.z),
		mhsl_fin01_(MHSL_X10_ * xyz.x + MHSL_X11_ * xyz.y + MHSL_X12_ * xyz.z),
		mhsl_fin01_(MHSL_X20_ * xyz.x + MHSL_X21_ * xyz.y + MHSL_X22_ * xyz.z));
}

// END CHUNK

// --- For use without color-space ------------------------------------------------------------------------------

float mhsl_decode_(float u) {
	if (u <= 12.92 * 0.0031308) { return u / 12.92; }
	return sign(u) * pow((abs(u) + 0.055) / 1.055, 2.4);
}

float mhsl_encode_(float u) {
	float v = clamp(u, 0.0, 1.0);
	if (v <= 0.0031308) { return 12.92 * v; }
	return 1.055 * pow(v, 1.0 / 2.4) - 0.055;
}

vec3 mhslToLinear(vec3 hsl) { return mhsl_lrgb(hsl); }
vec3 mhslFromLinear(vec3 rgb) { return lrgb_mhsl(rgb); }

vec3 mhslToSrgb(vec3 hsl) {
	vec3 c = mhsl_lrgb(hsl);
	return vec3(mhsl_encode_(c.x), mhsl_encode_(c.y), mhsl_encode_(c.z));
}

vec3 mhslFromSrgb(vec3 rgb) {
	return lrgb_mhsl(vec3(mhsl_decode_(rgb.x), mhsl_decode_(rgb.y), mhsl_decode_(rgb.z)));
}
