precision mediump float;
precision highp sampler3D;

uniform sampler3D u_wind;
uniform float u_wind_min;
uniform float u_wind_max;
uniform float u_axios;
uniform float u_axios_value;
uniform vec3 u_wind_res;
uniform float u_opacity;

uniform sampler2D u_color_ramp;
uniform sampler2D u_mask;

varying vec2 vUv;

void main() {
    
    vec3 texCoord = vec3(0.0);
    if(u_axios == 0.0){
        texCoord = vec3(vUv.x,u_axios_value,vUv.y);
    }else{
        texCoord = vec3(u_axios_value,vUv.x,vUv.y);
    }
    vec4 windSample = texture(u_wind, texCoord);
    float speed = windSample.a * u_wind_max;

    if (speed < 0.0001) {
        discard;
    }

    float speed_t = clamp(windSample.a * 0.5, 0.0, 1.0);
    vec2 rampUV = vec2(speed_t, 0.5);
    vec4 rampColor = texture2D(u_color_ramp, rampUV);

    gl_FragColor = vec4(rampColor.rgb, u_opacity);
    // gl_FragColor = vec4(1.0,1.0,1.0,1.0);
}
