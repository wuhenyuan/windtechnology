precision mediump float;
precision highp sampler3D;

uniform mat4 clipMatrix;
varying vec3 vPositionWS;
varying vec3 vClipPosition;


uniform sampler3D u_wind;

uniform float u_wind_max;
uniform float u_show_alt;
uniform vec3 u_wind_res;
uniform float u_opacity;

uniform sampler2D u_color_ramp;
uniform sampler2D u_mask;
uniform sampler2D u_terrain;


float getMaskAlpha(vec2 uv,float z) {
    float raw = texture(u_wind, vec3(uv, z)).a;
    float alpha = step(0.0001, raw);
    return alpha;
}

float computeFeatherAlpha(vec2 uv,float z) {
    vec2 px = 1.0 / u_wind_res.xy;
    float edgeScore = 0.0;
    float count = 0.0;

    // 3x3 范围内差值（包括自身和8邻域）
    for (int dx = -1; dx <= 1; dx++) {
        for (int dy = -1; dy <= 1; dy++) {
            vec2 offset = vec2(float(dx), float(dy)) * px;
            float a = getMaskAlpha(uv + offset,z);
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

    vec2 uv = vClipPosition.xy;
    if(any(lessThan(vClipPosition, vec3(0.0))) || any(greaterThan(vClipPosition, vec3(1.0)))  ) {
        discard;
    }

    float z = u_show_alt / u_wind_res.z;
    vec2 newuv = vec2(uv.x, uv.y);
    vec4 terraincolor = texture2D(u_terrain,uv);
    vec3 texCoord = vec3(newuv, terraincolor.r);
    vec4 windSample = texture(u_wind, texCoord);
    float xyzspeed = windSample.a * u_wind_max;
    vec2 uvsample = windSample.rg * 2.0 - 1.0;
    float speed = xyzspeed * length(uvsample);

    if (abs(uvsample.x) < 0.004 && abs(uvsample.y) < 0.004) {
        speed = 0.0;
    }


    // float speed_t = clamp(speed / 24.0, 0.0, 1.0);
    float speed_t = clamp(windSample.a, 0.0, 1.0);
    vec2 rampUV = vec2(speed_t, 0.5);
    vec4 rampColor = texture2D(u_color_ramp, rampUV);

    float feather = computeFeatherAlpha(newuv,z);
    vec4 maskrgba = texture2D(u_mask,uv);
    float finalAlpha = u_opacity * maskrgba.a * feather;
    

    gl_FragColor = vec4(rampColor.rgb * 0.5, finalAlpha);
    // gl_FragColor = vec4(1.0,1.0,1.0,0.3);
}