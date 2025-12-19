// precision mediump float;

// attribute vec2 a_pos;

// varying vec2 v_tex_pos;

// void main() {
//     v_tex_pos = a_pos;
//     gl_Position = vec4(a_pos,0, 1);
// }
precision mediump float;

attribute vec2 a_pos;

uniform float u_particles_res;
varying vec2 v_tex_pos;


void main() {
    // v_tex_pos = a_pos;

        
    vec2 grid_uv = floor(a_pos * u_particles_res) / u_particles_res;
    v_tex_pos = grid_uv + (0.5 / u_particles_res); // 固定值，不再变化

    gl_Position = vec4(a_pos * 2.0 - 1.0, 0.0, 1.0); // 转换 [0,1] 到 [-1,1]
}