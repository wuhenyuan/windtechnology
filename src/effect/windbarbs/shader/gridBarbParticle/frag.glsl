// fragment.glsl
precision highp sampler3D;
precision highp sampler2D;

varying vec3 vLocalPosition;
varying vec4 vWindData;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vDir;


uniform sampler3D uWindMap;
uniform sampler2D uBarbMap;
uniform sampler2D uColorRamp;

uniform vec3 uColor;
uniform bool uUseDirColor;
uniform bool uUsePowerLight;

#include '../common.glsl'

void main() {
    // #ifndef USE_GLTF_GEOMETRY
    //
    // 平面的代码, 先留着. 没必要就不做两种兼容了
    // int id = int(vWindData.a * 12.);
    // id = min(11, id);
    // int col = 12;
    // int row = 1;
    // SubUV subUV = getSubUV(vUv, id, col, row);
    // vec4 barbColor = texture(uBarbMap, subUV.uv);
    // gl_FragColor = vec4((uColor - barbColor.rgb) * (1. - gl_FragCoord.z + 0.4), barbColor.a); // 红色
    // 
    // #endif

    float light = dot(vNormal, normalize(vec3(-1.0, -1.0, 1.0))) * 0.5 + 0.5;
    if (uUsePowerLight) {
        light *= 0.5;
        light += vWindData.a;
    }

    

    vec2 rampUV = vec2(vWindData.a, 0.5);
    vec4 rampColor = texture2D(uColorRamp, rampUV);

    vec3 finalColor = light * rampColor.rgb;

    // if (uUseDirColor) {
    //     finalColor = finalColor * (vDir * 0.5 + 0.5);
    // }

    gl_FragColor = vec4(rampColor.rgb, 1.);
}