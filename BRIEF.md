# Project Brief: A New Perceptually Optimized Color Space

> **Version 1, replaced.** The current brief is [BRIEF-v2.md](BRIEF-v2.md), approved 16 November 2026. This version is kept for the record.

## 1. Vision and objective

Develop a new, device-independent, data-driven perceptual color space based on human color perception.

The goal is to investigate whether we can construct a color space whose geometry is derived from psychophysical measurements of human color perception, rather than from approximations or assumptions inherited from existing color spaces.

The color space should have three perceptual dimensions:

- Hue
- Chroma
- Lightness

It should also support three configurable preference weights that control the relative importance of these perceptual dimensions during color-space optimization.

The project should prioritize mathematical correctness, experimental validation and perceptual accuracy.

This is a research-driven engineering project. Do not prematurely commit to a particular mathematical representation or optimization method.

## 2. Fundamental design principles

### Perceptual-first, not RGB-first

The color space must not be mathematically defined by the boundaries of sRGB or any other RGB gamut.

Instead, develop a device-independent perceptual representation.

Use an appropriate colorimetric reference system, initially investigating CIE XYZ with a defined reference white and observer.

The perceptual color space should be able to represent colors outside individual display gamuts, subject to the distinction between physically realizable colors and device-reproducible colors.

### Device-independent architecture

Separate the following concepts:

1. Perceptual color representation.
2. Colorimetric reference and viewing conditions.
3. Output color spaces and device gamuts.
4. Gamut mapping and rendering policies.

Implement sRGB as the first output target, but do not make the perceptual model dependent on sRGB.

Design the architecture so that Display P3, Rec. 2020 and other output spaces can be added later.

### Human perception as the empirical foundation

The primary source of truth should be psychophysical measurements and published human-observer experiments.

Existing color spaces such as CIELAB, CIELUV, OKLab and Oklch may be used as comparison baselines, but must not be treated as unquestionable perceptual ground truth.

## 3. The three perceptual dimensions

The new color space should organize color around three perceptual dimensions.

### Hue

Represents perceived color identity.

Research objectives:
- Consistent perceived hue differences around the hue circle.
- Equal angular steps should ideally correspond to equal perceptual differences.
- Smooth hue transitions.
- Periodicity and continuity at the hue boundary.
- Minimal unwanted hue shifts when changing chroma or lightness.

### Chroma

Represents perceived colorfulness relative to a suitable reference.

Research objectives:
- Consistent perceived chroma differences.
- Meaningful behavior near neutral colors.
- Consistency across hue and lightness.
- A coordinate definition that is not confused with saturation.
- Support for colors outside individual device gamuts.

### Lightness

Represents perceived brightness relative to the viewing conditions and reference white.

Research objectives:
- Consistent perceived lightness differences.
- Stable neutral axis.
- Consistency across hue and chroma.
- Appropriate behavior near black and white.

These dimensions should be treated as interacting perceptual properties, not assumed to be completely independent.

## 4. Configurable perceptual preferences

The color space supports three user-configurable preference weights:

- Hue importance.
- Chroma importance.
- Lightness importance.

Represent them as:

    P = (hueWeight, chromaWeight, lightnessWeight)

The API accepts arbitrary finite real values, including negative values.

Internally, normalize them using minimum-shift normalization:

    minWeight = min(hueWeight, chromaWeight, lightnessWeight)

    h = hueWeight - minWeight
    c = chromaWeight - minWeight
    l = lightnessWeight - minWeight

    total = h + c + l

    wH = h / total
    wC = c / total
    wL = l / total

The resulting weights must:
- Be non-negative.
- Sum to one.
- Preserve the relative differences between the original input values.
- Set at least one weight to zero (unless all inputs are equal).

Examples:

    (1, 1, 1)     -> all equal       -> (1/3, 1/3, 1/3)
    (-1, 0, 1)    -> (0, 1, 2)       -> (0, 1/3, 2/3)
    (8, 1, 1)     -> (7, 0, 0)       -> (1, 0, 0)
    (2, 5, 3)     -> (0, 3, 1)       -> (0, 0.75, 0.25)
    (-2, 3, 5)    -> (0, 5, 7)       -> (0, 0.417, 0.583)
    (-5, -2, 5)   -> (0, 3, 10)      -> (0, 0.231, 0.769)

Input rules:
- Accept positive, zero and negative finite values.
- Reject NaN and infinite values.
- If all three values are equal, use equal weights `(1/3, 1/3, 1/3)` rather than attempting to divide by zero.
- Handle numerical precision carefully, especially for very large or very small input values.

The weights define relative priorities in the color-space optimization. They are not color coordinates.

For a given preference vector, the system defines a particular three-dimensional perceptual color-space configuration.

Conceptually:

    F(H, C, L; wH, wC, wL) -> XYZ

The three weights must influence the optimization in a mathematically meaningful way.

Do not simply multiply the output coordinates by the weights.

Investigate a weighted objective such as:

    Loss = wH * LossHue
         + wC * LossChroma
         + wL * LossLightness
         + regularization

Normalize individual losses appropriately so the weights represent meaningful relative priorities.

Structural requirements such as invertibility, smoothness and numerical stability must remain enforced regardless of preference weights.

## 5. Psychophysical datasets and research sources

Start by investigating the following dataset collections and original research.

### Primary starting point

**Color Perception Datasets**

https://github.com/Grkmyldz148/color-perception-datasets

This repository is an especially promising starting point. It provides a unified collection of psychophysical color-perception datasets, including:

- Just-noticeable-difference (JND) ellipses.
- Color-difference experiments.
- Hue-uniformity measurements.
- Color gamut boundaries.
- Corresponding-color experiments.
- Color naming.
- Lightness and brightness measurements.
- Observer and color-vision variation.

Explore its dataset catalog, schemas, raw sources, provenance, licensing and documented caveats.

Do not blindly combine all datasets. Determine which datasets are relevant to each optimization objective.

### Particularly interesting datasets

Investigate these first:

**MacAdam (1942) discrimination ellipses**
- Original chromaticity discrimination measurements.
- Useful for understanding local perceptual discrimination.
- Limited to two-dimensional chromaticity and one observer.

**Luo & Rigg (1986) discrimination ellipses**
- A larger compilation of chromaticity discrimination measurements.
- Useful for examining variation across color regions.

**Brown-MacAdam (1949) and Brown (1957) 3D discrimination ellipsoids**
- Important for investigating perceptual discrimination in three dimensions.

**Hong et al. (2025) JND ellipsoids**
- Modern observer-based discrimination measurements.
- Particularly interesting for learning spatially varying three-dimensional perceptual metrics.

**Hung & Berns (1995) constant-hue loci**
- Useful for evaluating perceived hue consistency.

**Ebner & Fairchild (1998) constant-hue surfaces**
- Additional experimental data for perceived hue behavior.

**Xiao et al. (2011) unique-hue loci**
- Useful for investigating perceptual hue organization.

**Pointer (1980) real surface-color gamut**
- Useful for understanding real-world surface-color boundaries.
- Not a complete boundary of all physically realizable colors.

**COMBVD**
- A collection of suprathreshold color-difference experiments.
- Useful for evaluating perceptual differences beyond JND thresholds.

### Additional sources

Investigate:
- CIE publications and datasets.
- Original MacAdam and related discrimination research.
- CIE observer color-matching functions.
- Published color-appearance and lightness experiments.
- Modern psychophysical color-difference studies.

For every dataset, document:
- Original publication and citation.
- Observer count and observer characteristics.
- Viewing conditions.
- Illuminant and reference white.
- Observer angle.
- Stimulus type.
- Measurement method.
- Coordinate system.
- License and permitted usage.
- Known limitations and uncertainty.

Preserve the original source data and provenance.

Pay particular attention to the distinction between:
- JND measurements.
- Suprathreshold color-difference judgments.
- Color appearance measurements.
- Color naming and preference measurements.

These are different types of evidence and should not be treated as interchangeable.

## 6. Mathematical foundation

Investigate a local perceptual metric:

    dP² = dcᵀ G(c) dc

Where:
- `c` is a color represented in a suitable colorimetric reference system.
- `G(c)` is a symmetric positive-definite local perceptual metric.
- `dP` represents a small perceptual distance.

The metric should describe how perceptual discrimination changes across color space.

### Metric estimation

Investigate fitting local perceptual metrics from experimental discrimination data.

One possible approach is to predict a positive-definite matrix through Cholesky factorization:

    G(c) = L(c) L(c)ᵀ

A small differentiable neural network could predict the entries of `L(c)`.

Compare this approach with:
- Polynomial models.
- Fourier representations for periodic hue behavior.
- Splines.
- Radial basis functions.
- Analytical interpolation.
- Other suitable differentiable models.

Prefer the simplest model that adequately explains the experimental evidence.

### Coordinate transformation

Investigate how to derive a perceptual coordinate transformation from the learned metric.

For a transformation `F`, its induced metric is:

    G_F(c) = J_F(c)ᵀ J_F(c)

Where `J_F` is the Jacobian of the transformation.

Investigate the mathematical limitations of this approach, particularly the fact that not every arbitrary spatially varying metric can be represented exactly by a global Euclidean coordinate transformation.

Understand the implications of integrability, curvature and approximation error.

Do not assume that fitting a metric automatically produces a valid global color-space transformation.

## 7. Optimization strategy

Develop an optimization framework that supports the three perceptual objectives.

### Hue objective

Measure and optimize:
- Perceived hue uniformity.
- Hue periodicity.
- Hue stability across chroma and lightness.
- Constant-hue behavior.

### Chroma objective

Measure and optimize:
- Perceived chroma uniformity.
- Radial consistency.
- Neutral-axis behavior.
- Chroma behavior across lightness and hue.

### Lightness objective

Measure and optimize:
- Perceived lightness uniformity.
- Neutral-axis consistency.
- Lightness behavior across hue and chroma.

### Additional constraints

The optimization should also enforce:
- Smoothness.
- Invertibility.
- Numerical stability.
- Consistent neutral behavior.
- Sensible behavior at coordinate boundaries.

The preference weights should control the trade-offs between perceptual objectives, not remove essential mathematical constraints.

Use differentiable optimization where appropriate.

Explore:
- Gradient descent.
- Adam.
- L-BFGS.
- Differentiable loss functions.
- Neural networks where they provide a clear advantage.

Use validation data that was not used during training.

## 8. Colorimetric reference and output conversion

The initial architecture should separate perceptual coordinates from output RGB spaces.

Investigate the following pipeline:

    Perceptual coordinates (H, C, L)
                  |
                  v
    Perceptual-to-colorimetric transformation
                  |
                  v
    Reference XYZ (defined white point)
                  |
                  v
    Output color-space conversion
                  |
          +-------+-------+
          |       |       |
          v       v       v
        sRGB    Display P3  Rec. 2020

The choice of reference white and observer must be explicit.

Investigate whether D65 and the CIE 1931 2° standard observer are suitable initial defaults, while allowing other viewing conditions to be explored later.

The perceptual model should not assume that every colorimetric stimulus is reproducible in every output gamut.

### Gamut mapping

Keep gamut mapping separate from the perceptual coordinate transformation.

Implement explicit policies for:
- Out-of-gamut detection.
- Clipping.
- Chroma reduction.
- Perceptual gamut compression.

Do not silently clip RGB channels during ordinary color conversion.

The same perceptual color should have a consistent underlying meaning regardless of the output device. Only its rendering may differ.

## 9. Software architecture

Keep research and production code separate.

Suggested organization:

    project/
      research/
        datasets/
        data-processing/
        models/
        optimization/
        experiments/
        results/

      src/
        core/
        transforms/
        colorimetric/
        gamuts/
        gamut-mapping/
        preferences/

      tests/
        conversion/
        perceptual/
        gamut/
        numerical/

      documentation/
        theory/
        datasets/
        experiments/
        api/

      scripts/

Adapt the organization to the chosen language and existing tooling.

Python is acceptable for data processing, scientific experimentation and optimization. Use `uv` as the dependency manager.

The eventual production implementation should have a clear, efficient API. Pythonf and JavaScript should be considered as an initial runtime target, with GLSL as a possible later implementation.

Do not introduce dependencies without a clear reason.

## 10. Evaluation and validation

Evaluate the resulting color space against:

- Original psychophysical measurements.
- Held-out discrimination data.
- Hue-uniformity experiments.
- Chroma-uniformity behavior.
- Lightness-uniformity behavior.
- Existing color-space baselines.

Compare with:
- CIELAB.
- CIELUV.
- OKLab.
- Oklch.
- Other relevant published color spaces.

Keep the evaluation categories separate:

1. Agreement with measured human discrimination.
2. Hue, chroma and lightness consistency.
3. Mathematical quality of the coordinate transformation.
4. Gamut and rendering behavior.
5. Practical computational performance.

Test:
- Round-trip accuracy.
- Continuity.
- Invertibility (given perceptual configuration)
- Numerical stability.
- Behavior near neutral colors.
- Behavior near gamut boundaries.
- Performance across the full supported domain.

Do not claim perceptual superiority without supporting experimental results.

## 11. Initial milestones

### Milestone 1: Research and architecture

- Investigate the available datasets.
- Understand their schemas and provenance.
- Identify which datasets support each perceptual objective.
- Document colorimetric reference requirements.
- Propose a mathematical architecture.
- Identify the major scientific and mathematical limitations.

Deliverable: A research and architecture proposal.

### Milestone 2: Dataset pipeline

- Build a reproducible dataset ingestion pipeline.
- Preserve original data and metadata.
- Convert datasets into suitable common representations only when scientifically justified.
- Document incompatible conditions.
- Visualize discrimination measurements and perceptual data.

Deliverable: A validated research dataset pipeline.

### Milestone 3: Perceptual metric prototype

- Implement an initial local metric model.
- Fit it against selected psychophysical data.
- Validate on held-out measurements.
- Compare analytical and learned approaches.

Deliverable: A reproducible perceptual metric prototype.

### Milestone 4: Coordinate optimization

- Develop an initial three-dimensional coordinate transformation.
- Implement the three weighted objectives.
- Investigate invertibility and smoothness.
- Test different preference configurations.

Deliverable: An experimental perceptual color-space prototype.

### Milestone 5: Colorimetric and gamut integration

- Implement conversion to XYZ.
- Implement sRGB output conversion.
- Add explicit gamut detection and mapping.
- Design the architecture for future output spaces.

Deliverable: A working end-to-end conversion prototype.

### Milestone 6: Production implementation

- Finalize the conversion API.
- Implement numerical validation and tests.
- Benchmark performance.
- Document the mathematics and limitations.
- Investigate additional runtime targets.

Deliverable: A usable, documented color-space library.

## 12. Instructions for the coding agent

- Treat this as an independent project.
- Do not derive the new color space by modifying an existing one.
- Do not assume OKLab, CIELAB or another established space is the correct perceptual ground truth.
- Use original human-observation data wherever possible.
- Preserve dataset provenance and experimental conditions.
- Do not combine incompatible measurements without justification.
- Do not assume that all psychophysical measurements represent the same perceptual property.
- Make mathematical assumptions explicit.
- Separate the learned perceptual metric from the coordinate transformation.
- Separate the perceptual color space from output gamut conversion.
- Keep experiments reproducible.
- Prefer interpretable models over unnecessary complexity.
- Document uncertainty and limitations.
- Do not make large implementation decisions before the initial research proposal has been reviewed.

## 13. First task

Before writing the color-space implementation, investigate the research foundation.

Produce a proposal answering:

1. Which datasets are most useful for learning hue, chroma and lightness perception?
2. Which datasets provide genuinely independent human measurements?
3. Which measurements are two-dimensional, and which provide three-dimensional discrimination information?
4. How can measurements made under different illuminants and viewing conditions be reconciled?
5. What reference colorimetric system should be used?
6. How can the local perceptual metric be learned?
7. How can a global, invertible three-dimensional transformation be derived from that metric?
8. How should the three normalized preference weights influence the optimization?
9. What are the largest mathematical and scientific risks?
10. What is the smallest experiment that could demonstrate whether this approach works?

Do not begin a large implementation until this proposal is reviewed.

## 14. Optimization, Model Architecture and Training Strategy

This is a central part of the project.

The objective is not simply to train a neural network that approximates a color transformation. We want to discover a mathematically sound, experimentally validated method for constructing a perceptually optimized color space from human-observer data.

The optimization architecture should be investigated systematically.

Do not assume that a neural network is necessarily the best solution. Compare analytical models, numerical optimization, neural networks and hybrid approaches.

### 14.1 Separate the optimization problems

Treat the project as three related but distinct optimization problems.

**A. Perceptual metric learning**

Learn the local perceptual geometry from psychophysical measurements.

Input:
- Colorimetric coordinates.
- Color differences or displacement directions.
- Experimental conditions.
- Human-observer discrimination measurements.

Output:
- A local perceptual metric describing how color differences are perceived at different locations.

**B. Color-space construction**

Find a globally valid three-dimensional coordinate transformation that approximates the learned perceptual geometry.

Requirements:
- Smoothness.
- Invertibility.
- Numerical stability.
- Consistent coordinate semantics.
- Appropriate behavior at domain boundaries.

The learned metric and the coordinate transformation are not necessarily equivalent. Investigate the mathematical constraints involved in approximating one with the other.

**C. Preference optimization**

Construct different color-space configurations according to the normalized hue, chroma and lightness preference weights.

For example:

    Loss(P) = wH * LossHue
            + wC * LossChroma
            + wL * LossLightness
            + regularization

The weights control the relative importance of the design objectives.

Important: the human-observer measurements should remain the empirical foundation. Do not artificially modify the measured perceptual data according to the preference weights. The weights express design priorities, not different human observers or different physical perceptions.

For a fixed preference configuration, the resulting coordinate transformation should be invertible independently of the preference parameters.

### 14.2 Perceptual metric model architectures

Investigate multiple approaches for estimating the local perceptual metric.

**Baseline A: Analytical models**

Start with relatively simple models:
- Polynomial functions.
- Splines.
- Radial basis functions.
- Piecewise interpolation.
- Locally fitted quadratic models.

These provide useful baselines and may be easier to interpret and validate than neural networks.

**Baseline B: Neural network predicting a local metric**

Investigate a small multilayer perceptron (MLP).

Possible architecture:

    Input: normalized colorimetric coordinates
        |
        v
    Dense layer
        |
        v
    Smooth activation
        |
        v
    Dense layer
        |
        v
    Smooth activation
        |
        v
    Dense layer
        |
        v
    6 metric parameters
        |
        v
    Cholesky factorization
        |
        v
    Positive-definite 3x3 metric G

For a symmetric 3x3 metric, predict six independent parameters.

Construct a lower-triangular matrix:

    L = [ a  0  0 ]
        [ b  c  0 ]
        [ d  e  f ]

Then:

    G = L * transpose(L)

Use a positive-valued parameterization for the diagonal entries, such as:

    a = softplus(raw_a) + epsilon
    c = softplus(raw_c) + epsilon
    f = softplus(raw_f) + epsilon

This ensures that the predicted metric is positive-definite.

Investigate whether an MLP is sufficient or whether residual connections, Fourier features or other architectures provide meaningful improvements.

**Baseline C: More advanced architectures**

Only investigate these when simpler models show clear limitations:

- Residual MLPs.
- Fourier-feature networks.
- SIREN-style networks.
- Radial basis function networks.
- Neural fields.
- Gaussian processes.
- Physics-informed or geometry-informed networks.

Avoid excessive model complexity without evidence that it improves generalization.

### 14.3 Activation functions

Compare suitable activation functions.

Candidates:

- SiLU / Swish.
- Softplus.
- Tanh.
- GELU.
- Sine activations, where periodic or high-frequency behavior justifies them.

Prefer smooth activation functions because we need reliable derivatives and Jacobians.

Avoid relying on ReLU-based architectures for the final differentiable color transformation unless their derivative discontinuities can be shown not to cause problems.

For Cholesky diagonal outputs, use Softplus or another strictly positive parameterization.

For periodic hue representations, investigate sine/cosine encodings rather than feeding a discontinuous hue angle directly into a network.

Do not introduce periodic hue features into a model whose input is already a non-periodic colorimetric coordinate system without a clear mathematical justification.

### 14.4 Loss functions for perceptual metric learning

Investigate loss functions that reflect the actual experimental measurements.

**A. JND threshold loss**

For a color difference vector `delta`, the local metric predicts:

    d² = deltaᵀ G(c) delta

A normalized discrimination threshold can be used as a reference.

Investigate fitting the predicted threshold to the observed threshold, accounting for measurement uncertainty.

**B. Psychometric likelihood**

Prefer a probabilistic model when the original experiments contain observer responses or repeated discrimination trials.

For example:

    P(different) = sigmoid((d - threshold) / sigma)

Where:
- `d` is the predicted perceptual distance.
- `threshold` represents the discrimination threshold.
- `sigma` describes uncertainty in the psychometric response.

Fit using a suitable likelihood rather than assuming every measurement is exact.

**C. Pairwise and ranking losses**

For datasets containing relative color-difference judgments, investigate pairwise ranking or probabilistic comparison losses.

**D. Suprathreshold difference losses**

For color-difference experiments beyond JND thresholds, investigate suitable perceptual difference losses separately from threshold-fitting losses.

Do not treat JND measurements and suprathreshold judgments as interchangeable.

### 14.5 Regularization

Regularization is particularly important because psychophysical datasets may be sparse and unevenly distributed across color space.

Investigate:

**Metric smoothness**

Penalize excessive spatial variation in the learned metric:

    L_smooth = ||gradient(G)||²

Consider higher-order smoothness penalties if necessary.

**Positive definiteness**

Guarantee positive definiteness through parameterization, rather than relying only on a penalty.

**Conditioning**

Prevent excessively large or small eigenvalues and pathological metric conditioning.

**Data consistency**

Ensure that the model does not produce unreasonable behavior in regions with limited experimental data.

**Boundary behavior**

Investigate suitable constraints near:
- Neutral colors.
- Low-lightness colors.
- High-lightness colors.
- Physical color boundaries.

Use regularization only where justified. Excessive smoothing could erase real perceptual variations.

### 14.6 Coordinate transformation architectures

The coordinate transformation is a separate problem from metric prediction.

Investigate at least three approaches.

**A. Analytical parameterization**

Construct a transformation from interpretable mathematical functions, such as:
- Smooth polynomial functions.
- Fourier series for periodic behavior.
- Splines.
- Monotonic functions.
- Structured coordinate transformations.

Optimize their parameters against the learned perceptual metric.

**B. Neural coordinate transformation**

Investigate an MLP that predicts the transformation.

However, an ordinary MLP does not guarantee invertibility.

Do not consider cycle-consistency loss alone sufficient proof of invertibility.

Investigate:
- Jacobian determinant constraints.
- Monotonicity constraints.
- Invertible neural networks.
- Normalizing flows.
- Monotonic spline transformations.
- Other diffeomorphic transformations.

Evaluate whether these architectures are appropriate for a three-dimensional color-space transformation.

**C. Hybrid architecture**

Investigate combining an analytical coordinate structure with a small learned correction.

For example:

    F(color) = F_analytical(color) + F_learned_correction(color)

The learned correction must be constrained so that it does not destroy invertibility, smoothness or coordinate semantics.

Prefer interpretable hybrid models if they achieve comparable accuracy.

### 14.7 Activations and architecture for coordinate transformations

The coordinate transformation has stricter requirements than the perceptual metric network.

Investigate:
- Smooth activations such as Tanh, Softplus and SiLU.
- Periodic representations for hue where appropriate.
- Monotonic subnetworks for coordinates that require ordered behavior.
- Residual architectures with controlled corrections.
- Invertible network architectures where appropriate.

Analyze the Jacobian throughout the supported domain.

Monitor:
- Jacobian determinant.
- Jacobian condition number.
- Numerical stability.
- Local orientation changes.
- Potential folding or self-intersections.

A positive Jacobian determinant is a useful local condition, but does not by itself prove global invertibility.

Validate global behavior numerically and mathematically.

### 14.8 Numerical optimization algorithms

Compare optimization algorithms for different parts of the project.

For neural network training:
- Adam.
- AdamW.
- L-BFGS.

For smaller analytical models:
- L-BFGS.
- Nonlinear least squares.
- Trust-region methods.
- Other suitable numerical optimizers.

A possible workflow is:

1. Initialize using a simple analytical model.
2. Train with Adam or AdamW.
3. Refine with L-BFGS where appropriate.
4. Evaluate against held-out data.
5. Compare against simpler baselines.

Do not assume one optimizer is best for every subproblem.

### 14.9 Hyperparameter optimization and Optuna

Investigate using Optuna for systematic hyperparameter search.

Optuna should be considered a tool for selecting model configurations, not a replacement for gradient-based training.

Potential parameters to explore:

- Number of hidden layers.
- Hidden layer width.
- Activation function.
- Learning rate.
- Weight decay.
- Smoothness regularization strength.
- Metric conditioning penalties.
- Fourier feature dimensions.
- Batch size.
- Optimizer choice.
- Training duration.

Use:
- TPE or another suitable sampler.
- Pruning for expensive experiments.
- Fixed random seeds for reproducibility.
- Validation metrics for model selection.

Avoid selecting models exclusively by training loss.

For the three preference weights, investigate a systematic sweep or multi-objective optimization rather than relying on a few arbitrary examples.

Consider Pareto-front analysis to understand the trade-offs between hue, chroma and lightness objectives.

Optuna's multi-objective optimization functionality may be useful here.

### 14.10 Training and validation strategy

Split data carefully.

Where possible, separate training and validation by:
- Observer.
- Experiment.
- Dataset.
- Color region.

Avoid leakage caused by randomly splitting nearly identical measurements from the same experiment across training and validation sets.

Use cross-validation when datasets are small.

Evaluate generalization across:
- Different observers.
- Different experimental conditions.
- Different regions of color space.
- Different datasets.

Record uncertainty and data coverage.

Do not allow a model to appear successful merely because it memorizes a limited set of discrimination measurements.

### 14.11 Preference-weight experiments

Once the perceptual metric and coordinate transformation prototypes are available, investigate the effect of different preference configurations.

Include:
- Balanced weights.
- Hue-dominant weights.
- Chroma-dominant weights.
- Lightness-dominant weights.
- Intermediate combinations.

Evaluate the resulting transformations against all three perceptual objectives.

Determine:
- Which objectives improve.
- Which objectives deteriorate.
- Whether trade-offs are meaningful.
- Whether different configurations produce substantially different geometries.
- Whether some objectives are naturally compatible.

Do not assume that the three dimensions necessarily form a strict trilemma.

### 14.12 Experimental reproducibility

Every experiment should record:

- Model architecture.
- Activation functions.
- Parameter counts.
- Initialization.
- Dataset versions.
- Data preprocessing.
- Training and validation splits.
- Optimizer.
- Learning rate.
- Regularization parameters.
- Random seed.
- Training duration.
- Final losses.
- Validation metrics.
- Model artifacts.

Store experiment configurations in machine-readable files.

Provide scripts to reproduce important results.

### 14.13 Model selection criteria

The preferred model should not simply be the one with the lowest training error.

Evaluate models based on:

1. Agreement with independent psychophysical measurements.
2. Generalization to unseen data.
3. Smoothness of the learned perceptual geometry.
4. Quality of the coordinate transformation.
5. Invertibility.
6. Numerical stability.
7. Interpretability.
8. Computational performance.

Prefer the simplest model that satisfies the requirements.

A neural network is justified only if it provides a measurable advantage over analytical or hybrid alternatives.

### 14.14 Initial optimization experiment

Before implementing the complete color space, build a small controlled experiment.

1. Select one suitable psychophysical discrimination dataset.
2. Fit a simple analytical local metric.
3. Fit a small MLP predicting a positive-definite local metric.
4. Compare both against held-out measurements.
5. Investigate smoothness and generalization.
6. Visualize the learned local metric across the measured color domain.
7. Document which approach performs better and why.

This experiment should establish whether a learned metric is worthwhile before introducing a more complex coordinate transformation.

The coding agent should propose the initial model configurations, dataset and evaluation protocol before running extensive experiments.

## Ultimate objective

Build a new, device-independent perceptual color space grounded in human-observer data, with three configurable perceptual priorities: hue, chroma and lightness.

The result should be a scientifically defensible color representation, not merely another rearrangement of RGB coordinates.