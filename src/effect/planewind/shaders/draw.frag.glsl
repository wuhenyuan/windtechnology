precision mediump float;
precision highp sampler3D;

varying vec2 v_particle_pos;      // XY 平面坐标，用于查询

uniform sampler3D u_wind;         // RGBA: XYZ方向 + 速度模长（归一化）
uniform float u_wind_max;         // 最大风速，用于还原真实速度
uniform sampler2D u_color_ramp;
uniform sampler2D u_terrain;

void main() {
    vec4 terrcolor = texture2D(u_terrain,v_particle_pos);

    vec3 texCoord = vec3(v_particle_pos.x,v_particle_pos.y, terrcolor.r +0.01);
    // vec4 maskrgba = texture2D(u_mask,v_particle_pos);
    // 从体贴图中采样
    vec4 windSample = texture(u_wind, texCoord);
    vec2 uvsample = windSample.rg * 2.0 - 1.0;
    float xyzspeed = windSample.a * u_wind_max;                // 恢复真实风速
    float speed = xyzspeed * length(uvsample);


    // 归一化风速，用于颜色查表
    // float speed_t = clamp(speed / 24.0, 0.0, 1.0);
    float speed_t = clamp(windSample.a, 0.0, 1.0);
    // 用 speed_t 查找颜色 ramp
    vec2 ramp_pos = vec2(
        floor(16.0 * speed_t) / 16.0,
        fract(16.0 * speed_t)
    );
    vec4 rampColor = texture2D(u_color_ramp, ramp_pos);

        // 如果风速为 0，则透明
    if (abs(uvsample.x) < 0.004 && abs(uvsample.y) < 0.004) {
        rampColor = rampColor * 0.0;
    }


    // gl_FragColor = rampColor;
    gl_FragColor = vec4(1.0);
    // gl_FragColor = vec4(texture2D(u_wind, v_particle_pos).rg,0.0,1.0);
}
