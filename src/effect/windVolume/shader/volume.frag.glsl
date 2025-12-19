precision highp float;
precision highp sampler3D;

#define epsilon .0001
#define DEBUG(x) gl_FragColor = vec4(vec3(x), 1.0); return;
#define NUM_SLICES 3

#include <packing>

in vec3 vOrigin;
in vec3 vDirection;
in vec3 vDirectionWorld;

// MARK: @Uniforms

// #region system 
uniform mat4 projectionMatrix;
uniform mat4 modelMatrix;
// #endregion 

// #region map
uniform sampler3D map;
uniform sampler3D map2;
uniform float blendT;
uniform sampler2D maskMap;
uniform sampler2D depthMap;
uniform sampler2D colorsMap;
uniform sampler2D highWindMaskMap;
// #endregion

// #region clip
uniform float clipValue;
uniform vec3 clipDirection;
uniform bool clipFlip;
// #endregion

// uniform float[NUM_SLICES] threshold;
// uniform vec4[NUM_SLICES] colors;
// uniform float[NUM_SLICES] powers;

// #region raymarching
uniform float steps;
uniform float density;
uniform float power;
uniform float jitter;
// 映射窗口
uniform float start;
uniform float end;
// #endregion

// ====================================================//
// = MARK: @Libray 通用函数
float exposure_tone_mapping(float hdr_pixel) {
    float exposure = 0.01;
    return 1.0 - exp(-exposure * hdr_pixel);
}

vec2 hitBox(vec3 orig, vec3 dir) {
    const vec3 box_min = vec3(-0.5);
    const vec3 box_max = vec3(0.5);
    vec3 inv_dir = 1.0 / dir;
    vec3 tmin_tmp = (box_min - orig) * inv_dir;
    vec3 tmax_tmp = (box_max - orig) * inv_dir;
    vec3 tmin = min(tmin_tmp, tmax_tmp);
    vec3 tmax = max(tmin_tmp, tmax_tmp);
    float t0 = max(tmin.x, max(tmin.y, tmin.z));
    float t1 = min(tmax.x, min(tmax.y, tmax.z));
    return vec2(t0, t1);
}

float fresnel(vec3 I, vec3 N, float power) {
    float t0 = 0.001;
    return t0 + (1. - t0) * clamp(pow(1.0 - dot(N, I), power), 0.0, 1.);
}

float halfLambert(vec3 normal, vec3 lightDir) {
    return max(0.0, dot(normal, lightDir) * 0.5 + 0.5);
}

float LinearizeDepth(float depth) {
    // 直接从投影矩阵推导参数
    float near = projectionMatrix[3][2] / (projectionMatrix[2][2] - 1.0);
    float far = projectionMatrix[3][2] / (projectionMatrix[2][2] + 1.0);

    float z = depth * 2.0 - 1.0;
    return (2.0 * near * far) / (far + near - z * (far - near));
}

float hash(float n) {
    return fract(sin(n) * 43758.5453);
}

float hash2(vec2 p) {
    return fract(1e4 * sin(17.0 * p.x + p.y * 0.1) * (0.1 + abs(sin(p.y * 13.0 + p.x))));
}

// MARK: @Functions 特定当前着色器
// 将输入值映射到 start 到 end 中间范围的0-1;
float start_end_mapping(float t) {
    t = clamp((t - start) / (end - start), 0.0, 1.0);
    t = pow(t, power);
    return t;
}

// 入参范围是 0-1
float clipMask(vec3 p) {
    float a = 1.0 - dot(p, clipDirection);

    // if (clipFlip) {
    //     a = 1.0 - a;
    // }

    float offset = 0.005;
    if (clipFlip) {
        offset = -offset;
    }

    float mask = smoothstep(clipValue, clipValue + offset, a);
    return mask;
}

// p 范围是 0-1, 入参的时候偏移了 0.5
float sample1(vec3 p) {
    float value = texture(map, p).a;
    value = start_end_mapping(value);

    if (blendT > 0.0) {
        float vlaue2 = texture(map2, p).a;
        vlaue2 = start_end_mapping(vlaue2);
        value = mix(value, vlaue2, blendT);
    }

    value *= clipMask(p); // 定向裁切
    value *= texture(maskMap, p.xy).r; // 遮罩
    if (textureSize(highWindMaskMap, 0).x > 10) {
        value *= texture(highWindMaskMap, p.xy).r;
    }

    return value;
}

vec4 calcLight(vec4 color, vec3 hitPos, vec3 normal, float power) {
    vec3 viewDir = normalize(hitPos - vOrigin);
    float f = fresnel(-viewDir, normal, power);
    float f2 = fresnel(-viewDir, normal, 2.);

    float lambert = halfLambert(normal, normalize(vec3(1.0, 1.0, 1.0)));
    return vec4(color.rgb * lambert, color.a * f);
}

// vec4 remapColor(float v) {
//     if (v <= threshold[0]) {
//         return vec4(colors[0].rgb, 0);
//     }

//     if (v >= threshold[NUM_SLICES - 1]) {
//         return colors[NUM_SLICES - 1];
//     }

//     for (int i = 0; i < NUM_SLICES - 1; i++) {
//         if (v >= threshold[i] && v < threshold[i + 1]) {
//             float t = (v - threshold[i]) / (threshold[i + 1] - threshold[i]);
//             vec4 color = mix(colors[i], colors[i + 1], t);
//             // 根据与端点的距离调整透明度
//             float alpha = 1.0 - min(t, 1.0 - t);
//             alpha = pow(alpha, powers[i]);
//             // color.a *= alpha;
//             return color;
//         }
//     }
//     return colors[NUM_SLICES - 1];
// }

vec4 colorRemap(float v) {

    vec4 color = texture(colorsMap, vec2(v, 0.0));
    if (v == 0.0) {
        return vec4(0.0);
    }
    color.a = max(v * 2.0, 0.25);
    return color;
}

vec3 normal(vec3 coord) {
    if (coord.x < epsilon)
        return vec3(-1.0, 0.0, 0.0);
    if (coord.y < epsilon)
        return vec3(0.0, -1.0, 0.0);
    if (coord.z < epsilon)
        return vec3(0.0, 0.0, -1.0);
    if (coord.x > 1.0 - epsilon)
        return vec3(1.0, 0.0, 0.0);
    if (coord.y > 1.0 - epsilon)
        return vec3(0.0, 1.0, 0.0);
    if (coord.z > 1.0 - epsilon)
        return vec3(0.0, 0.0, 1.0);

    float step = 0.01;
    float x = sample1(coord + vec3(-step, 0.0, 0.0)) - sample1(coord + vec3(step, 0.0, 0.0));
    float y = sample1(coord + vec3(0.0, -step, 0.0)) - sample1(coord + vec3(0.0, step, 0.0));
    float z = sample1(coord + vec3(0.0, 0.0, -step)) - sample1(coord + vec3(0.0, 0.0, step));

    return normalize(vec3(x, y, z));
}

// MARK: @main
void main() {
    vec3 rayDir = normalize(vDirection);
    vec3 vDirectionWorld = vec3(mat3(modelMatrix) * vec3(vDirection)).xyz;

    vec3 rayDirWorld = normalize(vDirectionWorld);
    vec3 rayDirView = (mat3(viewMatrix) * rayDirWorld).xyz;

    vec2 bounds = hitBox(vOrigin, rayDir);

    if (textureSize(depthMap, 0).x > 1) {
        vec4 depthColor = texelFetch(depthMap, ivec2(gl_FragCoord.xy), 0);
        float depth = unpackRGBAToDepth(depthColor.rgba);
        depth = LinearizeDepth(depth);
        depth = length((inverse(modelMatrix) * vec4(rayDirWorld * depth, 0.)).xyz);
        depth *= 1. / abs(rayDirView.z); // 深度矫正, 因为一个是z深度, 一个是距离
        bounds.y = min(bounds.y, depth);
    }

    if (bounds.x > bounds.y) {
        discard;
    }

    bounds.x = max(bounds.x, 0.0);

    vec3 inc = 1.0 / abs(rayDir);
    float delta = min(inc.x, min(inc.y, inc.z));
    delta = 1.;
    delta /= steps;

    // MARK: 抖动
    // float pixeSize = (1. / float(textureSize(map, 0).x));
    // float pixeSize2 = (1. / float(textureSize(map2, 0).x));

    float pixeSize = delta;
    float randValue = hash2(gl_FragCoord.xy);//* 2.0 - 1.0;
    randValue *= pixeSize * jitter;
    vec3 p = vOrigin + (bounds.x + randValue) * rayDir;

    // DEBUG(p+0.5)

    vec4 accumulatedColor = vec4(0.0);

    for (float t = bounds.x; t < bounds.y; t += delta) {
        float d = sample1(p + 0.5);
        vec4 mappedColor = colorRemap(d);
        // float lambert = halfLambert(normal(p + 0.5), normalize(vec3(1.0, 1.0, 1.0)));
        // mappedColor.rgb *= lambert;
        // 累积颜色
        float a = (1. - accumulatedColor.a) * mappedColor.a * delta * density;
        accumulatedColor.rgb = mix(accumulatedColor.rgb, mappedColor.rgb, a);
        accumulatedColor.a += a;
        if (accumulatedColor.a > 0.99) {
            break;
        }

        p += rayDir * delta;
    }

    //  使用累积颜色
    vec4 color = accumulatedColor;
    color.w *= 1.0;
    //tonemap
    gl_FragColor = color;
    gl_FragColor.rgb = LinearTosRGB(gl_FragColor).rgb;

    // gl_FragColor.rgb = texture(highWindMaskMap,p.xy).xyz;
    // gl_FragColor.a = 1.0;
}
