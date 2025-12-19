precision highp float;
precision highp sampler3D;

uniform sampler2D u_particles;
uniform sampler3D u_wind;
uniform sampler2D u_terrain;
uniform float u_wind_min;
uniform float u_wind_max;
uniform float u_rand_seed;
uniform float u_speed_factor;
uniform float u_drop_rate;
uniform float u_drop_rate_bump;
uniform float u_show_alt;
uniform vec3 u_wind_res;

varying vec2 v_tex_pos;

// pseudo-random generator
const vec3 rand_constants = vec3(12.9898, 78.233, 4375.85453);
float rand(const vec2 co) {
    float t = dot(rand_constants.xy, co);
    return fract(sin(t) * (rand_constants.z + t));
}


void main() {
    vec4 color = texture2D(u_particles, v_tex_pos);
    vec4 terraincolor = texture2D(u_terrain, v_tex_pos);
    vec3 pos = vec3(
        color.r ,
        color.g,
        terraincolor.r+0.01); // decode particle position from pixel RGBA
    // vec2 lookup = lookup_wind(pos);
    vec4 windData = texture(u_wind, pos);
    vec2 direction = normalize(windData.rg * 2.0 - 1.0); // RGB 映射回 [-1, 1]
    float speed = windData.a * u_wind_max;

    vec2 velocity = direction * speed;
    bool isInvalid = speed < 0.001;

    vec2 offset = vec2(direction.x, direction.y) * 0.0003 * u_speed_factor;
    // vec2 offset = vec2(0.1, 0.1) * 0.0003 * u_speed_factor;
    // vec3 offset = vec3(-velocity.x  , velocity.y , velocity.z ) * 0.0003 * u_speed_factor * scaleFactor;
    vec2 planepos = fract(1.0 + pos.xy + offset);

    // 更稳定的 seed，避免重复值影响随机性
    vec2 seed = fract((planepos + vec2(v_tex_pos)) * u_rand_seed); // 保证 decorrelation

    float drop_rate = clamp(u_drop_rate + 0.6 * u_drop_rate_bump, 0.0, 1.0); // 限制 0~1
    float random_value = rand(seed);
    float drop = step(1.0 - drop_rate, random_value); // 如果 rand ≥ 1 - drop_rate，则 drop = 1
    drop = isInvalid ? 1.0 : drop;
    // 使用 decorrelated rand，避免相关值导致带状闪动
    // vec3 random_pos = vec3(
    //     fract(rand(seed + vec3(1.23, 4.56, 7.89))),
    //     fract(rand(seed + vec3(9.87, 6.54, 3.21))),
    //     fract(rand(seed + vec3(2.22, 5.55, 8.88)))
    // );
    // pos = mix(pos, random_pos, drop);

    // 使用 decorrelated rand，避免相关值导致带状闪动
    vec2 randUnit = vec2(
        fract(rand(seed + vec2(1.23, 4.56))),
        fract(rand(seed + vec2(9.87, 6.54)))
    );

    // ✅ 控制随机位置在归一化范围内（u_range_min/max 由 JS 传入）

    // drop = 1 表示触发重生（随机位置）
    planepos = mix(planepos, randUnit, drop);

    gl_FragColor = vec4(planepos,0.0, 1.0);

}
