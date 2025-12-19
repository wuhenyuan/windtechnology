void debug(float v) {
    gl_FragColor = vec4(vec3(v), 1.0);
    return;
}

void debug(vec2 v) {
    gl_FragColor = vec4(v, 0.0, 1.0);
    return;
}

void debug(vec3 v) {
    gl_FragColor = vec4(v, 1.0);
    return;
}

void debug(vec4 v) {
    gl_FragColor = v;
    return;
}
#define DEBUG(x) debug(x); return;
