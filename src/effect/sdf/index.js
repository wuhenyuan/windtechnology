import * as THREE from 'three';
// import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { GenerateMeshBVHWorker} from "./worker/GenerateMeshBVHWorker";
import { StaticGeometryGenerator } from 'three-mesh-bvh/src/utils/StaticGeometryGenerator.js'
import { MeshBVHHelper } from 'three-mesh-bvh/src/objects/MeshBVHHelper.js'
import { GenerateSDFMaterial} from "./material/GenerateSDFMaterial";
import { RenderSDFLayerMaterial } from "./material/RenderSDFLayerMaterial";
import { RayMarchSDFMaterial } from "./material/RayMarchSDFMaterial";
import { RenderObstacleWindMaterial } from "./material/RenderObstacleWindMaterial";

// import { MeshBVH } from 'three-mesh-bvh';
import { GUI } from "lil-gui";


const params = {
    gpuGeneration: true,
    resolution: 75,
    margin: 0.2,
    regenerate: () => sdf.updateSDF(),
    // mode: 'raymarching',
    mode: 'geometry',
    layer: 0,
    surface: 0.1,
    enableRendering: true,
    updateWindMap: () => sdf.updateWindMap()
};


let gui;
const inverseBoundsMatrix = new THREE.Matrix4();
let testMesh, deltaX,deltaY,deltaZ, controls2, orbit;

const setting = {
    roughness: 0.09,
    metalness: 1.0,
    opacity: 0.4,
    threshold: 0,
    strength: 0.08,
    radius: 0.0,
    postProcess: false
};

export default class SdfManager {
    constructor({renderer, scene, camera, object, controls, windFlow}) {
        this.renderer = renderer;
        this.scene = scene;
        this.camera = camera;
        this.windFlow = windFlow;
        this.controls = controls;
        // this.transformControls = new TransformControls( camera, renderer.domElement );

        this.boxHelper = new THREE.Box3Helper(new THREE.Box3());
        // scene.add(this.boxHelper);

        // SDF通道生成3D纹理
        this.generateSdfPass = new FullScreenQuad(new GenerateSDFMaterial());
        // 屏幕通道渲染3D纹理的单层
        this.layerPass = new FullScreenQuad(new RenderSDFLayerMaterial());
        // 屏幕通道渲染SDF光线行进
        this.raymarchPass = new FullScreenQuad(new RayMarchSDFMaterial());
        // 屏幕通道渲染障碍风场图
        this.obstacleWindPass = new FullScreenQuad(new RenderObstacleWindMaterial());
        // 加载模型并生成BVH
        this.bvhGenerationWorker = new GenerateMeshBVHWorker();

        this.geometry = null;

        this.sdfTexs = [];
        this.generateSDF(object);

        this.enableRendering = params.enableRendering;

        this.group = new THREE.Group();

        // const outputPass = new OutputPass();

        // var bloomPass = new UnrealBloomPass( new THREE.Vector2( window.innerWidth, window.innerHeight ), 1.5, 0.4, 0.85 );
        // bloomPass.threshold = setting.threshold;
        // bloomPass.strength = setting.strength;
        // bloomPass.radius = setting.radius;

        // var fxaaPass = new ShaderPass( FXAAShader );
        // const pixelRatio = renderer.getPixelRatio();
        // fxaaPass.material.uniforms[ 'resolution' ].value.set( 1 / ( window.innerWidth * pixelRatio ), 1 / ( window.innerHeight * pixelRatio ) );


        // this.composer = new EffectComposer( renderer );
        // const renderPass = new RenderPass( scene, camera );
        //
        // this.composer.addPass( renderPass );
        // this.composer.addPass( bloomPass );
        // this.composer.addPass( fxaaPass );
        // this.composer.addPass( outputPass );

        // this.composer = new EffectComposer(renderer, {
        //     frameBufferType: THREE.HalfFloatType,
        //     multisampling: 8
        // })
        // this.composer.addPass(new RenderPass(scene, camera))
        // this.composer.addPass(
        //     new EffectPass(
        //         camera,
        //         new LensFlareEffect(),
        //         // new ToneMappingEffect({ mode: ToneMappingMode.LINEAR }),
        //         // new DitheringEffect()
        //     )
        // )


        this.render();
    }


    generateSDF(object) {
        if (!object) return;
        this.generateStaticGeometry(object).then(result => {
            this.bvh = result;
            this.geometry.boundsTree = this.bvh;

            this.mesh = new THREE.Mesh(this.geometry, new THREE.MeshStandardMaterial({
                side: 2,
                opacity: 0.3,
                transparent: true
            }));
            this.scene.add(this.mesh);



            const helper = new MeshBVHHelper( this.mesh, 50 );
            // this.scene.add( helper );

            this.windFlow.rotateX(-Math.PI / 2);
            this.windFlow.position.set(-50, 6, 50);


            this.group.add(this.mesh);
            this.group.add(object);

            // this.mesh.position.set(-21.38959927915589, 9.170259950731257, -22.40093497428738);
            this.mesh.position.set(
                0.21865388317205792,
                7.8889746531330545,
                -0.2647596340231684);
            this.group.position.set(
            -17.996884941353677,
            2.0936530044261787,
            -11.415233283953283)
            this.scene.add(this.group);


            this.updateSDF();
            this.updateWindMap();


            // this.addTestParticle();
            // this.transformControls.attach(this.mesh);
            // this.transformControls.attach(this.group || this.mesh);

            rebuildGUI(this);
        });
    }


    updateSDF(noDispose = false) {
        const dim = params.resolution;
        const matrix = new THREE.Matrix4();
        const center = new THREE.Vector3();
        const quat = new THREE.Quaternion();
        const scale = new THREE.Vector3();

        // 计算几何体的包围盒，包括用于定义SDF范围的边距
        this.geometry.boundingBox.getCenter(center);
        scale.subVectors(this.geometry.boundingBox.max, this.geometry.boundingBox.min);
        scale.x += 2 * params.margin;
        scale.y += 2 * params.margin;
        scale.z += 2 * params.margin;
        // scale.set(1,1,1)
        matrix.compose(center, quat, scale);
        inverseBoundsMatrix.copy(matrix).invert();

        // 更新盒子助手
        this.boxHelper.box.copy(this.geometry.boundingBox);
        this.boxHelper.box.min.x -= params.margin;
        this.boxHelper.box.min.y -= params.margin;
        this.boxHelper.box.min.z -= params.margin;
        this.boxHelper.box.max.x += params.margin;
        this.boxHelper.box.max.y += params.margin;
        this.boxHelper.box.max.z += params.margin;

        // const box22 = this.boxHelper.box.clone();
        // box22.applyMatrix4(inverseBoundsMatrix);
        // debugUniforms.bbox.value = [box22.min, box22.max];

        // 释放现有的SDF
        if (this.sdfTex && !noDispose) {
            this.sdfTex.dispose();
            this.sdfTexs = [];
        }

        const pxWidth = 1 / dim;
        const halfWidth = 0.5 * pxWidth;

        const startTime = window.performance.now();
        let max2 = -Infinity; let min2 = Infinity;
        if (params.gpuGeneration) {
            // 创建新的3D渲染目标纹理
            const floatLinearExtSupported = this.renderer.extensions.get('OES_texture_float_linear');
            this.sdfTex = new THREE.WebGL3DRenderTarget(dim, dim, dim, { samples: 8 });
            this.sdfTexs.push(this.sdfTex);
            this.sdfTex.texture.format = THREE.RedFormat;
            this.sdfTex.texture.type = floatLinearExtSupported ? THREE.FloatType : THREE.HalfFloatType;
            this.sdfTex.texture.minFilter = THREE.LinearFilter;
            this.sdfTex.texture.magFilter = THREE.LinearFilter;
            this.renderer.initRenderTarget(this.sdfTex);

            // 准备SDF生成材质通道
            this.generateSdfPass.material.uniforms.bvh.value.updateFrom(this.geometry.boundsTree);
            this.generateSdfPass.material.uniforms.matrix.value.copy(matrix);

            // 创建2D渲染目标进行渲染
            const scratchVec = new THREE.Vector3();
            const scratchTarget = new THREE.WebGLRenderTarget(dim, dim);
            scratchTarget.texture.format = THREE.RedFormat;
            scratchTarget.texture.type = floatLinearExtSupported ? THREE.FloatType : THREE.HalfFloatType;

            // 渲染每一层
            for (let i = 0; i < dim; i++) {
                this.generateSdfPass.material.uniforms.zValue.value = i * pxWidth + halfWidth;

                this.renderer.setRenderTarget(scratchTarget);
                this.generateSdfPass.render(this.renderer);

                // 将数据复制到3D纹理中，因为直接渲染到目标会导致显著的GPU伪影
                scratchVec.z = i;
                this.renderer.copyTextureToTexture(scratchTarget.texture, this.sdfTex.texture, null, scratchVec);
            }

            // 初始化readback以获得生成SDF所需时间的粗略估计
            this.renderer.readRenderTargetPixels(scratchTarget, 0, 0, 1, 1, new Float32Array(4));
            this.renderer.setRenderTarget(null);
            scratchTarget.dispose();
        } else {
            // 创建新的3D数据纹理
            this.sdfTex = new THREE.Data3DTexture(new Float32Array(dim ** 3), dim, dim, dim);
            this.sdfTexs.push(this.sdfTex);
            this.sdfTex.format = THREE.RedFormat;
            this.sdfTex.type = THREE.FloatType;
            this.sdfTex.minFilter = THREE.LinearFilter;
            this.sdfTex.magFilter = THREE.LinearFilter;
            this.sdfTex.needsUpdate = true;

            const point = new THREE.Vector3();
            const ray = new THREE.Ray();
            const target = {};


            // 遍历所有像素并检查距离
            for (let x = 0; x < dim; x++) {
                for (let y = 0; y < dim; y++) {
                    for (let z = 0; z < dim; z++) {
                        // 根据像素中心调整并偏移包围盒的一半大小
                        point.set(
                            halfWidth + x * pxWidth - 0.5,
                            halfWidth + y * pxWidth - 0.5,
                            halfWidth + z * pxWidth - 0.5,
                        ).applyMatrix4(matrix);

                        const index = x + y * dim + z * dim * dim;
                        const dist = this.bvh.closestPointToPoint(point, target).distance;

                        // 执行光线投射来确定距离应该是正的还是负的
                        ray.origin.copy(point);
                        // ray.direction.set(0, 0, 1);
                        ray.direction.clone().random().subScalar(0.5).normalize();
                        const hit = this.bvh.raycastFirst(ray, THREE.DoubleSide);
                        const isInside = hit && hit.face.normal.dot(ray.direction) > 0.0;

                        // 在纹理数据中设置距离
                        // sdfTex.image.data[index] = isInside ? 1 : 0;
                        this.sdfTex.image.data[index] = isInside ? -dist : dist;

                        if(this.sdfTex.image.data[index] > max2) {
                            max2 = this.sdfTex.image.data[index];
                        }

                        if(this.sdfTex.image.data[index] < min2) {
                            min2 = this.sdfTex.image.data[index];
                        }
                    }
                }
            }
        }

        console.log(min2, max2)

        // 更新计时显示
        const delta = window.performance.now() - startTime;
        console.log(`${delta.toFixed(2)}ms`);
    }

    updateWindMap() {
        // return;
        if (this.updateWindMapRenderTarget) this.updateWindMapRenderTarget.dispose();
        const windMap = this.windFlow.textures.windtexture;
        const renderTarget = new THREE.WebGLRenderTarget(
            windMap.image.width,
            windMap.image.height,
            {
                format: THREE.RGBAFormat,
                type: THREE.HalfFloatType, // 使用普通的无符号字节类型
                minFilter: THREE.LinearFilter,
                magFilter: THREE.LinearFilter
            }
        );
        this.updateWindMapRenderTarget = renderTarget;
        const windBox3 = new THREE.Box3();
        windBox3.min.set(this.windFlow.options.minpoint.x, this.windFlow.options.minpoint.y, 0);
        windBox3.max.set(this.windFlow.options.maxpoint.x, this.windFlow.options.maxpoint.y, 0);
        const size = windBox3.getSize(new THREE.Vector3());
        const center = windBox3.getCenter(new THREE.Vector3());
        const windWorldMatrix = new THREE.Matrix4().makeScale(size.x, size.y, 1);
        windWorldMatrix.setPosition(center);

        const material = this.obstacleWindPass.material;


        // surface: { value: 0.01 },
        // sdfTex: { value: null },
        // normalStep: { value: new THREE.Vector3() },
        // sdfTransformInverse: { value: new THREE.Matrix4() },
        // windWorldMatrix: { value: new THREE.Matrix4() },
        let tex;
        if (this.sdfTex.isData3DTexture) {
            tex = this.sdfTex;
        } else {
            tex = this.sdfTex.texture;
        }

        const { width, depth, height } = tex.image;
        material.uniforms.sdfTex.value = tex;
        material.uniforms.normalStep.value.set(1 / width, 1 / height, 1 / depth);
        material.uniforms.surface.value = params.surface;
        material.uniforms.sdfTransformInverse.value.copy(this.mesh.matrixWorld).invert().premultiply(inverseBoundsMatrix);
        material.uniforms.windWorldMatrix.value.copy(windWorldMatrix.clone().premultiply(windFlow.matrix));
        material.uniforms.baseWindTex.value = windMap;
        material.uniforms.u_wind_res.value = new THREE.Vector2( this.windFlow.windData.width, this.windFlow.windData.height);
        material.uniforms.u_wind_min =  {
            value: new THREE.Vector2(this.windFlow.windData.uMin, this.windFlow.windData.vMin)
        }
        material.uniforms.u_wind_max =  {
            value: new THREE.Vector2(this.windFlow.windData.uMax, this.windFlow.windData.vMax)
        }


        this.renderer.setRenderTarget(renderTarget);
        this.obstacleWindPass.render(this.renderer);
        this.renderer.setRenderTarget(null);

        this.windFlow.textures.windObstacletexture = renderTarget.texture;
        this.windFlow.textures.needsUpdate = true;

    }

    generateStaticGeometry(object) {
        const staticGen = new StaticGeometryGenerator(object);
        staticGen.attributes = ['position', 'normal'];
        staticGen.useGroups = false;
        // 原点居中
        this.geometry = staticGen.generate().center();

        // const bvh = await new MeshBVH(this.geometry);
        //
        // return bvh;

        return this.bvhGenerationWorker.generate(this.geometry, { maxLeafTris: 1});
    }

    render() {
        // requestAnimationFrame(this.render.bind(this));
        // if (!this.enableRendering) return;

        if (!this.sdfTex) return;

        if (params.mode === 'geometry') {
            // 渲染光栅化几何体
            this.camera.far = 60000;
            this.camera.updateProjectionMatrix();

            let tex;
            if (this.sdfTex.isData3DTexture) {
                tex = this.sdfTex;
            } else {
                tex = this.sdfTex.texture;
            }


            // // moveToTarget(); // 线性移动到目标位置
            if (testMesh) {
                testMesh.material.uniforms.worldMatrix.value = testMesh.matrixWorld;
                testMesh.material.uniforms.sdfTex.value = tex;
                testMesh.material.uniforms.sdfTransformInverse.value.copy(this.mesh.matrixWorld).invert().premultiply(inverseBoundsMatrix);
                testMesh.material.uniforms.surface.value = params.surface;
            }


            // this.windFlow.updateMesh.material.uniforms.worldMatrix.value = testMesh.matrixWorld;
            // this.windFlow.updateMesh.material.uniforms.sdfTex.value = tex;
            // this.windFlow.updateMesh.material.uniforms.sdfTransformInverse.value.copy(this.mesh.matrixWorld).invert().premultiply(inverseBoundsMatrix);
            // this.windFlow.updateMesh.material.uniforms.surface.value = params.surface;
            if (this.composer) this.composer.render()
            else
                this.renderer.render(this.scene, this.camera);

        } else if (params.mode === 'layer' || params.mode === 'grid layers') {
            // 渲染3D纹理的一层
            let tex;
            const material = this.layerPass.material;
            if (this.sdfTex.isData3DTexture) {
                material.uniforms.layer.value = params.layer / this.sdfTex.image.width;
                material.uniforms.sdfTex.value = this.sdfTex;
                tex = this.sdfTex;
            } else {
                material.uniforms.layer.value = params.layer / this.sdfTex.width;
                material.uniforms.sdfTex.value = this.sdfTex.texture;
                tex = this.sdfTex.texture;

            }



            material.uniforms.layers.value = tex.image.width;

            const gridMode = params.mode === 'layer' ? 0 : 1;
            if (gridMode !== material.defines.DISPLAY_GRID) {
                material.defines.DISPLAY_GRID = gridMode;
                material.needsUpdate = true;
            }

            this.layerPass.render(this.renderer);
        } else if (params.mode === 'raymarching') {
            // 渲染光线行进的纹理
            // 渲染光线行进的纹理
            this.camera.updateMatrixWorld();
            this.mesh.updateMatrixWorld();

            let tex;
            if (this.sdfTex.isData3DTexture) {
                tex = this.sdfTex;
            } else {
                tex = this.sdfTex.texture;
            }

            const { width, depth, height } = tex.image;
            this.raymarchPass.material.uniforms.sdfTex.value = tex;
            this.raymarchPass.material.uniforms.normalStep.value.set(1 / width, 1 / height, 1 / depth);
            this.raymarchPass.material.uniforms.surface.value = params.surface;
            this.raymarchPass.material.uniforms.projectionInverse.value.copy(this.camera.projectionMatrixInverse);
            // 相机世界空间转体素空间
            this.raymarchPass.material.uniforms.sdfTransformInverse.value.copy(this.mesh.matrixWorld).invert().premultiply(inverseBoundsMatrix).multiply(this.camera.matrixWorld);

            // testMesh.material.uniforms.sdfTransformInverse.value.copy(mesh.matrixWorld.clone().invert().premultiply(inverseBoundsMatrix));
            this.raymarchPass.render(this.renderer);
        }
    }

    getRandomTargetPosition() {
        return new THREE.Vector3(
            THREE.MathUtils.randFloat(this.boxHelper.box.min.x, this.boxHelper.box.max.x),
            THREE.MathUtils.randFloat(this.boxHelper.box.min.y, this.boxHelper.box.max.y),
            THREE.MathUtils.randFloat(this.boxHelper.box.min.z, this.boxHelper.box.max.z)
        );
    }

    addTestParticle() {
        // this.targetPosition = this.getRandomTargetPosition(); // 初始化目标位置
        const r = 1;
        const geo = new THREE.BoxGeometry(r,r,r);
        // const geo = new THREE.SphereGeometry(50,1500,1500);
        // const geo = new THREE.PlaneGeometry(r, r);
        // geo.R(-Math.PI / 2)
        const material = new THREE.ShaderMaterial({
            // depthTest: false,
            defines: {
                SURFACE_EPSILON: 0.001, // 确定表面接近的微小值
                // size: 10,
                // scale: 1
                USE_SIZEATTENUATION: true
            },
            uniforms: {
                surface: { value: r / 2 }, // 表面水平
                sdfTex: { value: null }, // 存储SDF数据的3D纹理
                normalStep: { value: new THREE.Vector3() }, // 法线计算的步长
                projectionInverse: { value: new THREE.Matrix4() }, // 投影矩阵的逆
                sdfTransformInverse: { value: new THREE.Matrix4() }, // SDF变换矩阵的逆
                worldMatrix: { value: new THREE.Matrix4() }, // 世界坐标
                scale: { value: 0.1 },
                size: { value: 0.1 }
            },
            vertexShader: /* glsl */`
						 precision highp sampler3D; // 设置3D纹理采样的精度

						 varying vec2 vUv; // 从顶点着色器获取UV坐标
						 varying vec4 vwPos; // 世界坐标
						 uniform sampler3D sdfTex; // SDF纹理
						 uniform vec3 normalStep; // 用于法线计算的步长
						 uniform mat4 projectionInverse; // 投影矩阵的逆
						 uniform mat4 sdfTransformInverse; // SDF变换矩阵的逆
						 uniform mat4 worldMatrix; // 世界坐标

						uniform float size;
                        uniform float scale;

						#include <common>
						#include <color_pars_vertex>
						#include <fog_pars_vertex>
						#include <morphtarget_pars_vertex>
						#include <logdepthbuf_pars_vertex>
						#include <clipping_planes_pars_vertex>

						#ifdef USE_POINTS_UV

							varying vec2 vUv;
							uniform mat3 uvTransform;

						#endif

						 void main()	{
						 #ifdef USE_POINTS_UV

							vUv = ( uvTransform * vec3( uv, 1 ) ).xy;

						#endif

						#include <color_vertex>
						#include <morphinstance_vertex>
						#include <morphcolor_vertex>
						#include <begin_vertex>
						#include <morphtarget_vertex>
						#include <project_vertex>
						gl_PointSize = size * 0.0001;

							#ifdef USE_SIZEATTENUATION

							bool isPerspective = isPerspectiveMatrix( projectionMatrix );

							if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );

						#endif

						 	vUv = uv;
						 	vwPos = worldMatrix * vec4( position, 1.0 );
							// vec4 mvPosition = modelViewMatrix * vec4( position, 1.0 );
						 	// gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
							// gl_PointSize = 10. * ( 300.0 / -mvPosition.z );
								#include <logdepthbuf_vertex>
							#include <clipping_planes_vertex>
							#include <worldpos_vertex>
							#include <fog_vertex>
						 }


					`,
            fragmentShader: /* glsl */`
						precision highp sampler3D; // 设置3D纹理采样的精度

						varying vec2 vUv; // 从顶点着色器获取UV坐标
						varying vec4 vwPos; // 世界坐标
						uniform float surface; // 表面阈值
						uniform sampler3D sdfTex; // SDF纹理
						uniform vec3 normalStep; // 用于法线计算的步长
						uniform mat4 projectionInverse; // 投影矩阵的逆
						uniform mat4 sdfTransformInverse; // SDF变换矩阵的逆

						void main()	{
 							vec3 uv = (sdfTransformInverse * vwPos).xyz + vec3(0.5, 0.5, 0.0);
 							// 获取到表面的距离，如果接近表面则退出循环
                            float distanceToSurface = texture(sdfTex, uv).r - surface;
                            if (distanceToSurface < SURFACE_EPSILON) {
                            	gl_FragColor = vec4(1.0,0.0,0.0,1.0);
                            } else {
                            	gl_FragColor = vec4(0.0,1.0,0.0,1.0);
                            }
						}
					`,
            side: THREE.DoubleSide,
        })

        testMesh = new THREE.Mesh(geo, material);
        // geo.index = null;
        // testMesh = new THREE.Points(geo, material);
        this.scene.add(testMesh);

        // this.transformControls.attach(testMesh)

        // const scope = this;
        // this.transformControls.addEventListener( 'dragging-changed', function ( event ) {

        //     scope.controls.enabled = ! event.value;

        // } );

        // this.scene.add( this.transformControls.getHelper() );
    }

}



function rebuildGUI(sdf) {
    if (gui) {
        gui.destroy();
    }

    params.layer = Math.min(params.resolution, params.layer);
    gui = new GUI();
    gui.domElement.style.left = '0';

    const generationFolder = gui.addFolder('generation');
    generationFolder.add(params, 'gpuGeneration');
    generationFolder.add(params, 'resolution', 10, 2000, 1);
    generationFolder.add(params, 'margin', 0, 5);
    generationFolder.add(params, 'regenerate');

    const displayFolder = gui.addFolder('display');
    displayFolder.add(params, 'mode', ['geometry', 'raymarching', 'layer', 'grid layers']).onChange(() => {
        rebuildGUI(sdf);
    });

    if (params.mode === 'layer') {
        displayFolder.add(params, 'layer', 0, params.resolution, 1);
    }

    if (params.mode === 'raymarching') {
        displayFolder.add(params, 'surface', -0.2, 0.5);
    }

    if (params.mode === 'geometry') {
        displayFolder.add(params, 'surface', -100, 100);
    }

    gui.add(params, 'enableRendering').onChange((value) => {
        sdf.enableRendering = value;
    })

    gui.add(params, 'updateWindMap')
}
