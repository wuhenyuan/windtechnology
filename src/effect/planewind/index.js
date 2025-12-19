import * as THREE from 'three';

import drawVert from './shaders/draw.vert.glsl?raw';
import drawFrag from './shaders/draw.frag.glsl?raw';
import quadVert from './shaders/quad.vert.glsl?raw';
import quadRTVert from './shaders/quadrt.vert.glsl?raw';
import screenFrag from './shaders/screen.frag.glsl?raw';
import screenFrag1 from './shaders/screen1.frag.glsl?raw';
import updateFrag from './shaders/update.frag.glsl?raw';
import { fract, handleJson } from './util';

export default class PlaneWindFlow extends THREE.Object3D {
	constructor(options) {
		super();
		this.options = options;
		this.textures = {};
		this.setColor(options.defaultRampColors);
		this.targetScene = new THREE.Scene();
		this.quadBuffer = new Float32Array([1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1]);
		this.setWind(options.windData);
		this.textures.terrainTexture = new THREE.TextureLoader().load('./data/wind/img/tiftest.png');

		// 使用一个 Points 材质来渲染粒子
		this.windmesh = this.getScreenMesh();
		this._updateTransformFromWindData(this.options.windData);
		// this.windmesh.rotateX(Math.PI / 2);
		this.windmesh.onBeforeRender = this.onBeforeRender.bind(this);
		// this.windmesh.frustumCulled = false;
		// this.frustumCulled = false;
		this.add(this.windmesh);
		// this.add(this.addplane());

		const rt1 = new THREE.WebGLRenderTarget(this.renderWidth, this.renderHeight, {
			format: THREE.RGBAFormat,
			type: THREE.FloatType, // 使用普通的无符号字节类型
			minFilter: THREE.LinearFilter,
			magFilter: THREE.LinearFilter,
		});
		this.currentTarget = rt1;
		const rt2 = new THREE.WebGLRenderTarget(this.renderWidth, this.renderHeight, {
			format: THREE.RGBAFormat,
			type: THREE.FloatType, // 使用普通的无符号字节类型
			minFilter: THREE.LinearFilter,
			magFilter: THREE.LinearFilter,
		});
		this.nextTarget = rt2;
		const rt3 = new THREE.WebGLRenderTarget(
			this.particleStateResolution,
			this.particleStateResolution,
			{
				format: THREE.RGBAFormat,
				type: THREE.FloatType, // 使用普通的无符号字节类型
				minFilter: THREE.NearestFilter,
				magFilter: THREE.NearestFilter,
			},
		);
		this.currentParticalTarget = rt3;
		const rt4 = new THREE.WebGLRenderTarget(
			this.particleStateResolution,
			this.particleStateResolution,
			{
				format: THREE.RGBAFormat,
				type: THREE.FloatType, // 使用普通的无符号字节类型
				minFilter: THREE.NearestFilter,
				magFilter: THREE.NearestFilter,
			},
		);
		this.nextParticalTarget = rt4;
		this.FBOCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
		this.particleCamera = new THREE.OrthographicCamera(0, 1, 1, 0, 0, 1);
		this.numParticles = options.numParticles;
	}

	set numParticles(numParticles) {
		// we create a square texture where each pixel will hold a particle position encoded as RGBA
		const particleRes = (this.particleStateResolution = Math.ceil(Math.sqrt(numParticles)));
		this.currentParticalTarget.setSize(this.particleStateResolution, this.particleStateResolution);
		this.nextParticalTarget.setSize(this.particleStateResolution, this.particleStateResolution);
		this._numParticles = particleRes * particleRes;

		const particleState = new Float32Array(this._numParticles * 4);
		for (let i = 0; i < this._numParticles; i++) {
			// 随机位置 (0, 1)
			const x = Math.random();
			const y = Math.random();
			const z = Math.random();

			// 写入 RGBA
			particleState[i * 4 + 0] = x; // color.r
			particleState[i * 4 + 1] = y; // color.g
			particleState[i * 4 + 2] = z; // color.b
			particleState[i * 4 + 3] = 0; // color.a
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
		this.particlePosBuffer = new Float32Array(this._numParticles * 3);
	}

	get numParticles() {
		return this._numParticles;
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

	set quality(value) {
		this.options.quality = value;
		this.setRenderRes(value);
		if (this.currentTarget) {
			this.currentTarget.setSize(this.renderWidth, this.renderHeight);
			this.nextTarget.setSize(this.renderWidth, this.renderHeight);
		}
	}

	get quality() {
		return this.options.quality;
	}

	// 注册静态方法处理数据
	static handleWindData(data) {
		return handleJson(data);
	}

	// onBeforeRender 每帧都会调用这个方法
	// eslint-disable-next-line no-unused-vars
	onBeforeRender(renderer, scene, camera, geometry, material, group) {
		const originRenderTarget = renderer.getRenderTarget();
		this.targetScene.clear();
		// renderer.autoClear = true;
		this.targetScene.add(this.getBackMesh());
		this.targetScene.add(this.getParticleMesh());

		renderer.setRenderTarget(this.nextTarget);
		renderer.clear();
		renderer.render(this.targetScene, this.FBOCamera);

		renderer.setRenderTarget(originRenderTarget);
		this.windmesh.material.uniforms.u_screen.value = this.nextTarget.texture;
		this.windmesh.material.uniforms.u_opacity.value = this.options.fadeOpacity;
		this.windmesh.material.needsUpdate = true;
		const temp = this.currentTarget;
		this.currentTarget = this.nextTarget;
		this.nextTarget = temp;
		this.updateParticles(renderer);
	}

	setWind(windData) {
		this.options.windData = windData;
		this.windData = windData;
		let windtexture = null;
		windtexture = this.windData.image;

		this.textures.windtexture = windtexture;
		this.posBuffer = new Float32Array([
			0,
			0,
			0,
			0,
			-this.windData.NumLatitude,
			0,
			-this.windData.NumLongitude,
			-this.windData.NumLatitude,
			0,
			-this.windData.NumLongitude,
			-this.windData.NumLatitude,
			0,
			-this.windData.NumLongitude,
			0,
			0,
			0,
			0,
			0,
		]);

		if (this.windmesh) {
			// 更新windmesh的几何体属性
			this.windmesh.geometry.setAttribute('a_pos', new THREE.BufferAttribute(this.quadBuffer, 2));
			this.windmesh.geometry.setAttribute('position', new THREE.BufferAttribute(this.posBuffer, 3));
			this.windmesh.geometry.attributes.a_pos.needsUpdate = true;
			this.windmesh.geometry.attributes.position.needsUpdate = true;
		}

		// 根据quality设置分辨率
		this.setRenderRes(this.options.quality);

		if (this.currentTarget) {
			this.currentTarget.setSize(this.renderWidth, this.renderHeight);
			this.nextTarget.setSize(this.renderWidth, this.renderHeight);
		}
	}

	setRenderRes(quality) {
		let baseResolution;
		switch (quality) {
			case 'pro':
				baseResolution = 8192; // 4K
				break;
			case 'high':
				baseResolution = 4096; // 4K
				break;
			case 'medium':
				baseResolution = 2048; // 2K
				break;
			case 'low':
			default:
				baseResolution = 1024; // 1K
				break;
		}

		// 计算宽高比
		const aspectRatio = this.windData.NumLongitude / this.windData.NumLatitude;

		// 根据宽高比计算实际分辨率
		if (aspectRatio >= 1) {
			// 宽度大于高度
			this.renderWidth = baseResolution;
			this.renderHeight = Math.round(baseResolution / aspectRatio);
		} else {
			// 高度大于宽度
			this.renderHeight = baseResolution;
			this.renderWidth = Math.round(baseResolution * aspectRatio);
		}
	}

	setColor(defaultRampColors) {
		this.textures.colorRamp = this.getColorRamp(defaultRampColors);
	}

	getBackMesh() {
		if (this.backgroundMesh) {
			this.backgroundMesh.material.uniforms.u_screen.value = this.currentTarget.texture;
			this.backgroundMesh.material.uniforms.u_opacity.value = this.options.fadeOpacity;
			this.backgroundMesh.material.needsUpdate = true;
		} else {
			const geometry = new THREE.BufferGeometry();
			// 创建位置属性并添加到几何体
			geometry.setAttribute('a_pos', new THREE.BufferAttribute(this.quadBuffer, 2));
			geometry.setAttribute('position', new THREE.BufferAttribute(this.posBuffer, 3));
			const uniforms = {
				u_screen: { value: this.currentTarget.texture },
				u_opacity: {
					value: this.options.fadeOpacity,
				},
			};
			// 创建 ShaderMaterial
			const material = new THREE.ShaderMaterial({
				uniforms: uniforms,
				vertexShader: quadRTVert,
				fragmentShader: screenFrag,
				side: THREE.DoubleSide, // 双面渲染
				transparent: true,
			});

			this.backgroundMesh = new THREE.Mesh(geometry, material);
		}
		return this.backgroundMesh;
	}

	getScreenMesh(texture) {
		const geometry = new THREE.BufferGeometry();
		// 创建位置属性并添加到几何体
		geometry.setAttribute('a_pos', new THREE.BufferAttribute(this.quadBuffer, 2));
		geometry.setAttribute(
			'position',
			new THREE.BufferAttribute(
				new Float32Array([
					0, 0, 0, 0, 1, 0, 1, 1, 0,

					1, 1, 0, 1, 0, 0, 0, 0, 0,
				]),
				3,
			),
		);
		const uniforms = {
			u_screen: { value: texture },
			u_opacity: {
				value: this.options.fadeOpacity,
			},
		};
		// 创建 ShaderMaterial
		const material = new THREE.ShaderMaterial({
			transparent: true,
			uniforms: uniforms,
			vertexShader: quadVert,
			fragmentShader: screenFrag1,
			side: THREE.DoubleSide, // 双面渲染
		});

		return new THREE.Mesh(geometry, material);
	}

	getParticleMesh() {
		if (this.particleMesh) {
			// this.particleMesh.geometry.setAttribute('a_index', this.particleIndexBuffer);
			this.particleMesh.material.uniforms.u_wind.value = this.textures.windtexture;
			this.particleMesh.material.uniforms.u_particles.value = this.currentParticalTarget.texture;
			this.particleMesh.material.uniforms.u_particles_res.value = this.particleStateResolution;
			this.particleMesh.material.uniforms.u_particles_size.value = this.options.size;
			this.particleMesh.material.uniforms.u_wind_max.value = this.windData.SpeedMax;
			this.particleMesh.material.uniforms.u_color_ramp.value = this.textures.colorRamp;
			this.particleMesh.material.needsUpdate = true;
		} else {
			const geometry = new THREE.BufferGeometry();
			// 创建位置属性并添加到几何体
			geometry.setAttribute('a_index', this.particleIndexBuffer);
			geometry.setAttribute('position', new THREE.BufferAttribute(this.particlePosBuffer, 3));
			const uniforms = {
				u_wind: { value: this.textures.windtexture },
				u_particles: {
					value: this.particleStateTexture0,
				},
				u_particles_size: {
					value: this.options.size,
				},
				u_color_ramp: { value: this.textures.colorRamp },
				u_particles_res: { value: this.particleStateResolution },
				u_wind_max: {
					value: this.windData.SpeedMax,
				},
				u_terrain: { value: this.textures.terrainTexture },
			};

			const material = new THREE.ShaderMaterial({
				uniforms: uniforms,
				vertexShader: drawVert,
				fragmentShader: drawFrag,
				side: THREE.DoubleSide, // 双面渲染
			});

			this.particleMesh = new THREE.Points(geometry, material);
		}
		return this.particleMesh;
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

				u_particleCount: {
					value: this.numParticles,
				},
				u_speed_factor: { value: this.options.speedFactor },
				u_drop_rate: { value: this.options.dropRate },
				u_drop_rate_bump: { value: this.options.dropRateBump },
				u_show_alt: {
					value: this.options.showAltitude,
				},
				u_terrain: { value: this.textures.terrainTexture },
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

	_updateTransformFromWindData(windData) {
		// 更新位置
		const { maxpoint, minpoint } = windData;
		this.windmesh.position.copy(minpoint).add(maxpoint).multiplyScalar(0.5);
		this.windmesh.position.z = -10;
		const size = new THREE.Vector3().subVectors(maxpoint, minpoint);
		this.windmesh.scale.set(size.x * 10, size.y * 10, 1);
	}
}
