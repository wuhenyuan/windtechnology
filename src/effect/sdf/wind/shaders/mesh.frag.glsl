precision mediump float;

uniform sampler2D u_wind;
uniform vec2 u_wind_min;
uniform vec2 u_wind_max;
uniform sampler2D u_color_ramp;

varying float v_alpha;
varying float v_opacity;
varying vec2 v_particle_pos;

void main() {
    vec2 windRG = texture2D(u_wind, v_particle_pos).rg;
    // 计算速度与归一化速度值
    vec2 velocity = mix(u_wind_min, u_wind_max, windRG);
    float speed_t = length(velocity) / length(u_wind_max);

    // color ramp 查表
    vec2 ramp_pos = vec2(
        floor(16.0 * speed_t) / 16.0,
        fract(16.0 * speed_t)
    );
    vec4 rampColor = texture2D(u_color_ramp, ramp_pos);

    // 当风场 RG 都为 0 时，置 alpha=0
    if (windRG.x == 0.0 && windRG.y == 0.0) {
        rampColor.a = 0.0;
    }
    if (v_opacity < 0.96) discard;
    gl_FragColor = vec4(rampColor.rgb,rampColor.a * v_alpha * v_opacity); // 渐变透明度
}