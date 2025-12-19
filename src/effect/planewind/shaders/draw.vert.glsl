precision mediump float;

attribute float a_index;

uniform sampler2D u_particles;
uniform float u_particles_res;
uniform float u_particles_size;

varying vec2 v_particle_pos;

void main() {
    float x = mod(a_index, u_particles_res);
    float y = floor(a_index / u_particles_res);

    vec2 uv = (vec2(x, y) + 0.5) / u_particles_res;
    vec4 color = texture2D(u_particles, uv);

    // decode current particle position from the pixel's RGBA value
    v_particle_pos = vec2(color.r ,color.g);

    float truex = (color.r - 0.5) *2.0;
    float truey = (color.g - 0.5) *2.0;
    float truez = 0.0;
    gl_PointSize = u_particles_size;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(truex,truey,truez, 1.0);
}
