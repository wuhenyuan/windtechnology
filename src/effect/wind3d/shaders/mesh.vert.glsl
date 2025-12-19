
uniform sampler2D u_particles;
uniform float u_textureSize;
uniform float u_particles_size;
uniform float u_trailLength;

uniform float u_baseheight;
uniform vec3 u_wind_res;
uniform float u_showheight;

attribute float a_index;
varying float v_opacity;
varying vec3 v_particle_pos;


void main() {

    float x = mod(a_index, u_textureSize);
    float y = floor(a_index / u_textureSize);

    vec2 uv = (vec2(x, y) + 0.5) / u_textureSize;
    vec3 pos = texture2D(u_particles,uv).xyz;
    v_particle_pos = pos;

    float trailindex = mod(a_index, u_trailLength);
    v_opacity = 1.0 - (trailindex/ u_trailLength);

    if(v_particle_pos.z > u_showheight / u_wind_res.z){
        v_opacity = 0.0;
    }
    
    float truex = pos.r - 0.5;
    float truey = pos.g - 0.5;
    float truez = pos.b ;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(truex,truey,truez, 1.0);
    gl_PointSize = u_particles_size ;

}

