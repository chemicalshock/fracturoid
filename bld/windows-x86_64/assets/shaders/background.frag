// -------------------------------------------------------------
//
//!\file background.frag
//!\brief Procedural deep space background with nebulae and stars
//!\author Colin J.D. Stewart
//
// -------------------------------------------------------------
//
//           Copyright (c) 2026. Colin J.D. Stewart.
//                   All rights reserved
//
// -------------------------------------------------------------

#version 120

uniform vec2 resolution;
uniform float time;

// -------------------------------------------------------------
// Background configuration
// -------------------------------------------------------------

const vec3 SPACE_COLOUR = vec3(0.003, 0.004, 0.009);

const float VIGNETTE_STRENGTH = 0.25;

// -------------------------------------------------------------
// Nebula configuration
// -------------------------------------------------------------

const float NEBULA_INTENSITY   = 0.35;
const float NEBULA_SCALE       = 2.8;
const float NEBULA_DRIFT_SPEED = 0.0015;
const float NEBULA_DETAIL      = 0.55;
const float NEBULA_WIDTH       = 0.32;
const float NEBULA_ANGLE       = 0.48;

const vec3 NEBULA_BLUE   = vec3(0.18, 0.32, 0.75);
const vec3 NEBULA_PURPLE = vec3(0.48, 0.20, 0.58);
const vec3 NEBULA_CYAN   = vec3(0.12, 0.42, 0.48);
const vec3 NEBULA_DUST   = vec3(0.20, 0.13, 0.24);

// -------------------------------------------------------------
// Distant star layer
// -------------------------------------------------------------

const float DISTANT_DENSITY   = 95.0;
const float DISTANT_SPARSITY  = 0.94;
const float DISTANT_SIZE      = 0.48;
const float DISTANT_INTENSITY = 0.20;

// -------------------------------------------------------------
// Intermediate star layer
// -------------------------------------------------------------

const float MEDIUM_DENSITY   = 48.0;
const float MEDIUM_SPARSITY  = 0.91;
const float MEDIUM_SIZE      = 0.65;
const float MEDIUM_INTENSITY = 0.32;

// -------------------------------------------------------------
// Foreground star layer
// -------------------------------------------------------------

const float NEAR_DENSITY   = 22.0;
const float NEAR_SPARSITY  = 0.94;
const float NEAR_SIZE      = 0.85;
const float NEAR_INTENSITY = 0.48;

// -------------------------------------------------------------
// Star sparkle configuration
// -------------------------------------------------------------

const float SPARKLE_THRESHOLD = 0.90;
const float SPARKLE_INTERVAL_MIN = 5.0;
const float SPARKLE_INTERVAL_MAX = 18.0;
const float SPARKLE_DURATION = 0.65;
const float SPARKLE_INTENSITY = 0.65;

const float STAR_GLOW_STRENGTH = 0.035;
const float STAR_GLOW_RADIUS   = 2.0;

const float DIFFRACTION_STRENGTH = 0.12;
const float DIFFRACTION_LENGTH   = 2.5;
const float DIFFRACTION_WIDTH    = 0.35;

const float TAU = 6.28318530718;

// -------------------------------------------------------------
// Noise functions
// -------------------------------------------------------------

//
//!\brief Generate a stable two-dimensional hash.
//
float hash21(vec2 p)
{
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);

    return fract(p.x * p.y);
}

//
//!\brief Generate smooth two-dimensional value noise.
//
float noise(vec2 p)
{
    vec2 i = floor(p);
    vec2 f = fract(p);

    f = f * f * (3.0 - 2.0 * f);

    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(
        mix(a, b, f.x),
        mix(c, d, f.x),
        f.y
    );
}

//
//!\brief Generate layered fractal noise.
//
float fbm(vec2 p)
{
    float value = 0.0;
    float amplitude = 0.5;

    mat2 rotation = mat2(
         0.80, -0.60,
         0.60,  0.80
    );

    for (int i = 0; i < 5; ++i)
    {
        value += noise(p) * amplitude;

        p = rotation * p * 2.07
          + vec2(17.3, 9.2);

        amplitude *= 0.5;
    }

    return value;
}

//
//!\brief Generate a rotation matrix.
//
mat2 rotate(float angle)
{
    float c = cos(angle);
    float s = sin(angle);

    return mat2(c, -s, s, c);
}

// -------------------------------------------------------------
// Nebula
// -------------------------------------------------------------

//
//!\brief Generate the diffuse interstellar nebula.
//
vec3 nebula(vec2 uv)
{
    vec2 p = rotate(NEBULA_ANGLE) * uv;

    // Extremely slow movement of the internal cloud structure.
    vec2 drift = vec2(
        time * NEBULA_DRIFT_SPEED,
        -time * NEBULA_DRIFT_SPEED * 0.6
    );

    // Stretch the clouds along the nebula's primary axis.
    vec2 q = p * vec2(1.1, 2.4)
           * NEBULA_SCALE
           + drift;

    // Domain warping creates curved, organic cloud structures.
    vec2 warp = vec2(
        fbm(q + vec2(3.2, 1.7)),
        fbm(q + vec2(8.4, 5.3))
    );

    vec2 warped = q + (warp - 0.5) * 2.8;

    float cloud = fbm(warped);

    float detail = fbm(
        warped * 3.2 + vec2(13.7, 8.3)
    );

    float dust = fbm(
        warped * 7.5 + vec2(23.1, 4.7)
    );

    // Combine large clouds with finer internal structures.
    float density = mix(
        cloud,
        cloud * 0.65 + detail * 0.35,
        NEBULA_DETAIL
    );

    // Form an irregular diagonal band across the screen.
    float band_offset = (
        noise(vec2(p.x * 2.5, 7.3)) - 0.5
    ) * 0.30;

    float band_distance = abs(p.y + band_offset);

    float band = exp(
        -band_distance * band_distance
        / (NEBULA_WIDTH * NEBULA_WIDTH)
    );

    // Diffuse gas clouds.
    float gas = smoothstep(0.28, 0.78, density);

    // Dark pockets break up the continuous cloud formation.
    float dark_lanes = smoothstep(0.20, 0.58, dust);

    gas *= 0.35 + dark_lanes * 0.65;

    // Fine, irregular filaments within the cloud.
    float ridge = 1.0 - abs(detail * 2.0 - 1.0);

    float filaments = pow(ridge, 7.0)
                    * smoothstep(0.38, 0.68, cloud)
                    * 0.22;

    // Slowly changing colour across the nebula.
    float colour_mix = fbm(
        q * 0.65 + vec2(19.2, 6.1)
    );

    vec3 gas_colour = mix(
        NEBULA_BLUE,
        NEBULA_PURPLE,
        smoothstep(0.25, 0.72, colour_mix)
    );

    gas_colour = mix(
        gas_colour,
        NEBULA_CYAN,
        smoothstep(0.58, 0.85, detail) * 0.45
    );

    vec3 colour = gas_colour * gas;

    colour += NEBULA_BLUE * filaments;

    // A very faint secondary dust layer.
    float background_dust = smoothstep(
        0.35,
        0.80,
        fbm(q * 0.45 + vec2(5.1, 16.3))
    );

    colour += NEBULA_DUST
            * background_dust
            * 0.25;

    return colour * band * NEBULA_INTENSITY;
}

// -------------------------------------------------------------
// Stars
// -------------------------------------------------------------

//
//!\brief Generate a subtle natural stellar colour.
//
vec3 star_colour(float value)
{
    vec3 colour = vec3(0.78, 0.83, 0.94);

    // Cooler blue-white stars.
    if (value < 0.20)
    {
        colour = vec3(0.55, 0.70, 1.0);
    }
    // Neutral white stars.
    else if (value < 0.75)
    {
        colour = vec3(0.90, 0.92, 0.96);
    }
    // Slightly warmer stars.
    else if (value < 0.94)
    {
        colour = vec3(1.0, 0.87, 0.68);
    }
    // Rare reddish stars.
    else
    {
        colour = vec3(1.0, 0.65, 0.48);
    }

    return colour;
}

//
//!\brief Generate a brief and independently timed stellar sparkle.
//
float star_sparkle(vec2 cell, float phase)
{
    float interval = mix(
        SPARKLE_INTERVAL_MIN,
        SPARKLE_INTERVAL_MAX,
        hash21(cell + phase + 37.2)
    );

    float offset = hash21(
        cell + phase + 81.7
    ) * interval;

    float local_time = mod(time + offset, interval);

    float duration = SPARKLE_DURATION * mix(
        0.65,
        1.35,
        hash21(cell + phase + 47.1)
    );

    // Smooth, brief sparkle followed by a long inactive period.
    float pulse = smoothstep(
        0.0,
        duration * 0.25,
        local_time
    );

    pulse *= 1.0 - smoothstep(
        duration * 0.25,
        duration,
        local_time
    );

    return pulse * pulse;
}

//
//!\brief Generate a sparse layer of pixel-sized stars.
//
vec3 star_layer(
    vec2 uv,
    float density,
    float base_size,
    float phase,
    float sparsity,
    float intensity
)
{
    vec2 grid = uv * density;
    vec2 cell = floor(grid);
    vec2 f = fract(grid);

    float cell_size = max(resolution.y, 1.0)
                    / density;

    // Subtle variations in local star population.
    float cluster = noise(
        cell / density * 4.0 + phase
    );

    float threshold = clamp(
        sparsity + (0.5 - cluster) * 0.035,
        0.0,
        1.0
    );

    float presence = hash21(cell + phase);

    // Avoid unnecessary processing in empty cells.
    if (presence < threshold)
    {
        return vec3(0.0);
    }

    vec2 jitter = vec2(
        hash21(cell + phase + 3.1),
        hash21(cell + phase + 7.7)
    );

    // Keep stars and halos away from grid boundaries.
    float margin = clamp(
        (DIFFRACTION_LENGTH + 1.0) / cell_size,
        0.15,
        0.45
    );

    vec2 star_centre = margin
                     + (1.0 - margin * 2.0) * jitter;

    // Convert cell coordinates into actual screen pixels.
    vec2 offset = (f - star_centre) * cell_size;

    float radius = length(offset);

    float size_hash = hash21(cell + phase + 5.3);

    // Most stars remain sub-pixel sized.
    float size = base_size * mix(
        0.55,
        1.20,
        size_hash * size_hash
    );

    float brightness_hash = hash21(
        cell + phase + 19.1
    );

    // More faint stars than bright stars.
    float brightness = mix(
        0.20,
        1.0,
        brightness_hash * brightness_hash
    ) * intensity;

    vec3 tint = star_colour(
        hash21(cell + phase + 23.9)
    );

    // Smooth Gaussian profile avoids harsh pixel edges.
    float core = exp(
        -dot(offset, offset)
        / max(size * size, 0.001)
        * 1.5
    );

    float sparkle = 0.0;
    float glow = 0.0;
    float diffraction = 0.0;

    // Only a small percentage of stars ever sparkle.
    if (size_hash > SPARKLE_THRESHOLD)
    {
        sparkle = star_sparkle(cell, phase);

        brightness *= 1.0
                    + sparkle * SPARKLE_INTENSITY;

        float glow_radius = STAR_GLOW_RADIUS
                          + sparkle * 0.5;

        glow = exp(
            -dot(offset, offset)
            / (glow_radius * glow_radius)
            * 2.0
        );

        glow *= STAR_GLOW_STRENGTH
              * brightness
              * (0.2 + sparkle * 0.8);

        // A very small diffraction cross, visible only
        // during the brief peak of a sparkle.
        if (sparkle > 0.05)
        {
            vec2 d = abs(offset);

            float horizontal = exp(
                -d.y * d.y
                / (DIFFRACTION_WIDTH * DIFFRACTION_WIDTH)
            ) * exp(
                -d.x * d.x
                / (DIFFRACTION_LENGTH * DIFFRACTION_LENGTH)
                * 3.0
            );

            float vertical = exp(
                -d.x * d.x
                / (DIFFRACTION_WIDTH * DIFFRACTION_WIDTH)
            ) * exp(
                -d.y * d.y
                / (DIFFRACTION_LENGTH * DIFFRACTION_LENGTH)
                * 3.0
            );

            diffraction = max(horizontal, vertical)
                        * sparkle * sparkle
                        * DIFFRACTION_STRENGTH
                        * brightness;
        }
    }

    // Fade the contribution before reaching cell boundaries.
    float boundary = min(
        min(f.x, 1.0 - f.x),
        min(f.y, 1.0 - f.y)
    ) * cell_size;

    float cell_fade = smoothstep(0.0, 1.0, boundary);

    return tint * (
        core * brightness
        + glow
        + diffraction
    ) * cell_fade;
}

// -------------------------------------------------------------
// Main
// -------------------------------------------------------------

//
//!\brief Generate the deep space background.
//
void main()
{
    vec2 uv = (gl_FragCoord.xy - resolution * 0.5)
            / max(resolution.y, 1.0);

    vec3 colour = SPACE_COLOUR;

    // Faint interstellar gas and dust.
    colour += nebula(uv);

    // Numerous extremely faint distant stars.
    colour += star_layer(
        uv,
        DISTANT_DENSITY,
        DISTANT_SIZE,
        0.0,
        DISTANT_SPARSITY,
        DISTANT_INTENSITY
    );

    // Slightly brighter intermediate stars.
    colour += star_layer(
        uv,
        MEDIUM_DENSITY,
        MEDIUM_SIZE,
        31.7,
        MEDIUM_SPARSITY,
        MEDIUM_INTENSITY
    );

    // Sparse foreground stars.
    colour += star_layer(
        uv,
        NEAR_DENSITY,
        NEAR_SIZE,
        71.3,
        NEAR_SPARSITY,
        NEAR_INTENSITY
    );

    // Subtle darkening towards the screen corners.
    vec2 screen = gl_FragCoord.xy
                / max(resolution, vec2(1.0));

    vec2 centred = screen * 2.0 - 1.0;

    float vignette = 1.0 - VIGNETTE_STRENGTH
                   * dot(centred, centred) * 0.5;

    colour *= vignette;

    gl_FragColor = vec4(
        clamp(colour, 0.0, 1.0),
        1.0
    );
}