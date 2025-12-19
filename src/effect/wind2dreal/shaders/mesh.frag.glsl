precision mediump float;
precision highp sampler3D;

varying float v_opacity;
varying vec2 v_particle_pos;      // XY 平面坐标，用于查询

uniform sampler3D u_wind;         // RGBA: XYZ方向 + 速度模长（归一化）
uniform float u_wind_max;         // 最大风速，用于还原真实速度
uniform sampler2D u_color_ramp;
uniform sampler2D u_mask;
uniform float u_show_alt;
uniform int u_colorful;         // 是否使用颜色
uniform vec3 u_wind_res;
uniform float u_show_opacity;     
uniform vec3 u_wind_defcolor;     

void main() {
    // 组装出 3D 贴图的 UVW 坐标
    float z = u_show_alt / u_wind_res.z;
    vec3 texCoord = vec3(v_particle_pos.x,v_particle_pos.y, z);
    vec4 maskrgba = texture2D(u_mask,v_particle_pos);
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
        rampColor.a = 0.0;
    }

    if (u_colorful == 0) {
        gl_FragColor = vec4(u_wind_defcolor,rampColor.a * v_opacity * 0.4* maskrgba.a * u_show_opacity); // 灰白
    } else {
        gl_FragColor = vec4(rampColor.rgb, rampColor.a * v_opacity * 0.4 * maskrgba.a * u_show_opacity); // 彩色
    }
    // gl_FragColor = vec4(rampColor.rgb, rampColor.a * v_opacity * 0.4);
    
}
