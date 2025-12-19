import * as THREE from 'three';
import { ShaderMaterial } from 'three';

export class RenderObstacleWindMaterial extends ShaderMaterial {

    constructor( params ) {

        super( {

            defines: {

                SURFACE_EPSILON: 0.00,
                MAX_STEPS: 500

            },

            uniforms: {
                surface: { value: 0.01 },
                sdfTex: { value: null },
                baseWindTex: { value: null },
                normalStep: { value: new THREE.Vector3() },
                sdfTransformInverse: { value: new THREE.Matrix4() },
                windWorldMatrix: { value: new THREE.Matrix4() },
                u_wind_res: { value: new THREE.Vector2() },
                u_wind_min: {
                    value: new THREE.Vector2()
                },
                u_wind_max: {
                    value: new THREE.Vector2()
                },
                slideThreshold: {
                    value: 0.1,  // 滑行阈值
                },
                blendDistance: {  // 混合距离
                    value: 0.05
                },
                enhanceContinuityEnabled: {  // 流向连续性增强
                    value: false
                },
                handleComplexTopologyEnabled: { // 复杂性处理
                    value: false
                }

            },

            vertexShader: /* glsl */`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}

			`,

            fragmentShader: /* glsl */`
				// 投影裁剪面实现 - 兼容3D流向
precision highp sampler3D;
precision highp sampler2D;

varying vec2 vUv;
uniform vec3 normalStep; // 用于法线计算的步长
uniform vec2 u_wind_res;
uniform vec2 u_wind_min;
uniform vec2 u_wind_max;
uniform sampler3D sdfTex;
uniform sampler2D baseWindTex;
uniform float surface; // 表面阈值
uniform mat4 sdfTransformInverse; 
uniform mat4 windWorldMatrix; // 风矩阵

// 风速查找; 使用手动双线性过滤，根据4个相邻像素进行平滑插值
vec2 lookup_wind(const vec2 uv) {
    vec2 trueuv = vec2(uv.x, uv.y); // 真实的UV坐标
    vec2 px = 1.0 / u_wind_res; // 计算每个像素的大小
    vec2 vc = (floor(trueuv * u_wind_res)) * px; // 计算当前像素的坐标
    vec2 f = fract(trueuv * u_wind_res); // 计算当前像素的偏移量

    // 使用双线性插值获取风速
    vec2 tl = texture2D(baseWindTex, vc).rg; // 左上角像素的风速
    vec2 tr = texture2D(baseWindTex, vc + vec2(px.x, 0)).rg; // 右上角像素的风速
    vec2 bl = texture2D(baseWindTex, vc + vec2(0, px.y)).rg; // 左下角像素的风速
    vec2 br = texture2D(baseWindTex, vc + px).rg; // 右下角像素的风速

    // 返回插值后的风速
    return mix(mix(tl, tr, f.x), mix(bl, br, f.x), f.y);
}

vec2 mixInverse(vec2 a, vec2 b, vec2 result) {
    return (result - a) / (b - a);
}

// 计算表面法线
vec3 calculateNormal(vec3 position) {
    float dx = texture(sdfTex, position + vec3(normalStep.x, 0.0, 0.0)).r - 
               texture(sdfTex, position - vec3(normalStep.x, 0.0, 0.0)).r;
    float dy = texture(sdfTex, position + vec3(0.0, normalStep.y, 0.0)).r - 
               texture(sdfTex, position - vec3(0.0, normalStep.y, 0.0)).r;
    float dz = texture(sdfTex, position + vec3(0.0, 0.0, normalStep.z)).r - 
               texture(sdfTex, position - vec3(0.0, 0.0, normalStep.z)).r;
    
    return normalize(vec3(dx, dy, dz));
}

// 投影向量到平面 - 核心功能
vec3 projectVectorToPlane(vec3 vector, vec3 planeNormal) {
    // 计算向量在法线方向上的分量
    float normalComponent = dot(vector, planeNormal);
    
    // 从向量中减去法线分量，得到平面投影
    return vector - normalComponent * planeNormal;
}

// 将3D向量转换回2D风向
vec2 convertTo2DWind(vec3 vector3D) {
    // 注意：这里假设风场是在xz平面上，y轴向上
    // 根据您的坐标系统可能需要调整
    return vec2(vector3D.x, -vector3D.z);
}

void main() {
    vec2 uv = vUv;
    vec2 windRG = texture(baseWindTex, uv).rg;
    vec2 velocity2 = mix(u_wind_min, u_wind_max, lookup_wind(uv));
    float i = length(velocity2);
    vec2 stepDir = normalize(velocity2); // 步进方向
    
    // 获取3D位置
    vec4 vwPos = windWorldMatrix * vec4(uv - 0.5, 0.0, 1.0);
    vec3 voxelUv = (sdfTransformInverse * vwPos).xyz + vec3(0.5, 0.5, 0.5);
    
    // 获取SDF距离
    float distanceToSurface = texture(sdfTex, voxelUv).r;
    
    // 检查是否在有效范围内
    if (voxelUv.x > 0. && voxelUv.x < 1. && voxelUv.z > 0. && voxelUv.z < 1.) {
        if (distanceToSurface < 1.0) {
            if (distanceToSurface < -0.01) {
                // 内部无风
                windRG = vec2(0.0);
                // discard;
            } else {
                // 计算表面法线
                vec3 normal = calculateNormal(voxelUv);

                // 将2D风向转换为3D向量 (与您原代码保持一致)
                vec3 wind3D = vec3(stepDir.x, 0.0, -stepDir.y);

                // 投影到表面切平面 - 新的投影方法
                vec3 projectedWind = projectVectorToPlane(wind3D, normal);

                // 如果投影后长度太小，找一个合适的切平面方向
                if (length(projectedWind) < 0.001) {
                    // 创建一个垂直于法线的任意向量
                    vec3 arbitrary = abs(normal.x) > 0.5 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
                    projectedWind = normalize(cross(normal, arbitrary));
                } else {
                    projectedWind = normalize(projectedWind);
                }

                // 保持原始风速大小
                projectedWind *= i;

                // 转换回2D风向
                vec2 tangent = convertTo2DWind(projectedWind);

                // 映射回纹理空间
                windRG = mixInverse(u_wind_min, u_wind_max, tangent);
            }
        }
    }
    if (length(windRG) > 0.000001) {
        gl_FragColor = vec4(windRG, 0.0, 1.0);
    }
    


}


			`

        } );

        this.setValues( params );

    }

}
