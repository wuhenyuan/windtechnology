import * as THREE from 'three';

import meshVert from './shaders/mesh.vert.glsl';
import meshFrag from './shaders/mesh.frag.glsl';
import quadRTVert from './shaders/quadrt.vert.glsl';
import updateFrag from './shaders/update.frag.glsl';
import planefrag from './shaders/plane.frag.glsl';

import { handleJson, getgeometryByCoor, getPathByCoor } from './util';
import { WindIsoline } from '../isoline/isoline';
import { MiniSignal } from 'mini-signals';
import { BoxLocator } from '@src/tools/boxLocator';

import MaskRenderer from './util/maskRenderer';

const TRAIL_LENGTH = 200;

export default class WindFlow extends THREE.Object3D {
	on = {
		windDataChanged: new MiniSignal(),
	};
	// export default class WindFlow extends BaseObject {
	constructor(options, heightscale, onmaskUpdate) {
		super();
		this.options = options;
		this.textures = {};
		this.onmaskUpdate = onmaskUpdate;
		this.setColor(options.defaultRampColors);
		this.targetScene = new THREE.Scene();
		this.quadBuffer = new Float32Array([1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1]);
		this.setWind(options.windData);
		this.heightscale = heightscale;
		// 是否贴地
		this.isClampGround = false;
		const rt1 = new THREE.WebGLRenderTarget(
			this.particleStateResolution,
			this.particleStateResolution,
			{
				format: THREE.RGBAFormat,
				type: THREE.FloatType, // 使用普通的无符号字节类型
				minFilter: THREE.NearestFilter,
				magFilter: THREE.NearestFilter,
			},
		);
		this.currentParticalTarget = rt1;
		const rt2 = new THREE.WebGLRenderTarget(
			this.particleStateResolution,
			this.particleStateResolution,
			{
				format: THREE.RGBAFormat,
				type: THREE.FloatType, // 使用普通的无符号字节类型
				minFilter: THREE.NearestFilter,
				magFilter: THREE.NearestFilter,
			},
		);
		this.nextParticalTarget = rt2;
		this.FBOCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
		this.particleCamera = new THREE.OrthographicCamera(0, 1, 1, 0, 0, 1);
		this.numParticles = options.numParticles;

		// 遮罩相关
		this.maskRender = new MaskRenderer();
		this.maskpath = null;

		// 使用一个 Points 材质来渲染粒子
		this.windmesh = this.getScreenMesh();
		this.windmesh.frustumCulled = false;
		this._updateTransformFromWindData(this.options.windData);
		// this.windmesh.position.x = (this.options.maxpoint.x + this.options.minpoint.x) / 2;
		// this.windmesh.position.y = (this.options.maxpoint.y + this.options.minpoint.y) / 2;

		// this.windmesh.scale.set(10000, 10000, 1);
		this.windmesh.renderOrder = 1;
		this.windmesh.onBeforeRender = this.onBeforeRender.bind(this);
		this.planmesh = this.addPlane();
		this.add(this.planmesh);
		this.isShowPlane = this.options.isShowPlane;
		// this.add(this.addGrid());
		this.add(this.windmesh);
	}

	set numParticles(numParticles) {
		// we create a square texture where each pixel will hold a particle position encoded as RGBA
		const particleRes = (this.particleStateResolution = Math.ceil(
			Math.sqrt(numParticles * TRAIL_LENGTH),
		));
		console.log(particleRes);
		this.currentParticalTarget.setSize(this.particleStateResolution, this.particleStateResolution);
		this.nextParticalTarget.setSize(this.particleStateResolution, this.particleStateResolution);
		this._numParticles = particleRes * particleRes;
		this._trueNumParticles = numParticles;
		const particleState = new Float32Array(this._numParticles * 4);
		for (let i = 0; i < this._numParticles; i++) {
			if (i % TRAIL_LENGTH === 0) {
				// 随机位置 (0, 1)
				const x = Math.random();
				const y = Math.random();
				const z = Math.random();

				// 写入 RGBA
				particleState[i * 4 + 0] = x; // color.r
				particleState[i * 4 + 1] = y; // color.g
				particleState[i * 4 + 2] = z; // color.b
				particleState[i * 4 + 3] = 0; // color.a
			} else {
				particleState[i * 4 + 0] = 0; // color.r
				particleState[i * 4 + 1] = 0; // color.g
				particleState[i * 4 + 2] = 0; // color.b
				particleState[i * 4 + 3] = 0; // color.a
			}
		}
		// textures to hold the particle state for the current and the next frame
		this.particleStateTexture0 = new THREE.DataTexture(
			particleState, // 你的 Uint8Array 数据
			particleRes, // 图像的宽度
			particleRes, // 图像的高度
			THREE.RGBAFormat, // 像素格式
			THREE.FloatType, // 数据类型
		);
		this.particleStateTexture0.magFilter = THREE.NearestFilter;
		this.particleStateTexture0.needsUpdate = true;

		const particleIndices = new Float32Array(this._numParticles);
		for (let i = 0; i < this._numParticles; i++) particleIndices[i] = i;
		// 用作a_index
		this.particleIndexBuffer = new THREE.BufferAttribute(particleIndices, 1);
		// 防止粒子数量不对
		this.particlePosBuffer = new THREE.BufferAttribute(new Float32Array(this._numParticles * 3), 3);

		if (this.windmesh) {
			this.windmesh.geometry.setAttribute('position', this.particlePosBuffer);
			this.windmesh.geometry.setAttribute('a_index', this.particleIndexBuffer);
		}
	}

	get numParticles() {
		return this._trueNumParticles;
	}

	set fadeOpacity(value) {
		this.options.fadeOpacity = value;
	}

	get fadeOpacity() {
		return this.options.fadeOpacity;
	}

	set speedFactor(value) {
		this.options.speedFactor = value;
	}

	get speedFactor() {
		return this.options.speedFactor;
	}

	set dropRate(value) {
		this.options.dropRate = value;
	}

	get dropRate() {
		return this.options.dropRate;
	}

	set showAltitude(value) {
		const realvalue = value === 0 ? 0.01 : value;
		this.options.showAltitude = realvalue;
		if (this.isolines && this.isolines.visible) this.isolines.showIndex(realvalue);
	}

	set isShowOline(value) {
		this.isolines.visible = value;
	}

	get showAltitude() {
		return this.options.showAltitude;
	}

	set dropRateBump(value) {
		this.options.dropRateBump = value;
	}

	get dropRateBump() {
		return this.options.dropRateBump;
	}

	set size(value) {
		this.options.size = value;
	}

	get size() {
		return this.options.size;
	}

	set maskpath(value) {
		this._maskpath = getPathByCoor(value, this.windData);
		this._needUpdateMask = true;
		console.log(this._maskpath);
	}

	get maskpath() {
		return this._maskpath;
	}

	set isShowPlane(value) {
		this.options.isShowPlane = value;
		if (this.planmesh) {
			this.planmesh.visible = value;
		}
	}

	get isShowPlane() {
		return this.options.isShowPlane;
	}

	set isColorful(value) {
		this.options.isColorful = value;
		if (this.windmesh) {
			this.windmesh.material.uniforms.u_colorful.value = value ? 1 : 0;
		}
	}

	get isColorful() {
		return this.options.isColorful;
	}

	// 注册静态方法处理数据
	static handleWindData(data) {
		return handleJson(data);
	}

	uppos(max, min) {
		this.windmesh.material.uniforms.u_xmax.value = max.x;
		this.windmesh.material.uniforms.u_ymax.value = max.y;
		this.windmesh.material.uniforms.u_xmin.value = min.x;
		this.windmesh.material.uniforms.u_ymin.value = min.y;
	}

	// eslint-disable-next-line no-unused-vars
	onBeforeRender(renderer) {
		// 绘制遮罩
		this.updateMask(renderer);
		const masktexture = this.maskRender.renderTarget;

		this.updateMeshfunc(masktexture, this.currentParticalTarget.texture);
		this.updateParticles(renderer);
	}

	_needUpdateMask = false;
	updateMask(renderer) {
		if (!this._needUpdateMask) return;
		if (!this.maskRender) return;

		this._needUpdateMask = false;

		this.maskRender.clear(1, renderer);
		if (this.maskpath && this.maskpath.length > 0) {
			this.maskRender.setFromPath(this.maskpath);
			this.maskRender.render(renderer);
		}

		const maskRT = this.maskRender.renderTarget;
		this.textures.mask = maskRT.texture;

		if (this.isolines) {
			this.isolines.showIndex(this.options.showAltitude);
			this.isolines.setMaskTexture(maskRT, true);
		}
	}

	updateMeshfunc(maskRT, particles) {
		const mask = maskRT.texture;
		const windheight = this.isClampGround
			? this.options.height
			: this.options.height + this.options.showAltitude * this.heightscale;
		if (this.windmesh) {
			this.windmesh.material.uniforms.u_textureSize.value = this.particleStateResolution;
			this.windmesh.material.uniforms.u_particles.value = particles;
			this.windmesh.material.uniforms.u_particles_size.value = this.options.size;

			this.windmesh.material.uniforms.u_show_alt.value = this.options.showAltitude;
			this.windmesh.material.uniforms.u_mask.value = mask;
			this.windmesh.material.uniforms.u_wind_max.value = this.windData.SpeedMax;
			this.windmesh.material.uniforms.u_color_ramp.value = this.textures.colorRamp;
			this.windmesh.material.uniforms.u_height.value = windheight;

			this.windmesh.material.needsUpdate = true;
			this.windmesh.geometry.needsUpdate = true;
		}
		if (this.planmesh) {
			this.planmesh.material.uniforms.u_show_alt.value = this.options.showAltitude;
			this.planmesh.material.uniforms.u_color_ramp.value = this.textures.colorRamp;
			this.planmesh.material.needsUpdate = true;
			this.planmesh.material.uniforms.u_mask.value = mask;

			this.planmesh.position.z = windheight - 0.01;
		}
		if (this.pathmesh) {
			this.pathmesh.material.uniforms.u_mask.value = mask;
		}
		if (this.onmaskUpdate) {
			this.onmaskUpdate(mask);
		}
		const cutgroup = this.getObjectByName('cutgroup');
		if (cutgroup) {
			cutgroup.children.forEach((child) => {
				child.material.uniforms.u_show_alt.value = child.showheight;
				child.material.uniforms.u_mask.value = mask;
			});
		}
	}

	decodePositionFromRGBA(rgba) {
		const x = (rgba[2] + rgba[0] / 255.0) / 255.0;
		const y = (rgba[3] + rgba[1] / 255.0) / 255.0;
		return new THREE.Vector3(x, y, 0); // z 可以由 trail index 推出或改为真实
	}

	setWind(windData) {
		this.options.windData = windData;
		this.windData = windData;
		// let windtexture = null;

		// if (windData.image) {
		// 	windtexture = new THREE.Data3DTexture(
		// 		windData.image,
		// 		windData.NumLongitude,
		// 		windData.NumLatitude,
		// 		windData.AltitudeLevels
		// 	);

		// 	windtexture.format = THREE.RGBAFormat;
		// 	// windtexture.minFilter = THREE.LinearMipmapNearestFilter;
		// 	// windtexture.magFilter = THREE.LinearMipmapNearestFilter;
		// 	windtexture.minFilter = THREE.NearestFilter;
		// 	windtexture.magFilter = THREE.NearestFilter;
		// 	windtexture.type = THREE.UnsignedByteType;
		// 	windtexture.unpackAlignment = 1;
		// 	windtexture.needsUpdate = true;
		// }

		this.textures.windtexture = windData.image;
		if (this.windmesh) {
			this.windmesh.material.uniforms.u_wind.value = this.textures.windtexture;
		}
		if (this.planmesh) {
			this.planmesh.material.uniforms.u_wind.value = this.textures.windtexture;
		}
	}

	setColor(defaultRampColors) {
		this.textures.colorRamp = this.getColorRamp(defaultRampColors);
	}

	getScreenMesh() {
		const particleCount = this._numParticles; // 粒子数量

		const geometry = new THREE.BufferGeometry();
		const segmentCount = this._numParticles;
		const positionArray = new Float32Array(segmentCount * 3); // 每个点3坐标
		const a_index = new Float32Array(segmentCount);
		console.log(particleCount);
		for (let i = 0; i < particleCount; i++) {
			a_index[i] = i;
		}

		geometry.setAttribute('a_index', new THREE.BufferAttribute(a_index, 1));

		// 初始化位置（仅用于构建 geometry，实际位置来自 shader）
		for (let i = 0; i < positionArray.length; i += 3) {
			const z = 0;
			positionArray[i] = Math.random();
			positionArray[i + 1] = Math.random();
			positionArray[i + 2] = z;
		}

		geometry.setAttribute('position', new THREE.BufferAttribute(positionArray, 3));
		const material = new THREE.ShaderMaterial({
			vertexShader: meshVert,
			fragmentShader: meshFrag,
			uniforms: {
				u_particles: { value: this.trailTexture },
				u_textureSize: { value: this.particleStateResolution },
				u_wind: { value: this.textures.windtexture },
				u_particles_size: {
					value: this.options.size,
				},
				u_color_ramp: { value: this.textures.colorRamp },
				u_wind_max: {
					value: this.windData.SpeedMax,
				},
				u_colorful: {
					value: this.options.isColorful,
				},
				u_trailLength: {
					value: TRAIL_LENGTH,
				},
				u_height: {
					value: this.options.height + this.options.showAltitude * this.heightscale,
				},
				u_wind_res: {
					value: new THREE.Vector3(
						this.windData.NumLatitude,
						this.windData.NumLongitude,
						this.windData.AltitudeLevels,
					),
				},
				u_show_alt: {
					value: this.options.showAltitude,
				},
				u_mask: {
					value: new THREE.DataTexture(),
				},
				u_show_opacity: {
					value: 1,
				},
				u_wind_defcolor: {
					value: new THREE.Vector3(1, 1, 1),
				},
				// u_terrain: { value: new THREE.TextureLoader().load('./data/wind/img/tiftest.png') },
			},
			transparent: true,
			depthTest: false,
			blending: THREE.NormalBlending,
		});

		return new THREE.Points(geometry, material);
	}

	updateParticles(renderer) {
		this.targetScene.clear();
		if (this.updateMesh) {
			this.updateMesh.material.uniforms.u_wind.value = this.textures.windtexture;
			this.updateMesh.material.uniforms.u_particles.value = this.particleStateTexture0;
			this.updateMesh.material.uniforms.u_wind_res.value = new THREE.Vector3(
				this.windData.NumLatitude,
				this.windData.NumLongitude,
				this.windData.AltitudeLevels,
			);
			this.updateMesh.material.uniforms.u_wind_min.value = this.windData.SpeedMin;
			this.updateMesh.material.uniforms.u_wind_max.value = this.windData.SpeedMax;
			this.updateMesh.material.uniforms.u_rand_seed.value = Math.random();
			this.updateMesh.material.uniforms.u_speed_factor.value = this.options.speedFactor;
			this.updateMesh.material.uniforms.u_drop_rate.value = this.options.dropRate;
			this.updateMesh.material.uniforms.u_drop_rate_bump.value = this.options.dropRateBump;
			this.updateMesh.material.uniforms.u_show_alt.value = this.options.showAltitude;
			this.updateMesh.material.uniforms.u_particles_res.value = this.particleStateResolution;
			this.updateMesh.material.uniforms.u_particleCount.value = this.numParticles;
			this.updateMesh.material.uniforms.u_mask.value = this.textures.mask;
			// this.updateMesh.material.uniforms.u_historyLength.value = this.options.showAltitude;
		} else {
			const geometry = new THREE.BufferGeometry();
			// 创建位置属性并添加到几何体
			geometry.setAttribute('a_pos', new THREE.BufferAttribute(this.quadBuffer, 2));
			geometry.setAttribute(
				'position',
				new THREE.BufferAttribute(
					new Float32Array([1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0]),
					3,
				),
			);
			const uniforms = {
				u_wind: { value: this.textures.windtexture },
				u_particles: {
					value: this.particleStateTexture0,
				},
				u_particles_res: {
					value: this.particleStateResolution,
				},
				u_rand_seed: { value: Math.random() },
				u_wind_min: {
					value: this.windData.SpeedMax,
				},
				u_wind_res: {
					value: new THREE.Vector3(
						this.windData.NumLatitude,
						this.windData.NumLongitude,
						this.windData.AltitudeLevels,
					),
				},
				u_wind_max: {
					value: this.windData.SpeedMax,
				},
				u_historyLength: {
					value: TRAIL_LENGTH,
				},
				u_particleCount: {
					value: this.numParticles,
				},
				u_speed_factor: { value: this.options.speedFactor },
				u_drop_rate: { value: this.options.dropRate },
				u_drop_rate_bump: { value: this.options.dropRateBump },
				u_show_alt: {
					value: this.options.showAltitude,
				},
				u_mask: {
					value: new THREE.DataTexture(),
				},
			};

			const material = new THREE.ShaderMaterial({
				uniforms: uniforms,
				vertexShader: quadRTVert,
				fragmentShader: updateFrag,
				side: THREE.DoubleSide, // 双面渲染
			});
			this.updateMesh = new THREE.Mesh(geometry, material);
		}

		const originRenderTarget = renderer.getRenderTarget();
		this.targetScene.add(this.updateMesh);

		renderer.setRenderTarget(this.currentParticalTarget);
		renderer.clear();
		renderer.render(this.targetScene, this.particleCamera);
		this.particleStateTexture0 = this.currentParticalTarget.texture;
		const temp = this.currentParticalTarget;
		this.currentParticalTarget = this.nextParticalTarget;
		this.nextParticalTarget = temp;
		renderer.setRenderTarget(originRenderTarget);
	}

	getColorRamp(colors) {
		const canvas = document.createElement('canvas');
		const ctx = canvas.getContext('2d');
		canvas.width = 256;
		canvas.height = 1;
		const gradient = ctx.createLinearGradient(0, 0, 256, 0);
		for (const stop in colors) {
			gradient.addColorStop(+stop, colors[stop]);
		}

		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, 256, 1);
		return new THREE.CanvasTexture(canvas);
	}

	addPlane(name = 'planemesh', planeheight = -1) {
		// 输入最大最小经纬度
		const minLon = this.options.minpoint.x,
			minLat = this.options.minpoint.y;
		const maxLon = this.options.maxpoint.x,
			maxLat = this.options.maxpoint.y;
		// 顶点坐标（两个三角形构成一个矩形）
		const vertices = new Float32Array([
			minLon,
			minLat,
			0,
			minLon,
			maxLat,
			0,
			maxLon,
			maxLat,
			0,

			maxLon,
			maxLat,
			0,
			maxLon,
			minLat,
			0,
			minLon,
			minLat,
			0,
		]);

		// UV 坐标（用于贴图/渐变）
		const uvs = new Float32Array([
			0, 0, 0, 1, 1, 1,

			1, 1, 1, 0, 0, 0,
		]);

		// 创建 BufferGeometry
		const geometry = new THREE.BufferGeometry();
		geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
		geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

		// 顶点着色器
		const vertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;
		const showheight = planeheight === -1 ? this.options.showAltitude : planeheight;
		const opacity = planeheight === -1 ? 0.5 : 1;
		// 片元着色器
		const fragmentShader = planefrag;

		const uniforms = {
			u_wind: { value: this.textures.windtexture },
			u_wind_min: {
				value: this.windData.SpeedMin,
			},
			u_wind_max: {
				value: this.windData.SpeedMax,
			},

			u_show_alt: {
				value: showheight,
			},
			u_color_ramp: { value: this.textures.colorRamp },
			u_wind_res: {
				value: new THREE.Vector3(
					this.windData.NumLatitude,
					this.windData.NumLongitude,
					this.windData.AltitudeLevels,
				),
			},
			u_mask: {
				value: new THREE.Texture(),
			},
			u_opacity: {
				value: opacity,
			},
		};
		// 创建 ShaderMaterial
		const material = new THREE.ShaderMaterial({
			vertexShader,
			fragmentShader,
			side: THREE.DoubleSide,
			depthTest: false,
			depthWrite: false,
			transparent: true,
			uniforms: uniforms,
		});

		if (import.meta.hot) {
			import.meta.hot.accept('./shaders/plane.frag.glsl', (m) => {
				material.fragmentShader = m.default;
				material.needsUpdate = true;
			});
		}

		// 创建 Mesh
		const mesh = new THREE.Mesh(geometry, material);
		mesh.name = name;
		mesh.position.z = showheight * this.heightscale + this.options.height;
		if (planeheight === -1) {
			this.isolines = this._createIsoline();
			this.isolines.position.z = 10;
			// if (this.hebeimask.image) {
			this.isolines.setMaskTexture(this.maskRender.renderTarget, true);
			// } else {
			// 	this.hebeimask.onUpdate = () => {
			// 		this.isolines.setMaskTexture(this.hebeimask, false);
			// 	};
			// }

			this.isolines.getText = (t) => {
				return (t * this.windData.SpeedMax).toFixed(1);
			};
			this.isolines.show(0.33);
			mesh.add(this.isolines);
		}

		return mesh;
	}

	enableCut(path = null) {
		this.maskpath = path;
		const heightlist = [0, 50, 100, 150, 200, 250, 300];
		const cutgroup = new THREE.Group();
		cutgroup.name = 'cutgroup';
		heightlist.forEach((height) => {
			const curheightmesh = this.addPlane(`cutplane-${height}`, height);
			// curheightmesh.renderOrder = 10
			curheightmesh.showheight = height;
			curheightmesh.material.depthTest = true;
			curheightmesh.material.depthWrite = false;
			curheightmesh.renderOrder = 120;
			cutgroup.add(curheightmesh);
		});
		this.add(cutgroup);
		this.windmesh.material.uniforms.u_show_opacity.value = 0;
		this.planmesh.visible = false;
	}

	endCut() {
		const cutgroup = this.getObjectByName('cutgroup');
		this.remove(cutgroup);
		this.windmesh.material.uniforms.u_show_opacity.value = 1;
		this.planmesh.visible = true;
	}

	_updateTransformFromWindData(windData) {
		// 更新位置
		const { maxpoint, minpoint } = windData;
		this.windmesh.position.copy(minpoint).add(maxpoint).multiplyScalar(0.5);

		const size = new THREE.Vector3().subVectors(maxpoint, minpoint);
		this.windmesh.scale.set(size.x, size.y, 1);
	}

	_createIsoline() {
		const isolines = new WindIsoline();
		const width = this.windData.NumLongitude;
		const height = this.windData.NumLatitude;
		const depth = this.windData.AltitudeLevels;
		isolines.setVolumeData(this.windData.bufferdata, width, height, depth);
		BoxLocator.setTransformFromMinMax(isolines, this.options.minpoint, this.options.maxpoint);

		return isolines;
	}

	removeself() {
		this.traverse((mesh) => {
			if (mesh.isMesh) {
				mesh.material.dispose();
				mesh.geometry.dispose();
			}
		});
	}
}
