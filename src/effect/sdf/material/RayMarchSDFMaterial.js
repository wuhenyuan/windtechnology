import { ShaderMaterial, Matrix4, Vector3 } from 'three';

export class RayMarchSDFMaterial extends ShaderMaterial {

    constructor(params) {
        super({
            // 定义材质属性
            defines: {
                MAX_STEPS: 500, // 最大光线步数
                SURFACE_EPSILON: 0.001, // 确定表面接近的微小值
            },

            uniforms: {
                surface: { value: 0 }, // 表面水平
                sdfTex: { value: null }, // 存储SDF数据的3D纹理
                normalStep: { value: new Vector3() }, // 法线计算的步长
                projectionInverse: { value: new Matrix4() }, // 投影矩阵的逆
                sdfTransformInverse: { value: new Matrix4() }, // SDF变换矩阵的逆
            },

            vertexShader: /* glsl */`
                varying vec2 vUv; // 传递UV坐标到片段着色器

                void main() {
                    vUv = uv; // 将UV赋值给varying变量
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); // 计算gl_Position
                }
            `,

            fragmentShader: /* glsl */`
                precision highp sampler3D; // 设置3D纹理采样的精度

                varying vec2 vUv; // 从顶点着色器获取UV坐标

                uniform float surface; // 表面阈值
                uniform sampler3D sdfTex; // SDF纹理
                uniform vec3 normalStep; // 用于法线计算的步长
                uniform mat4 projectionInverse; // 投影矩阵的逆
                uniform mat4 sdfTransformInverse; // SDF变换矩阵的逆

                #include <common> // 包含常用的GLSL工具

                // 计算光线与盒子边界的距离
                vec2 rayBoxDist(vec3 boundsMin, vec3 boundsMax, vec3 rayOrigin, vec3 rayDir) {
                    vec3 t0 = (boundsMin - rayOrigin) / rayDir; // 计算入射点
                    vec3 t1 = (boundsMax - rayOrigin) / rayDir; // 计算出射点
                    vec3 tmin = min(t0, t1); // 最小入射点
                    vec3 tmax = max(t0, t1); // 最大出射点

                    float distA = max(max(tmin.x, tmin.y), tmin.z); // 到入射点的距离
                    float distB = min(tmax.x, min(tmax.y, tmax.z)); // 到出射点的距离

                    float distToBox = max(0.0, distA); // 确保非负距离 到接触点距离
                    float distInsideBox = max(0.0, distB - distToBox); // 盒子内部的距离
                    return vec2(distToBox, distInsideBox); // 返回两种距离 distToBox到包围盒接触距离 distInsideBox射线在包围盒上穿过距离
                }

                void main() {
                    // 获取SDF盒子变换的逆
                    mat4 sdfTransform = inverse(sdfTransformInverse);

                    // 将UV转换为裁剪空间以进行光线变换 [-1,1]
                    vec2 clipSpace = 2.0 * vUv - vec2(1.0);

                    // 获取世界光线方向
                    vec3 rayOrigin = vec3(0.0); // 光线原点为相机位置
                    // z=-1,从远裁剪面开始
                    vec4 homogenousDirection = projectionInverse * vec4(clipSpace, -1.0, 1.0); // 转换为齐次坐标
                    vec3 rayDirection = normalize(homogenousDirection.xyz / homogenousDirection.w); // 归一化光线方向（相机空间）

                    // 将光线变换到SDF边界的局部坐标
                    vec3 sdfRayOrigin = (sdfTransformInverse * vec4(rayOrigin, 1.0)).xyz; // 变换光线原点
                    vec3 sdfRayDirection = normalize((sdfTransformInverse * vec4(rayDirection, 0.0)).xyz); // 变换光线方向

                    // 在局部盒子空间中查找光线是否与盒子边界相交
                    vec2 boxIntersectionInfo = rayBoxDist(vec3(-0.5), vec3(0.5), sdfRayOrigin, sdfRayDirection);
                    float distToBox = boxIntersectionInfo.x; // 到盒子的距离
                    float distInsideBox = boxIntersectionInfo.y; // 盒子内部的距离
                    bool intersectsBox = distInsideBox > 0.0; // 检查是否相交 穿行距离>0 true

                    gl_FragColor = vec4(0.0); // 初始化片段颜色
                    if (intersectsBox) {
                        // 在世界空间中查找表面点
                        bool intersectsSurface = false; // 表面相交标志
                        // sdfRayOrigin + sdfRayDirection * (distToBox) 到接触面 +1e-5 进入内部
                        vec4 localPoint = vec4(sdfRayOrigin + sdfRayDirection * (distToBox + 1e-5), 1.0); // 步进后的局部点
                        vec4 point = sdfTransform * localPoint; // 将点转化为世界空间

                        // 光线行进
                        for (int i = 0; i < MAX_STEPS; i++) {
                            // SDF盒子从-0.5扩展到0.5
                            // 转换到局部边界空间[0, 1]并检查是否在边界内
                            vec3 uv = (sdfTransformInverse * point).xyz + vec3(0.5);
                            if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 || uv.z < 0.0 || uv.z > 1.0) {
                                break; // 如果超出边界，则退出
                            }

                            // 获取到表面的距离，如果接近表面则退出循环
                            float distanceToSurface = texture(sdfTex, uv).r - surface;
                            if (distanceToSurface < SURFACE_EPSILON) {
                                intersectsSurface = true; // 设置标志为相交
                                break; // 退出光线行进循环
                            }

                            // 步进光线
                            point.xyz += rayDirection * abs(distanceToSurface); // 沿光线方向移动
                        }

                        // 查找表面法线
                        if (intersectsSurface) {
                            // 计算表面法线
                            vec3 uv = (sdfTransformInverse * point).xyz + vec3(0.5);
                            float dx = texture(sdfTex, uv + vec3(normalStep.x, 0.0, 0.0)).r - texture(sdfTex, uv - vec3(normalStep.x, 0.0, 0.0)).r;
                            float dy = texture(sdfTex, uv + vec3(0.0, normalStep.y, 0.0)).r - texture(sdfTex, uv - vec3(0.0, normalStep.y, 0.0)).r;
                            float dz = texture(sdfTex, uv + vec3(0.0, 0.0, normalStep.z)).r - texture(sdfTex, uv - vec3(0.0, 0.0, normalStep.z)).r;
                            vec3 normal = normalize(vec3(dx, dy, dz)); // 归一化法线向量

                            // 计算基本的光照效果
                            vec3 lightDirection = normalize(vec3(1.0)); // 光源方向
                            float lightIntensity =
                                saturate(dot(normal, lightDirection)) + // 漫反射光照
                                saturate(dot(normal, -lightDirection)) * 0.05 + // 背光效果
                                0.1; // 环境光
                            gl_FragColor.rgb = vec3(lightIntensity); // 根据光照强度设置RGB颜色
                            gl_FragColor.a = 1.0; // 设置alpha为完全不透明
                        }
                    }

                    #include <colorspace_fragment> // 包含颜色空间处理
                }
            `
        });

        this.setValues(params); // 设置其他参数
    }
}
