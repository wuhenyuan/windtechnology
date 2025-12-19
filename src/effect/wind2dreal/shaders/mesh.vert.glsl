uniform sampler2D u_particles;
uniform float u_textureSize;
uniform float u_particles_size;
uniform float u_height;
uniform float u_trailLength;

attribute float a_index;
varying float v_opacity;
varying vec2 v_particle_pos;

void main() {
    float x = mod(a_index, u_textureSize);
    float y = floor(a_index / u_textureSize);

    vec2 uv = (vec2(x, y) + 0.5) / u_textureSize;
    vec3 pos = texture2D(u_particles,uv).xyz;
    // vec3 pos = vec3(position.x,position.y,position.z);

    v_particle_pos = pos.xy;
    // v_particle_pos = vec2(0.5,0.5);

    // 可选：设置透明度/衰减
    float trailindex = mod(a_index, u_trailLength);
    v_opacity = 1.0 - (trailindex/ u_trailLength);
    // v_opacity = 1.0;

    float truex = pos.x - 0.5;
    float truey = pos.y - 0.5;
    float truez = u_height;
    gl_PointSize = u_particles_size;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(truex,truey,truez, 1.0);
}

