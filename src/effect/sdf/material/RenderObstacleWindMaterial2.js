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
                // projectionInverse: { value: new THREE.Matrix4() },
                // worldMatrix: { value: new THREE.Matrix4() },
                // inverseBoundsMatrix: { value: new THREE.Matrix4() },
            },

            vertexShader: /* glsl */`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}

			`,

            fragmentShader: /* glsl */`
				precision highp sampler3D;
				precision highp sampler2D;
				//precision highp float;

				varying vec2 vUv;
				uniform vec3 normalStep; // 用于法线计算的步长
				uniform vec2 u_wind_res;
				uniform vec2 u_wind_min;
				uniform vec2 u_wind_max;
				uniform sampler3D sdfTex;
				uniform sampler2D baseWindTex;
				uniform float surface; // 表面阈值
                uniform mat4 sdfTransformInverse; 
                // uniform mat4 worldMatrix; // 世界矩阵
                // uniform mat4 inverseBoundsMatrix; // 体逆矩阵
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
                

				void main() {
				    vec2 uv = vUv;
                    vec2 velocity = texture(baseWindTex, uv).rg;
                    // vec2 velocity2 = lookup_wind(uv);
                    vec2 velocity2 = mix(u_wind_min, u_wind_max, lookup_wind(uv));
                    float i = length(velocity2);
                    vec2 stepDir = normalize(velocity2); // 步进方向
                    float layer = 0.0;
                    vec4 vwPos = windWorldMatrix * vec4(uv - 0.5, 0.0, 1.0);
					// vec3 sdfUv3 = (inverse(inverseBoundsMatrix) * vec4(sdfuv2.x, layer, -sdfuv2.y, 1.0)).xyz + vec3(0.5, layer, 0.5);
					// vec3 voxelUv = (sdfTransformInverse * vwPos).xyz + vec3(0.5, 0.5, 0.0);
					vec3 voxelUv = (sdfTransformInverse * vwPos).xyz + vec3(0.5, 0.5, 0.5);
					// if (voxelUv.x > 0.0 && voxelUv.x < 1.0 && voxelUv.y > 0.0 && voxelUv.y < 1.0) {
                    //       float distanceToSurface = texture(sdfTex, voxelUv).r;
                    //       if (distanceToSurface < 0.001) {
                    //         velocity = vec2(0.0); // 内部无风
                    //       }
                    // }
                    
                    // float margin = 0.1;
                    // if (
                    //     voxelUv.x > -margin && voxelUv.x < 1.0 + margin &&
                    //     voxelUv.y > -margin && voxelUv.y < 1.0 + margin &&
                    //     (voxelUv.x < 0.0 || voxelUv.x > 1.0 || voxelUv.y < 0.0 || voxelUv.y > 1.0)
                    // ) {
                    //     // velocity = vec2(1.0);
                    //     // 光线步进
                    //     vec2 localPoint = voxelUv + stepDir * margin / 10.;
                    //     for (int i = 0; i < MAX_STEPS; i++) {
                    //         float d = sdf(pos); // 到SDF体表的距离
                    //         if (d < nearDist) {
                    //             // 很接近体素表面，改变流向（比如用法线方向，也可以自定义）
                    //             velocity = normalDirection(pos);
                    //             break; // 也可以不break
                    //         }
                    //         // 步进
                    //         pos += stepDir * d; // 也可以用固定步长
                    //     }
                    // }
                    // (sdfTransformInverse * vwPos).xyz ==> [-0.5,0.5]
					// // 11
					// vec3 voxelUv = (sdfTransformInverse * vwPos).xyz + vec3(0.5);
					float distanceToSurface = texture(sdfTex, voxelUv).r;
					float delta = 0.01;
                    float attenuation = smoothstep(0.0, delta, distanceToSurface); // 越靠近边界越衰减
                    // if (distanceToSurface < 0.001) velocity = vec2(0.0); // 内部无风
                    // if (distanceToSurface< 0.01) {
                    //     float dx = texture(sdfTex, voxelUv + vec3(normalStep.x, 0.0, 0.0)).r - texture(sdfTex, voxelUv - vec3(normalStep.x, 0.0, 0.0)).r;
                    //     float dy = texture(sdfTex, voxelUv + vec3(0.0, normalStep.y, 0.0)).r - texture(sdfTex, voxelUv - vec3(0.0, normalStep.y, 0.0)).r;
                    //     float dz = texture(sdfTex, voxelUv + vec3(0.0, 0.0, normalStep.z)).r - texture(sdfTex, voxelUv - vec3(0.0, 0.0, normalStep.z)).r;
                    //     vec3 normal = normalize(vec3(dx, dy, dz)); 
                    //     // vec2 tA = vec2(-normal.y, normal.x);
                    //     // vec2 tB = vec2(normal.y, -normal.x);
                    //     // float dotA = dot(velocity, tA);
                    //     // float dotB = dot(velocity, tB);
                    //     // vec2 tangent = dotA > dotB ? tA : tB;
                    //     // tangent = normalize(tangent);
                    //
                    //     vec3 v = vec3(stepDir, 0.0);
                    //     vec2 t = vec2(-normal.y, normal.x);           // 任意切线
                    //     float side = sign(cross(normal, v).z);
                    //     vec2 tangent = t * side;
                    //
                    //     tangent*=i;
                    //
                    //     velocity = mixInverse(u_wind_min, u_wind_max, tangent);
                    //
                    // }
                    if (voxelUv.x > 0. && voxelUv.x < 1. && voxelUv.z > 0. && voxelUv.z < 1.) {
                     if (distanceToSurface< 1.0) {
                        if (distanceToSurface < -0.01) {
                            velocity = vec2(0.0);
                        } else {
                            float dx = texture(sdfTex, voxelUv + vec3(normalStep.x, 0.0, 0.0)).r - texture(sdfTex, voxelUv - vec3(normalStep.x, 0.0, 0.0)).r;
                            float dy = texture(sdfTex, voxelUv + vec3(0.0, normalStep.y, 0.0)).r - texture(sdfTex, voxelUv - vec3(0.0, normalStep.y, 0.0)).r;
                            float dz = texture(sdfTex, voxelUv + vec3(0.0, 0.0, normalStep.z)).r - texture(sdfTex, voxelUv - vec3(0.0, 0.0, normalStep.z)).r;
                            vec3 normal = normalize(vec3(dx, dy, dz)); 
                            // Z
                            // vec3 v = vec3(stepDir, 0.0);
                            // vec2 t = vec2(-normal.y, normal.x);           // 任意切线
                            // float side = sign(cross(normal, v).z);
                            // vec2 tangent = t * side;
                            // Y
                            vec3 v = vec3(stepDir.x, 0.0, -stepDir.y);
                            vec2 t = vec2(normal.z, normal.x);           // 任意切线
                            float side = sign(cross(normal, v).y);
                            vec2 tangent = t * side * 1.0;
                            // tangent.
    
    
                            tangent*=i;
    
                            velocity = mixInverse(u_wind_min, u_wind_max, tangent);
                        }
                        

                    }
                    }
                    
                    // 体素内
                //    if (voxelUv.x > 0. && voxelUv.x < 1. && voxelUv.z > 0. && voxelUv.z < 1.) {
                //     if (distanceToSurface < 0.0 && distanceToSurface > -0.3) {
                //         // SDF梯度法线
                //         float dx = texture(sdfTex, voxelUv + vec3(normalStep.x, 0.0, 0.0)).r - texture(sdfTex, voxelUv - vec3(normalStep.x, 0.0, 0.0)).r;
                //         float dy = texture(sdfTex, voxelUv + vec3(0.0, normalStep.y, 0.0)).r - texture(sdfTex, voxelUv - vec3(0.0, normalStep.y, 0.0)).r;
                //         float dz = texture(sdfTex, voxelUv + vec3(0.0, 0.0, normalStep.z)).r - texture(sdfTex, voxelUv - vec3(0.0, 0.0, normalStep.z)).r;
                //         vec3 normal = normalize(vec3(dx, dy, dz)); 
                //
                //         // // 利用法线和up构造切线
                //         // vec3 up = vec3(0,1,0);
                //         // vec3 tangent = normalize(cross(normal, up));
                //         // // 如果normal和up几乎平行，选一个其他方向
                //         // if (length(tangent) < 0.01) {
                //         //     tangent = normalize(cross(normal, vec3(1,0,0)));
                //         // }
                //         //
                //         // float side = sign(dot(up, cross(normal, tangent)));
                //         //
                //         // tangent *= side * 2.0; // i是步长/方向参数
                //         //
                //         // velocity = mixInverse(u_wind_min, u_wind_max, tangent.xz); 
                //
                //
                //         vec3 v = vec3(stepDir.x, 0.0, -stepDir.y);
                //         vec2 t = vec2(normal.z, normal.x);           // 任意切线
                //         float side = sign(cross(normal, v).y);
                //         vec2 tangent = t * side * 2.0;
                //         velocity = mixInverse(u_wind_min, u_wind_max, tangent); 
                //     }
                // }
                
//                     if (voxelUv.x > 0. && voxelUv.x < 1. && voxelUv.z > 0. && voxelUv.z < 1.) {
//     if (distanceToSurface < 0.0 && distanceToSurface > -0.3) {
//                     float dx = texture(sdfTex, voxelUv + vec3(normalStep.x, 0.0, 0.0)).r - texture(sdfTex, voxelUv - vec3(normalStep.x, 0.0, 0.0)).r;
//                         float dy = texture(sdfTex, voxelUv + vec3(0.0, normalStep.y, 0.0)).r - texture(sdfTex, voxelUv - vec3(0.0, normalStep.y, 0.0)).r;
//                         float dz = texture(sdfTex, voxelUv + vec3(0.0, 0.0, normalStep.z)).r - texture(sdfTex, voxelUv - vec3(0.0, 0.0, normalStep.z)).r;
//                         vec3 normal = normalize(vec3(dx, dy, dz)); 
//                         // Z
//                         // vec3 v = vec3(stepDir, 0.0);
//                         // vec2 t = vec2(-normal.y, normal.x);           // 任意切线
//                         // float side = sign(cross(normal, v).z);
//                         // vec2 tangent = t * side;
//                         // Y
//                         vec3 v = vec3(stepDir.x, 0.0, -stepDir.y);
//                         vec2 t = vec2(normal.z, normal.x);           // 任意切线
//                         float side = sign(cross(normal, v).y);
//                         vec2 tangent = t * side * 2.0;
//                         // tangent.
//
//
//                         tangent*=i;
//
//                         velocity = mixInverse(u_wind_min, u_wind_max, tangent);
//     }
// }

                    // if (distanceToSurface< -0.3 && voxelUv.x > 0. && voxelUv.x < 1. && voxelUv.y > 0. && voxelUv.y < 1.) velocity = vec2(0.);
                    
                    // if (distanceToSurface < 0.001) velocity = vec2(0.0); // 内部无风
                    
                    // if (distanceToSurface < -0.01) velocity = vec2(0.0); // 内部无风
                    
                    // else 
                    // if (distanceToSurface < 0.2) {
                    //     float dx = texture(sdfTex, voxelUv + vec3(normalStep.x, 0.0, 0.0)).r - texture(sdfTex, voxelUv - vec3(normalStep.x, 0.0, 0.0)).r;
                    //     float dy = texture(sdfTex, voxelUv + vec3(0.0, normalStep.y, 0.0)).r - texture(sdfTex, voxelUv - vec3(0.0, normalStep.y, 0.0)).r;
                    //     float dz = texture(sdfTex, voxelUv + vec3(0.0, 0.0, normalStep.z)).r - texture(sdfTex, voxelUv - vec3(0.0, 0.0, normalStep.z)).r;
                    //     vec3 normal = normalize(vec3(dx, dy, dz)); 
                    //     // 切线
                    //     vec2 tA = vec2(-normal.y, normal.x);
                    //     vec2 tB = vec2(normal.y, -normal.x);
                    //     float dotA = dot(velocity, tA);
                    //     float dotB = dot(velocity, tB);
                    //     vec2 tangent = dotA > dotB ? tA : tB;
                    //     float blend = 1.0 - attenuation; //越靠近边缘越接近tangent
                    //     velocity = mix(velocity, tangent, blend);
                    //     // 添加衰减
                    //     velocity *= attenuation;
                    // }
                    
                    // 2
                    
                    
                    
                    // if (voxelUv.x < 0.|| voxelUv.x > 1.) velocity = vec2(0.,0.);
                    // if (voxelUv.y < 0.|| voxelUv.y > 1.) velocity = vec2(0.,0.);
                    // -2.8580093383789062 11.397956848144531
                    // float ratio = (distanceToSurface - -2.8580093383789062)/(11.397956848144531 - -2.8580093383789062);
                    float ratio = smoothstep(-3.423731803894043, 9.703329086303711, distanceToSurface);
                    gl_FragColor = vec4(velocity, 0.0, 1.0);
                    // gl_FragColor = vec4(0.0, ratio, 0.0, 1.0);
                    // gl_FragColor = vec4(ratio, 0.0, 0.0, 1.0);
                    
                    // if (all(equal(velocity, velocity2))) {
                    //     gl_FragColor = vec4(1.0,0.0, 0.0, 1.0);
                    // } else {
                    //     gl_FragColor = vec4(0.0,0.0, 0.0, 1.0);
                    // }
				}
			`

        } );

        this.setValues( params );

    }

}
