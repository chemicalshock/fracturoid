#version 120

// fragment-only effect; the fixed-function pipeline supplies gl_Position
// and gl_FragCoord reports the pixel position of each shaded fragment
uniform float progress;
uniform float extent;
uniform vec2 centre;
uniform float seed;
uniform vec3 tint;

//
//!\brief Cheap stable hash used to vary each spark sector.
//
float hash(float n)
{
    return fract(sin(n * 127.1 + seed * 311.7) * 43758.5453);
}

void main()
{
    vec2 offset = gl_FragCoord.xy - centre;
    float radius = length(offset) / max(1.0, extent);
    float angle = atan(offset.y, offset.x + 0.0001);
    float fade = max(0.0, 1.0 - progress);

    // sharp radial spark spikes: each sector gets its own reach and sharpness
    float spikes = 12.0;
    float sector_pos = (angle + 3.1415927) * spikes / 6.2831853;
    float sector = floor(sector_pos);
    float h = hash(sector);
    float reach = max(0.001, (0.30 + 0.70 * h) * progress);
    float alignment = 1.0 - abs(fract(sector_pos) - 0.5) * 2.0;
    float spike = pow(alignment, 6.0 + h * 10.0);
    float spike_mask = spike * (1.0 - smoothstep(reach * 0.25, reach, radius));

    // quick central flash on the shot impact point
    float flash = exp(-radius * (5.0 + progress * 18.0));

    float intensity = clamp((spike_mask + flash) * fade, 0.0, 1.0);

    // radial fade to zero before the quad boundary so no quad edge,
    // corner or fade band is ever visible
    float edge = 1.0 - smoothstep(0.75, 1.0, radius);
    intensity *= edge;

    vec3 colour = tint * intensity + vec3(0.9, 0.95, 1.0) * flash * fade * 0.8 * edge;
    gl_FragColor = vec4(colour, intensity);
}
