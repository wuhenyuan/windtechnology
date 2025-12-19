
attribute vec3 coors;
attribute vec2 a_uv;
varying vec3 v_coor;
varying vec2 vUv;

void main() {


    // 可选：设置透明度/衰减
    v_coor = vec3(coors.x,1.0-coors.y,coors.z);
    vUv = a_uv;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}

