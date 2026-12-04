/* Blinn-Phong model with optional textures. No lighting. */

struct Scene {
    view:       mat4x4<f32>,
    proj:       mat4x4<f32>,
    eye:        vec3<f32>,
};

struct Instance {
    model:      mat4x4<f32>,
    normal:     mat4x4<f32>,
    ka:         vec3<f32>, // Ambient (RGB)
    kd:         vec4<f32>, // RGB, A is used to mark a texture is in usage
    ks:         vec3<f32>, // Specular (RGB)
    ns:         f32, // Shininess Coefficient
};

struct Light {
    position:   vec3<f32>,
    radius:     f32,
    color:      vec4<f32>, // RGB + Intensity
};

@group(0) @binding(0) var<uniform> scene: Scene;
@group(0) @binding(1) var<storage, read> lights: array<Light>;
@group(1) @binding(0) var<uniform> instance: Instance;
@group(1) @binding(1) var diffuse_texture: texture_2d<f32>;
@group(1) @binding(2) var tex_sampler: sampler;

struct VertexInput {
    @location(0) position : vec3<f32>,
    @location(1) normal   : vec3<f32>,
    @location(2) uv       : vec2<f32>,
};

struct VertexOutput {
    @builtin(position) position : vec4<f32>,
    @location(0) world          : vec3<f32>,
    @location(1) normal         : vec3<f32>,
    @location(2) uv             : vec2<f32>,
};

@vertex
fn vertexMain(in: VertexInput) -> VertexOutput {
    var out: VertexOutput;
    out.world = (instance.model * vec4<f32>(in.position, 1.0)).xyz;
    out.position = scene.view * vec4<f32>(out.world, 1.0);
    out.normal = normalize((instance.normal * vec4<f32>(in.normal, 0.0)).xyz);
    out.uv = in.uv;
    return out;
}

// START AI
fn attenuation_clamped(dist: f32, min_dist: f32) -> f32 {
    let d2 = max(dist * dist, min_dist * min_dist);
    return 1.0 / d2;
}

// Frostbite / Unity URP style windowed falloff: reaches 0.0 smoothly at radius `r`
fn attenuation_windowed(dist: f32, radius: f32) -> f32 {
    let d2 = dist * dist;
    let r2 = radius * radius;
    let ratio2 = saturate(d2 / max(r2, 1e-6));
    let ratio4 = ratio2 * ratio2;
    let window = saturate(1.0 - ratio4);
    let smooth_window = window * window;
    let clamped_d2 = max(d2, 0.0001); // eps^2 = 0.0001
    return smooth_window / clamped_d2;
}
// END AI

@fragment
fn fragmentMain(in: VertexOutput) -> @location(0) vec4<f32> {
    let baseColor: vec4<f32> = select(
        vec4<f32>(instance.kd.rgb, 1.0),
        textureSample(diffuse_texture, tex_sampler, in.uv),
        instance.kd.a >= 1.0);
    let ambient: vec3<f32> = instance.ka * baseColor.rgb;

    let num_lights = arrayLength(&lights);
    var diffuse = vec3<f32>(0);
    var specular = vec3<f32>(0);
    for (var i = 0u; i < num_lights; i++) {
        let light = lights[i];
        let lightDir = normalize(light.position - in.world);
        let lightDist = length(light.position - in.world);

        // Diffuse
        let normal = normalize(in.normal);
        let diff = max(dot(normal, lightDir), 0.0);
        diffuse += diff * light.color.rgb * light.color.a * attenuation_windowed(lightDist, light.radius);

        // Specular
        let viewDir = normalize(scene.eye - in.world);
        let halfDir = normalize(lightDir * viewDir);
        let angle = max(dot(normal, halfDir), 0.0);
        let spec = pow(angle, instance.ns);
        specular += (spec * light.color.a * attenuation_windowed(lightDist, light.radius)) * vec3<f32>(1.0);
    }

    // If no lights, hardcode to full diffuse and no specular
    diffuse = select(vec3<f32>(1.0), diffuse, num_lights > 0u);
    specular = select(vec3<f32>(0.0), specular, num_lights > 0u);

    diffuse *= baseColor.rgb;
    specular *= instance.ks;
    let color = ambient + diffuse + specular;
    return vec4<f32>(color, 1.0);
}
