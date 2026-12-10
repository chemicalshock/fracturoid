// -------------------------------------------------------------
//
//!\file explosion.frag
//!\brief Procedural asteroid explosion with fire and debris
//!\author Colin J.D. Stewart
//
// -------------------------------------------------------------
//
//           Copyright (c) 2026. Colin J.D. Stewart.
//                   All rights reserved
//
// -------------------------------------------------------------

#version 120

uniform float progress;
uniform float extent;
uniform vec2 centre;
uniform float seed;
uniform vec3 tint;

// Explosion configuration.
const int DEBRIS_COUNT = 32;

const float FIRE_INTENSITY       = 1.6;
const float SMOKE_INTENSITY      = 0.45;
const float FLASH_INTENSITY      = 2.5;
const float DEBRIS_INTENSITY     = 1.4;

const float TURBULENCE           = 0.28;
const float NOISE_SCALE          = 5.5;
const float DEBRIS_TRAIL_LENGTH  = 0.115;
const float DEBRIS_SIZE          = 0.006;
const float EXPANSION_SPEED      = 4.5;
const float DEBRIS_DECELERATION  = 2.8;

const float TAU = 6.28318530718;

const vec3 COLOUR_WHITE = vec3(1.0, 0.98, 0.88);
const vec3 COLOUR_HOT   = vec3(1.0, 0.78, 0.24);
const vec3 COLOUR_FIRE  = vec3(1.0, 0.28, 0.035);
const vec3 COLOUR_COOL  = vec3(0.35, 0.035, 0.008);
const vec3 COLOUR_SMOKE = vec3(0.16, 0.145, 0.135);

//
//!\brief Generate a stable seeded random value.
//
float hash(float n)
{
    return fract(
        sin(n * 127.1 + seed * 311.7) * 43758.5453
    );
}

//
//!\brief Generate smooth two-dimensional procedural noise.
//
float noise(vec2 p)
{
    vec2 i = floor(p);
    vec2 f = fract(p);

    f = f * f * (3.0 - 2.0 * f);

    float n = i.x + i.y * 57.0;

    return mix(
        mix(hash(n), hash(n + 1.0), f.x),
        mix(hash(n + 57.0), hash(n + 58.0), f.x),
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

        p = rotation * p * 2.03 + vec2(17.3, 9.2);
        amplitude *= 0.5;
    }

    return value;
}

//
//!\brief Convert temperature into a fire colour.
//
vec3 heat_colour(float heat)
{
    heat = clamp(heat, 0.0, 1.0);

    vec3 colour = mix(
        COLOUR_COOL,
        COLOUR_FIRE,
        smoothstep(0.0, 0.35, heat)
    );

    colour = mix(
        colour,
        COLOUR_HOT,
        smoothstep(0.25, 0.75, heat)
    );

    colour = mix(
        colour,
        COLOUR_WHITE,
        smoothstep(0.70, 1.0, heat)
    );

    return colour;
}

//
//!\brief Calculate the distance from a line segment.
//
float segment_distance(vec2 p, vec2 a, vec2 b)
{
    vec2 pa = p - a;
    vec2 ba = b - a;

    float h = clamp(
        dot(pa, ba) / max(dot(ba, ba), 0.000001),
        0.0,
        1.0
    );

    return length(pa - ba * h);
}

//
//!\brief Generate the procedural asteroid explosion.
//
void main()
{
    float t = clamp(progress, 0.0, 1.0);

    vec2 uv = (gl_FragCoord.xy - centre)
            / max(extent, 1.0);

    float radius = length(uv);

    // Rapid initial expansion followed by deceleration.
    float expansion = 1.0 - exp(-t * EXPANSION_SPEED);

    // Suppress all layers near the rendering boundary.
    float edge = 1.0 - smoothstep(0.78, 1.0, radius);

    // Smooth disappearance at the end of the effect.
    float final_fade = 1.0 - smoothstep(0.78, 1.0, t);

    // ---------------------------------------------------------
    // Turbulent displacement
    // ---------------------------------------------------------

    vec2 distortion;

    distortion.x = fbm(
        uv * NOISE_SCALE + vec2(t * 2.0, seed)
    );

    distortion.y = fbm(
        uv * NOISE_SCALE + vec2(seed, -t * 2.0)
    );

    vec2 warped = uv
                + (distortion - 0.5)
                * TURBULENCE
                * expansion;

    float warped_radius = length(warped);

    float cloud = fbm(
        warped * NOISE_SCALE
        / max(0.35, expansion)
        + vec2(t * 0.8, -t * 1.4)
    );

    float detail = fbm(
        warped * 18.0
        + vec2(t * 3.0, -t * 2.0)
    );

    // ---------------------------------------------------------
    // Expanding fireball
    // ---------------------------------------------------------

    float fire_radius = 0.025 + expansion * 0.53;

    float fire_boundary = fire_radius
                        + (cloud - 0.5)
                        * 0.36
                        * expansion;

    float fire_mask = 1.0 - smoothstep(
        fire_boundary - 0.12,
        fire_boundary + 0.045,
        warped_radius
    );

    float fire_decay = exp(-t * 3.5);

    float fire_density = fire_mask
                       * (0.25 + cloud * 0.95)
                       * fire_decay;

    float flame_structure = smoothstep(
        0.22,
        0.80,
        cloud * 0.65 + detail * 0.35
    );

    float heat = clamp(
        1.25
        - warped_radius / max(fire_radius, 0.01)
        - t * 0.65
        + flame_structure * 0.65,
        0.0,
        1.0
    );

    vec3 fire_colour = heat_colour(heat);

    fire_colour *= mix(vec3(1.0), tint, 0.45);

    float fire = fire_density
               * (0.55 + flame_structure * 0.85)
               * FIRE_INTENSITY;

    // ---------------------------------------------------------
    // Expanding dust and smoke
    // ---------------------------------------------------------

    float smoke_radius = 0.04 + expansion * 0.74;

    float smoke_boundary = smoke_radius
                         + (cloud - 0.5)
                         * 0.28;

    float smoke_mask = 1.0 - smoothstep(
        smoke_boundary - 0.18,
        smoke_boundary + 0.03,
        warped_radius
    );

    float smoke_lifetime = smoothstep(0.06, 0.35, t)
                         * (1.0 - smoothstep(0.55, 1.0, t));

    float smoke_structure = smoothstep(
        0.23,
        0.75,
        cloud * 0.8 + detail * 0.2
    );

    float smoke = smoke_mask
                * smoke_structure
                * smoke_lifetime
                * SMOKE_INTENSITY;

    vec3 smoke_colour = COLOUR_SMOKE
                      * (0.45 + cloud * 1.25);

    // Illuminate the dust from the remaining fire.
    smoke_colour += COLOUR_FIRE
                  * fire_density
                  * 0.45;

    // ---------------------------------------------------------
    // Initial detonation flash
    // ---------------------------------------------------------

    float flash_radius = 0.06 + expansion * 0.24;

    float flash = exp(
        -radius * radius
        / max(flash_radius * flash_radius, 0.0001)
    );

    flash *= exp(-t * 18.0) * FLASH_INTENSITY;

    // ---------------------------------------------------------
    // Ambient thermal glow
    // ---------------------------------------------------------

    float glow_radius = 0.08 + expansion * 0.50;

    float glow = exp(
        -radius * radius
        / max(glow_radius * glow_radius, 0.0001)
        * 3.0
    );

    glow *= exp(-t * 5.0) * 0.65;

    // ---------------------------------------------------------
    // Flying debris and sparks
    // ---------------------------------------------------------

    vec3 debris_colour = vec3(0.0);
    float debris_alpha = 0.0;

    for (int i = 0; i < DEBRIS_COUNT; ++i)
    {
        float index = float(i) * 7.13;

        float angle = hash(index + 1.0) * TAU;
        float speed = 0.30 + hash(index + 2.0) * 0.85;

        float size = DEBRIS_SIZE
                   * (0.55 + hash(index + 3.0) * 1.8);

        float duration = 0.35 + hash(index + 4.0) * 0.65;
        float delay = hash(index + 5.0) * 0.075;

        float age = max(0.0, t - delay);

        float visibility = smoothstep(0.0, 0.025, age)
                         * (1.0 - smoothstep(
                               duration * 0.55,
                               duration,
                               age
                           ));

        vec2 direction = vec2(cos(angle), sin(angle));

        // Debris travels radially without gravitational pull.
        float distance_travelled = speed * (
            1.0 - exp(-age * DEBRIS_DECELERATION)
        );

        vec2 position = direction * distance_travelled;

        vec2 velocity = direction
                      * speed
                      * DEBRIS_DECELERATION
                      * exp(-age * DEBRIS_DECELERATION);

        // Each fragment has an independently sized trail.
        vec2 trail = position
                   - velocity
                   * DEBRIS_TRAIL_LENGTH
                   * (0.5 + hash(index + 6.0));

        float head_distance = length(uv - position);

        float trail_distance = segment_distance(
            uv,
            position,
            trail
        );

        // Bright fragment head.
        float spark = exp(
            -head_distance * head_distance
            / max(size * size, 0.000001)
        );

        // Narrow thermal streak behind the fragment.
        float streak = exp(
            -trail_distance * trail_distance
            / max(size * size * 0.28, 0.000001)
        );

        float along_trail = 1.0 - clamp(
            head_distance / max(
                length(position - trail),
                0.001
            ),
            0.0,
            1.0
        );

        streak *= along_trail;

        float spark_glow = exp(
            -head_distance / max(size * 3.0, 0.001)
        );

        float brightness = (
            spark * 1.5
            + streak * 0.75
            + spark_glow * 0.25
        ) * visibility * DEBRIS_INTENSITY;

        // Fragments gradually cool throughout their lifetime.
        float spark_heat = clamp(
            1.0 - age * 0.85,
            0.0,
            1.0
        );

        debris_colour += heat_colour(spark_heat)
                       * brightness;

        debris_alpha += brightness;
    }

    // ---------------------------------------------------------
    // Final composition
    // ---------------------------------------------------------

    vec3 emission = vec3(0.0);

    emission += fire_colour * fire;
    emission += COLOUR_WHITE * flash;
    emission += COLOUR_FIRE * glow;
    emission += debris_colour;

    // Dust partially obscures the remaining hot gases.
    emission *= 1.0 - clamp(smoke * t * 0.8, 0.0, 0.8);

    vec3 colour = emission + smoke_colour * smoke;

    // Soft tone mapping prevents abrupt colour clipping.
    colour = vec3(1.0) - exp(-colour * 1.65);

    float alpha = clamp(
        fire
        + smoke
        + flash
        + glow
        + debris_alpha,
        0.0,
        1.0
    );

    // Convert the accumulated colour to straight alpha.
    colour = clamp(
        colour / max(alpha, 0.0001),
        0.0,
        1.0
    );

    float visibility = edge * final_fade;

    // the game draws effects with additive blending (GL_ONE, GL_ONE),
    // which ignores the source alpha, so the radial fade must be
    // applied to the colour as well or the quad edge shows as a square
    gl_FragColor = vec4(
        colour * visibility,
        alpha * visibility
    );
}