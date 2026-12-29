// -------------------------------------------------------------
//
//!\file asteroid.frag
//!\brief Seeded crater relief and material lighting for asteroid bodies.
//!\author Colin J.D. Stewart
//
// -------------------------------------------------------------
//
//           Copyright (c) 2026. Colin J.D. Stewart.
//                   All rights reserved
//
// -------------------------------------------------------------

#version 140

uniform vec3 tint;
uniform vec2 centre;
uniform float radius;
uniform float rotation;
uniform float seed;
uniform float material;

//
//!\brief Returns a deterministic value for one lattice cell.
//
float hash(vec2 cell)
{
    vec3 value = fract(vec3(cell.xyx) * vec3(0.1031, 0.1030, 0.0973));
    value += dot(value, value.yzx + 33.33);
    return fract((value.x + value.y) * value.z);
}

//
//!\brief Smoothly interpolates the hashed values around a point.
//
float value_noise(vec2 point)
{
    vec2 cell = floor(point);
    vec2 blend = fract(point);
    blend = blend * blend * (3.0 - 2.0 * blend);
    float a = hash(cell);
    float b = hash(cell + vec2(1.0, 0.0));
    float c = hash(cell + vec2(0.0, 1.0));
    float d = hash(cell + vec2(1.0, 1.0));
    return mix(mix(a, b, blend.x), mix(c, d, blend.x), blend.y);
}

//
//!\brief Returns the bowl depth and raised rim of a seeded impact crater.
//
vec2 crater_profile(vec2 point)
{
    vec2 cell = floor(point);
    vec2 jitter = vec2(hash(cell + 17.0), hash(cell + 41.0)) - 0.5;
    vec2 offset = fract(point) - 0.5 - jitter * 0.20;
    float variation = hash(cell + 67.0);
    float crater_radius = mix(0.15, 0.31, variation);
    // the profile ends inside its cell, so neighbouring samples meet smoothly
    float distance_to_centre = length(offset * vec2(1.0, 1.15)) / crater_radius;
    float bowl = 1.0 - smoothstep(0.12, 0.86, distance_to_centre);
    float rim = smoothstep(0.56, 0.87, distance_to_centre)
        * (1.0 - smoothstep(0.87, 1.25, distance_to_centre));
    return vec2(bowl, rim) * smoothstep(0.16, 0.43, variation);
}

//
//!\brief Shades the rotating surface under a fixed light in screen space.
//
void main()
{
    vec2 surface = (gl_FragCoord.xy - centre) / max(radius, 1.0);
    float c = cos(rotation);
    float s = sin(rotation);
    vec2 local = vec2(c * surface.x + s * surface.y, -s * surface.x + c * surface.y);

    // seed the texture in rock space so it follows the body through rotation
    vec2 seed_point = vec2(seed, seed * 0.731);
    vec2 origin = 96.0 * vec2(hash(seed_point), hash(seed_point + 29.0));
    vec2 point = local + origin;
    float strata = value_noise(point * vec2(3.2, 5.4));
    float rubble = value_noise(point * 11.0 + 5.0);
    float grit = value_noise(point * 29.0 + 23.0);
    // fade the fine relief before it becomes subpixel on small fragments
    float fine_detail = smoothstep(13.0, 40.0, radius);
    vec2 crater = crater_profile(point * 2.5);
    float is_ice = 1.0 - min(1.0, abs(material - 1.0));
    float is_metal = step(1.5, material);
    float seam = abs(sin(14.0 * local.y + 7.0 * local.x + strata * 5.0 + origin.x));
    float veins = (1.0 - smoothstep(0.06, 0.28, seam)) * is_ice;

    float relief = 0.20 * strata + 0.044 * rubble + 0.012 * grit * fine_detail
        - 0.095 * crater.x + 0.024 * crater.y - 0.018 * veins;
    float depth = sqrt(max(0.06, 1.0 - dot(surface, surface) * 0.78));
    vec2 slope = vec2(dFdx(relief), dFdy(relief)) * radius;
    vec3 normal = normalize(vec3(0.82 * surface - slope, depth));
    vec3 light = normalize(vec3(-0.56, 0.66, 0.68));
    float diffuse = max(0.0, dot(normal, light));
    vec3 halfway = normalize(light + vec3(0.0, 0.0, 1.0));
    float gloss = pow(max(0.0, dot(normal, halfway)), mix(14.0, 34.0, is_metal));

    float albedo = 0.72 + 0.43 * strata + 0.17 * rubble + 0.11 * grit * fine_detail;
    albedo *= 1.0 - 0.30 * crater.x - 0.38 * veins;
    albedo += 0.13 * crater.y;
    float tone = hash(seed_point + 61.0);
    vec3 minerals = mix(vec3(0.86, 0.96, 1.14), vec3(1.15, 1.02, 0.84), tone);
    vec3 body = tint * mix(minerals, vec3(1.0), is_ice) * albedo;
    vec3 highlight = mix(vec3(0.8, 0.9, 1.0), vec3(1.0, 0.78, 0.45), is_metal);
    float shine = 0.07 + 0.19 * is_ice + 0.38 * is_metal * rubble;
    gl_FragColor = vec4(body * (0.32 + 0.90 * diffuse) + highlight * gloss * shine, 1.0);
}
