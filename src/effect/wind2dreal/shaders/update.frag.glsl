precision highp float;
precision highp sampler3D;

uniform sampler2D u_particles;
uniform sampler3D u_wind;
uniform sampler2D u_mask;
uniform float u_wind_min;
uniform float u_wind_max;
uniform float u_rand_seed;
uniform float u_speed_factor;
uniform float u_drop_rate;
uniform float u_drop_rate_bump;
uniform float u_show_alt;
uniform vec3 u_wind_res;

uniform float u_particles_res;      // 历史纹理尺寸 (width, height)，例如 (200.0, 200.0)
uniform float u_particleCount; // 粒子数 N，例如 400.0
uniform float u_historyLength; // 每粒子历史长度 L，例如 100.0

varying vec2 v_tex_pos;

// pseudo-random generator
const vec3 rand_constants = vec3(12.9898, 78.233, 4375.85453);
float rand(const vec2 co) {
    float t = dot(rand_constants.xy, co);
    return fract(sin(t) * (rand_constants.z + t));
}

vec2 getNextPos(const vec2 formerpos){
    vec4 color = texture2D(u_particles, formerpos);
    vec3 pos = vec3(
        color.r ,
        color.g,
        u_show_alt / u_wind_res.z); // decode particle position from pixel RGBA
    // vec2 lookup = lookup_wind(pos);
    vec4 windData = texture(u_wind, pos);
    vec2 direction = normalize(windData.rg * 2.0 - 1.0); // RGB 映射回 [-1, 1]
    float speed = windData.a * u_wind_max;
    vec4 maskdata = texture2D(u_mask,pos.xy);
    bool isoutmask = maskdata.r < 0.1;

    vec2 velocity = direction * speed;
    bool isInvalid = speed < 0.001;

    vec2 offset = vec2(direction.x, direction.y) * 0.0003 * u_speed_factor;
    // vec3 offset = vec3(-velocity.x  , velocity.y , velocity.z ) * 0.0003 * u_speed_factor * scaleFactor;
    vec2 planepos = fract(1.0 + pos.xy + offset);

    // 更稳定的 seed，避免重复值影响随机性
    vec2 seed = fract((planepos + vec2(v_tex_pos)) * u_rand_seed); // 保证 decorrelation

    float drop_rate = clamp(u_drop_rate + 0.6 * u_drop_rate_bump, 0.0, 1.0); // 限制 0~1
    float random_value = rand(seed);
    float drop = step(1.0 - drop_rate, random_value); // 如果 rand ≥ 1 - drop_rate，则 drop = 1
    drop = isInvalid ? 1.0 : drop;
    drop = isoutmask ? 1.0 : drop;
    // 使用 decorrelated rand，避免相关值导致带状闪动
    vec2 randUnit = vec2(
        fract(rand(seed + vec2(1.23, 4.56))),
        fract(rand(seed + vec2(9.87, 6.54)))
    );

    // ✅ 控制随机位置在归一化范围内（u_range_min/max 由 JS 传入）

    // drop = 1 表示触发重生（随机位置）
    planepos = mix(planepos, randUnit, drop);
    return planepos;
    // return vec2(1.0);
}

void main() {
    vec2 texsize = vec2(u_particles_res,u_particles_res);
// 当前片元对应的整数像素坐标
    vec2 fragCoord = floor(v_tex_pos * texsize);
    // 将 2D 坐标映射为线性索引 idx ∈ [0, u_texSize.x * u_texSize.y)
    float idx = fragCoord.y * u_particles_res + fragCoord.x;

    float totalNeeded = u_particleCount * u_historyLength;

    // 超出有效数据范围的像素：原样拷贝（或写 0，看你需求）
    if (idx >= totalNeeded) {
        gl_FragColor = vec4(0.0);
        return;
    }

    // 线性索引 → (粒子编号, 历史编号)
    float particleIndex = floor(idx / u_historyLength); // [0, N)
    float historyIndex  = mod(idx, u_historyLength);    // [0, L)

    vec4 outColor;

    if (historyIndex < 0.5) {
        // 该粒子的头部（最新位置）来自 u_headTex
        // 假设 u_headTex 的尺寸是 (particleCount x 1)
        vec2 repos = getNextPos(v_tex_pos);
        outColor = vec4(repos,0.0, 1.0);
    } else {
        // 其余历史：整体右移 1（上一帧的 idx-1 → 本帧的 idx）
        float prevIdx = idx - 1.0;
        vec2 prevCoord = vec2(mod(prevIdx, u_particles_res), floor(prevIdx / u_particles_res));
        vec2 prevUV = (prevCoord + 0.5) / texsize;
        outColor = texture2D(u_particles, prevUV);
    }

    gl_FragColor = outColor;

    // vec2 repos = getNextPos(v_tex_pos);
    // gl_FragColor = vec4(1.0,1.0,0.0, 1.0);

}