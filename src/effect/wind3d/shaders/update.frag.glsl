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
uniform vec3 u_wind_res;

uniform float u_particles_res;      // 历史纹理尺寸 (width, height)，例如 (200.0, 200.0)
uniform float u_particleCount; // 粒子数 N，例如 400.0
uniform float u_historyLength; // 每粒子历史长度 L，例如 100.0

varying vec2 v_tex_pos;

// pseudo-random generator
// float rand(vec3 co) {
//     return fract(sin(dot(co, vec3(12.9898, 78.233, 4375.854))) * 43758.5453);
// }

float rand12(vec2 p) {
    // 2D -> 1D
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

vec3 hash33(vec3 p) {
    // 3D -> 3D
    p = fract(p * 0.1031);
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
}

vec3 getNextPos(const vec2 formerpos){
    vec4 color = texture2D(u_particles, v_tex_pos);
    vec3 pos = color.rgb;

    // 2) 采样风场：RGB 为方向（从 [0,1] 映射回 [-1,1]），A 为归一化风速
    vec4 samplevalue = texture(u_wind, pos);
    vec4 maskdata = texture2D(u_mask,color.rg);
    vec3 direction = normalize(samplevalue.rgb * 2.0 - 1.0);
    float speed_t = samplevalue.a * u_wind_max;

    // 3) 判定无效风速
    bool isInvalid = speed_t < 0.0001;

    bool isoutmask = maskdata.r < 0.5;

    // 4) 按风向推进一点（速度因子可调）
    vec3 offset = direction * 0.001 * u_speed_factor;
    pos = fract(1.0 + pos + offset);   // 包装回 [0,1]

    // 5) 计算掉落概率（保持你的写法）
    float drop_rate = clamp(u_drop_rate + 0.6 * u_drop_rate_bump, 0.0, 1.0);

    // 6) 生成随机数（基于 pos 与 v_tex_pos，无需额外 uniform）
    //    这样每个粒子（因 v_tex_pos 不同）和每一帧（因 pos 变化）都会 decorrelate
    float random_value = rand12(pos.xy + v_tex_pos * vec2(37.0, 17.0));
    float drop = step(1.0 - drop_rate, random_value);
    drop = isInvalid ? 1.0 : drop;

    drop = isoutmask ? 1.0 : drop;

    // 7) 为重生生成 3D 随机向量（避免边界导致粘边）
    vec3 seed3 = vec3(pos.xy, dot(v_tex_pos, vec2(19.19, 7.7)));
    vec3 randUnit = hash33(seed3);
    randUnit = clamp(randUnit, 0.002, 0.998);

    // 8) drop=1 时重生到随机位置；否则保持推进后的位置
    pos = mix(pos, randUnit, drop);
    return pos;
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
        vec3 repos = getNextPos(v_tex_pos);
        outColor = vec4(repos, 1.0);
    } else {
        // 其余历史：整体右移 1（上一帧的 idx-1 → 本帧的 idx）
        float prevIdx = idx - 1.0;
        vec2 prevCoord = vec2(mod(prevIdx, u_particles_res), floor(prevIdx / u_particles_res));
        vec2 prevUV = (prevCoord + 0.5) / texsize;
        outColor = texture2D(u_particles, prevUV);
    }

    gl_FragColor = outColor;

}
