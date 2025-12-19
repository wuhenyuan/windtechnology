precision highp sampler3D;
precision highp sampler2D;
// vertex.glsl
// attribute vec3 position;
// attribute mat4 instanceMatrix;

// uniform mat4 modelMatrix;
// uniform mat4 viewMatrix;
// uniform mat4 modelViewMatrix;
// uniform mat4 projectionMatrix;

varying vec3 vLocalPosition;
varying vec4 vWindData;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vDir;

uniform sampler3D uWindMap;
uniform sampler2D uBarbMap;
uniform float uClip;

#include '../common.glsl'

void main() {
    vUv = uv;
    vLocalPosition = instanceMatrix[3].xyz;
    vWindData = texture(uWindMap, vLocalPosition + 0.5);

    int id = int(vWindData.a * 12.);
    float isnull = step(0.0001,vWindData.a);
    id = min(11,id);
    int uvId = int(uv.x * 12.);
    if (id != uvId || vWindData.a < uClip || isnull == 0.) { // clip
        gl_Position = vec4(0., 0., 0., -2.);
        return;
    };

    // 构建世界偏移矩阵
    mat4 worldTransform = modelMatrix * instanceMatrix;
    mat4 normalMat = mat4(1.);
    worldTransform[0] = normalMat[0];
    worldTransform[1] = normalMat[1];
    worldTransform[2] = normalMat[2];

    // 构建旋转矩阵
    vec3 xDir = vWindData.xyz;
    xDir = normalize(xDir * 2.0 - 1.0);
    // xDir = normalize(vec3(0.1, 0., 1.));
    vec3 zDir = vec3(0.0, 0.0, 1.0);
    vec3 yDir = cross(xDir, zDir);
    yDir = normalize(yDir);
    zDir = cross(yDir, xDir);
    zDir = normalize(zDir);
    mat3 windRotMat = mat3(xDir, yDir, zDir);

    vNormal = windRotMat * normal;
    vDir = xDir;

    gl_Position = projectionMatrix * viewMatrix * worldTransform * mat4(windRotMat) * vec4(position, 1.0);
}
