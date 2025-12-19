precision mediump float;

attribute vec2 a_pos;

varying vec2 v_tex_pos;

void main() {
    v_tex_pos = a_pos;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1);
}
