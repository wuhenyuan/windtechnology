precision mediump float;
precision highp sampler3D;

varying float v_opacity;
varying vec3 v_particle_pos;

uniform sampler3D u_wind;
uniform float u_wind_max;
uniform sampler2D u_color_ramp;
uniform sampler2D u_mask;
uniform int u_colorful; 
uniform float u_show_opacity; 





float isZero(vec3 v) {
    return step(length(v), 0.001);
}


void main() {
    vec4 windRGB = texture(u_wind,v_particle_pos);

    float speed = windRGB.a * u_wind_max;
    // float speed_t = clamp(speed / 24.0, 0.0, 1.0);
    float speed_t = clamp(windRGB.a, 0.0, 1.0);
    vec2 ramp_pos = vec2(
        floor(16.0 * speed_t) / 16.0,
        fract(16.0 * speed_t)
    );
    vec4 maskcolor = texture2D(u_mask,v_particle_pos.xy);
    vec4 rampColor = texture2D(u_color_ramp, ramp_pos);

    float sampleOpacity = 1.0;
    if(speed_t < 0.0001){
        sampleOpacity = 0.0;
    }

    if (u_colorful == 0) {
        gl_FragColor = vec4(1.0,1.0,1.0,  u_show_opacity * sampleOpacity * maskcolor.a * v_opacity); // 灰白
    } else {
        gl_FragColor = vec4(rampColor.rgb, u_show_opacity * sampleOpacity * maskcolor.a * v_opacity);
    }

    // if (u_colorful == 0) {
    //     gl_FragColor = vec4(1.0,1.0,1.0,   sampleOpacity *maskcolor.a *u_show_opacity * v_opacity); // 灰白
    // } else {
    //     gl_FragColor = vec4(rampColor.rgb, sampleOpacity * maskcolor.a *u_show_opacity * v_opacity);
    // }
}
