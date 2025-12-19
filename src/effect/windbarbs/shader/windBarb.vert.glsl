//
precision highp float;
precision highp sampler3D;

attribute vec4 tangent;

varying vec3 vLocalPosition;
varying vec2 vUv;

varying vec3 vNormal;
varying vec3 vTangent;

// uniform sampler3D uWindMap;
// uniform sampler2D uPositionMap;

void main() {
	// 传递局部空间坐标到片元着色器
    vLocalPosition = position;

    // 传递 UV 坐标到片元着色器
    vUv = uv;
    vNormal = normal;
    vTangent = tangent.xyz;

	// 标准变换
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);

}