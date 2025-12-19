uniform sampler2D u_positionTextures[5];
uniform float u_textureSize;
uniform float u_particles_size;
uniform float u_xmax;
uniform float u_xmin;
uniform float u_ymax;
uniform float u_ymin;

attribute float a_index;
attribute float a_trailIndex;
attribute float a_opacity;
varying float v_alpha;
varying float v_opacity;
varying vec2 v_particle_pos;


vec4 decode(sampler2D tex, float index, float size) {
    float x = mod(index, size);
    float y = floor(index / size);
    vec2 uv = (vec2(x, y) + 0.5) / size;
    vec4 c = texture2D(tex, uv);
    float px = c.r;
    float py = c.g;
    v_particle_pos = vec2(px,py);
    return c; // 你可以改为三维值
}

void main() {
    vec4 pos;
    int tIndex = int(a_trailIndex);

    vec4 pos1 = decode(u_positionTextures[0], a_index, u_textureSize);
    vec4 pos2 = decode(u_positionTextures[1], a_index, u_textureSize);
    vec4 pos3 = decode(u_positionTextures[2], a_index, u_textureSize);
    vec4 pos4 = decode(u_positionTextures[3], a_index, u_textureSize);
    vec4 pos5 = decode(u_positionTextures[4], a_index, u_textureSize);
    if (tIndex == 0) {
        pos = pos1;
    } else if (tIndex == 1) {
        pos = pos2;
    } else if (tIndex == 2) {
        pos = pos3;
    } else if (tIndex == 3) {
        pos = pos4;
    } else {
        pos = pos5;
    }
    v_alpha = 1.0 - a_trailIndex / 5.0;
    v_opacity = a_opacity;
    if(pos1.a != pos2.a){
        v_opacity = 0.0;
    }
    if(pos2.a != pos3.a){
        v_opacity = 0.0;
    }
    if(pos3.a != pos4.a){
        v_opacity = 0.0;
    }
    if(pos4.a != pos5.a){
        v_opacity = 0.0;
    }

    gl_PointSize = u_particles_size;
    float truex = pos.r * (u_xmax-u_xmin) + u_xmin;
    float truey = pos.g * (u_ymax-u_ymin) + u_ymin;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(truex,truey,0.0, 1.0);
}