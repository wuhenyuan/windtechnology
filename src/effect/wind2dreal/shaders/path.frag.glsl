

precision mediump float;
precision highp sampler3D;

uniform sampler3D u_wind;
uniform float u_wind_min;
uniform float u_wind_max;
uniform float u_opacity;

uniform sampler2D u_color_ramp;
uniform sampler2D u_mask;
varying vec2 vUv; // 传入的 UV
varying vec3 v_coor;

void main() {

    vec4 windSample = texture(u_wind, v_coor);
    float speed = windSample.a * u_wind_max;

    if (speed < 0.0001) {
        discard;
    }

    // float speed_t = clamp(speed / 24.0, 0.0, 1.0);
    float speed_t = clamp(windSample.a, 0.0, 1.0);
    vec2 rampUV = vec2(speed_t, 0.5);
    vec4 rampColor = texture2D(u_color_ramp, rampUV);
    vec4 maskrgba = texture2D(u_mask,v_coor.xy);
    float finalAlpha = u_opacity * maskrgba.a;

    float borderWidth = 0.002;

    // 距离边缘的最小值
    float distToEdge = min(min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)),min(abs(vUv.y - 0.333), abs(vUv.y - 0.666)) );

        // 如果在边缘附近，则显示白色
    if (distToEdge < borderWidth) {
        gl_FragColor = vec4(1.0); // 白色边框
    } else {
        gl_FragColor = vec4(rampColor.rgb, finalAlpha);

    }

    // gl_FragColor = vec4(1.0,1.0,1.0,1.0);
}
