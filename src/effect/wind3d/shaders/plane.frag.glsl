// precision mediump float;

// uniform sampler3D u_wind;
// uniform float u_wind_min;
// uniform float u_wind_max;
// uniform float u_show_alt;
// uniform float u_wind_height_max;
// uniform vec3 u_wind_res;
// uniform sampler2D u_color_ramp;
// uniform sampler2D u_mask;

// varying vec2 vUv;

// void main() {
//     // 获取当前像素的风速向量
//     float z = u_show_alt / u_wind_res.z;
//     vec3 texCoord = vec3(vUv, z);
//     vec4 maskrgba = texture2D(u_mask,vUv);
//     vec4 windSample = texture(u_wind, texCoord);
//     float speed = windSample.a * u_wind_max; 
//     float v_opacity = 1.0;

//     float speed_t = clamp(speed / u_wind_height_max * 0.5, 0.0, 1.0);
//     // 如果中心像素 RG 为 0，表示无风，输出白色
//     if (speed < 0.0001 ) {
//        v_opacity = 0.0;
//         return;
//     }

//     // 用 speed_t 在 color ramp 中查颜色
//     vec2 rampUV = vec2(speed_t, 0.5);
//     vec4 rampColor = texture2D(u_color_ramp, rampUV);

//     gl_FragColor = vec4(rampColor.rgb, 0.5 * v_opacity * maskrgba.a);
// }

precision mediump float;
precision highp sampler3D;

uniform sampler3D u_wind;
uniform float u_wind_min;
uniform float u_wind_max;
uniform float u_show_alt;
uniform float u_wind_height_max;
uniform vec3 u_wind_res;
uniform float u_opacity;

uniform sampler2D u_color_ramp;
uniform sampler2D u_mask;

varying vec2 vUv;

float getMaskAlpha(vec2 uv, float z) {
    float raw = texture(u_wind, vec3(uv, z)).a;
    float alpha = step(0.0001, raw);
    return alpha;
}

float computeFeatherAlpha(vec2 uv, float z) {
    vec2 px = 1.0 / u_wind_res.xy;
    float edgeScore = 0.0;
    float count = 0.0;

    // 3x3 范围内差值（包括自身和8邻域）
    for (int dx = -1; dx <= 1; dx++) {
        for (int dy = -1; dy <= 1; dy++) {
            vec2 offset = vec2(float(dx), float(dy)) * px;
            float a = getMaskAlpha(uv + offset, z);
            edgeScore += a;
            count += 1.0;
        }
    }

    // 平均 alpha：越接近透明边缘，平均值越低
    float avgAlpha = edgeScore / count;

    // feather：中心区域返回1，边缘逐渐向0过渡
    return smoothstep(0.0, 1.0, avgAlpha);
}

void main() {
    float z = u_show_alt / u_wind_res.z;
    vec3 texCoord = vec3(vUv, z);
    vec4 windSample = texture(u_wind, texCoord);
    float speed = windSample.a * u_wind_max;
    // float speed_t = clamp(speed / 24.0, 0.0, 1.0);
    float speed_t = clamp(windSample.a, 0.0, 1.0);
    if (speed_t < 0.0001) {
        discard;
    }

    vec2 ramp_pos = vec2(floor(16.0 * speed_t) / 16.0, fract(16.0 * speed_t));
    // vec2 rampUV = vec2(speed_t, 0.5);
    vec4 rampColor = texture2D(u_color_ramp, ramp_pos);

    float feather = computeFeatherAlpha(vUv, z);
    vec4 maskrgba = texture2D(u_mask, vUv);
    float finalAlpha = u_opacity * maskrgba.a * feather;
    vec3 finalColor = rampColor.rgb;

    // 等高线
    if (false) { // 开关
        float lineWidth = 0.02;
        float stepNum = 32.;
        float line = smoothstep(0., lineWidth, fract(windSample.a * stepNum));
        line = min(line, smoothstep(0., lineWidth, 1. - fract(windSample.a * stepNum)));
        finalColor *= line;
    }

    gl_FragColor = vec4(finalColor, finalAlpha);
    // gl_FragColor = vec4(1.0,1.0,1.0,1.0);
}
