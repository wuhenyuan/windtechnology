import * as THREE from 'three';
// import { BaseObject } from "maptalks.three";

import meshVert from './shaders/mesh.vert.glsl';
import meshFrag from './shaders/mesh.frag.glsl';
// import lineVert from "./shaders/line.vert.glsl";
// import lineFrag from "./shaders/line.frag.glsl";
import planefrag from './shaders/plane.frag.glsl';
import quadRTVert from './shaders/quadrt.vert.glsl';
import updateFrag from './shaders/update.frag.glsl';
import linecutfrag from './shaders/linecut.frag.glsl';
import { handleJson, imgToDataTexture, getPathByCoor } from './util';

import MaskRenderer from './util/maskRenderer';
import { WindIsoline } from '../isoline/isoline';
import { MiniSignal } from 'mini-signals';
import { BoxLocator } from '@src/tools/boxLocator';

const TRAIL_LENGTH = 200;

export default class WindFlow3D extends THREE.Object3D {
	on = {
		windDataChanged: new MiniSignal(),
	};

	// export default class WindFlow extends BaseObject {
	constructor(options, heightscale, onmaskUpdate) {
		super();
		// this._initOptions(options);
		// this._createGroup();
		this.options = options;
		this.textures = {};
		this.onmaskUpdate = onmaskUpdate;
		this.setColor(options.defaultRampColors);
		this.targetScene = new THREE.Scene();
		this.quadBuffer = new Float32Array([1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1]);
		this.setWind(options.windData);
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
		this.range = options.range;

		this.heightscale = heightscale;

		this.hebeimask = new THREE.TextureLoader().load('./data/wind/img/mask.png');

		// 遮罩相关
		this.maskRender = new MaskRenderer();
		this.maskpath = null;

		// 使用一个 Points 材质来渲染粒子
		this.windmesh = this.getScreenMesh();
		this.windmesh.frustumCulled = false;
		this._updateTransformFromWindData(this.options.windData);
		this.windmesh.position.z = this.options.height;
		this.windmesh.renderOrder = 10;
		this.windmesh.onBeforeRender = this.onBeforeRender.bind(this);
		this.add(this.windmesh);
		this.planmesh = this.addPlane();
		this.planmesh.visible = false;
		this.add(this.planmesh);
	}

	_animation() {
		// const windmesh = this.getObject3d().children[0];
		// if (!windmesh) return;
		// windmesh.material.uniforms.u_time.value += 0.01;
	}

	set numParticles(numParticles) {
		// we create a square texture where each pixel will hold a particle position encoded as RGBA
		const ttl = this.options.trailLength ? this.options.trailLength : TRAIL_LENGTH;
		const particleRes = (this.particleStateResolution = Math.ceil(Math.sqrt(numParticles * ttl)));
		this.currentParticalTarget.setSize(this.particleStateResolution, this.particleStateResolution);
		this.nextParticalTarget.setSize(this.particleStateResolution, this.particleStateResolution);
		this._numParticles = particleRes * particleRes;
		this._trueNumParticles = numParticles;
		const particleState = new Float32Array(this._numParticles * 4);
		for (let i = 0; i < this._numParticles; i++) {
			if (i % ttl === 0) {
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
		// this._maskpath = getPathByCoor(value, this.windData);
		this._maskpath = value;
		console.log(this._maskpath);
	}

	get maskpath() {
		return this._maskpath;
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

	set showAltitude(value) {
		const realvalue = value === 0 ? 0.01 : value;
		this.options.showAltitude = realvalue;
	}

	get showAltitude() {
		return this.options.showAltitude;
	}

	// 注册静态方法处理数据
	static handleWindData(data) {
		return handleJson(data);
	}

	// eslint-disable-next-line no-unused-vars
	onBeforeRender(renderer) {
		this.maskRender.clear(1, renderer);
		if (this.maskpath && this.maskpath.length > 0) {
			this.maskRender.setFromPath(this.maskpath);
			this.maskRender.render(renderer);
		}
		const masktexture = this.maskRender.renderTarget.texture;
		this.updateMeshfunc(masktexture, this.currentParticalTarget.texture);
		this.updateParticles(renderer, masktexture);
	}

	updateMeshfunc(mask, particles) {
		if (this.windmesh) {
			this.windmesh.material.uniforms.u_textureSize.value = this.particleStateResolution;
			this.windmesh.material.uniforms.u_particles.value = particles;
			this.windmesh.material.uniforms.u_particles_size.value = this.options.size;
			this.windmesh.material.uniforms.u_showheight.value = this.options.showAltitude;
			this.windmesh.material.uniforms.u_mask.value = mask;
			this.windmesh.material.uniforms.u_color_ramp.value = this.textures.colorRamp;
			this.windmesh.material.needsUpdate = true;
			this.windmesh.scale.z = this.windData.AltitudeLevels * this.heightscale;
		}
		if (this.planmesh) {
			this.planmesh.material.uniforms.u_show_alt.value = this.options.showAltitude;
			this.planmesh.material.uniforms.u_color_ramp.value = this.textures.colorRamp;
			this.planmesh.material.uniforms.u_mask.value = mask;
			this.planmesh.material.needsUpdate = true;
			// this.planmesh.material.uniforms.u_mask.value = mask;
			this.planmesh.position.z = this.options.height + this.options.showAltitude * this.heightscale;
		}
		if (this.onmaskUpdate) {
			this.onmaskUpdate(mask);
		}
		if (this.isolines) {
			this.isolines.showIndex(this.options.showAltitude);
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
		this.textures.windtexture = windData.image;
		if (this.windmesh) {
			// 更新windmesh的几何体属性
			this.windmesh.material.uniforms.u_wind.value = this.textures.windtexture;
		}

		this.on.windDataChanged.dispatch(windData);
	}

	setoption(option) {
		this.options = { ...this.options, ...option };
		this.windmesh.position.x = (this.options.maxpoint.x + this.options.minpoint.x) / 2;
		this.windmesh.position.y = (this.options.maxpoint.y + this.options.minpoint.y) / 2;
		this.windmesh.position.z = this.options.height;
		this.heightscale = this.options.heightScale;
	}

	setColor(defaultRampColors) {
		this.textures.colorRamp = this.getColorRamp(defaultRampColors);
	}

	getScreenMesh() {
		const particleCount = this._numParticles; // 粒子数量

		const geometry = new THREE.BufferGeometry();
		const segmentCount = particleCount;
		const positionArray = new Float32Array(segmentCount * 3); // 每个点3坐标
		const a_index = new Float32Array(segmentCount);

		for (let i = 0; i < particleCount; i++) {
			a_index[i] = i;
		}

		geometry.setAttribute('a_index', new THREE.BufferAttribute(a_index, 1));

		// 初始化位置（仅用于构建 geometry，实际位置来自 shader）
		for (let i = 0; i < positionArray.length; i += 3) {
			const z = 0;

			positionArray[i] = Math.random() * 1000;
			positionArray[i + 1] = Math.random() * 1000;
			positionArray[i + 2] = z;
		}

		geometry.setAttribute('position', new THREE.BufferAttribute(positionArray, 3));
		const ttl = this.options.trailLength ? this.options.trailLength : TRAIL_LENGTH;
		console.log('screenttl', ttl);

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
				u_trailLength: {
					value: ttl,
				},
				u_wind_max: {
					value: this.windData.SpeedMax,
				},
				u_wind_res: {
					value: new THREE.Vector3(
						this.windData.NumLatitude,
						this.windData.NumLongitude,
						this.windData.AltitudeLevels,
					),
				},
				u_mask: {
					value: new THREE.DataTexture(),
				},
				u_baseheight: {
					value: this.options.height,
				},
				u_showheight: {
					value: this.options.showAltitude,
				},
				u_colorful: {
					value: this.options.isColorful,
				},
				u_show_opacity: {
					value: 1,
				},
			},
			transparent: true,
			depthTest: false,
			blending: THREE.NormalBlending,
		});

		return new THREE.Points(geometry, material);
	}

	updateParticles(renderer, mask) {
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
			this.updateMesh.material.uniforms.u_particleCount.value = this.numParticles;
			this.updateMesh.material.uniforms.u_particles_res.value = this.particleStateResolution;
			this.updateMesh.material.uniforms.u_mask.value = mask;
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
			const ttl = this.options.trailLength ? this.options.trailLength : TRAIL_LENGTH;
			console.log('screenttl', ttl);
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
				u_wind_max: {
					value: this.windData.SpeedMax,
				},
				u_historyLength: {
					value: ttl,
				},
				u_particleCount: {
					value: this.numParticles,
				},
				u_wind_res: {
					value: new THREE.Vector3(
						this.windData.NumLatitude,
						this.windData.NumLongitude,
						this.windData.AltitudeLevels,
					),
				},
				u_speed_factor: { value: this.options.speedFactor },
				u_mask: {
					value: mask,
				},
				u_drop_rate: { value: this.options.dropRate },
				u_drop_rate_bump: { value: this.options.dropRateBump },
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

	addLinecutPlane(axios, value) {
		const u_axios = axios === 'x' ? 1 : 0;
		const opacity = 1;
		// 输入最大最小经纬度
		const minLon = this.options.minpoint.x,
			minLat = this.options.minpoint.y;
		const maxLon = this.options.maxpoint.x,
			maxLat = this.options.maxpoint.y;
		const planedepth = this.windData.AltitudeLevels * this.heightscale;
		const curcutlinenum =
			axios === 'x' ? minLon + value * (maxLon - minLon) : minLat + value * (maxLat - minLat);
		let vertices = null;
		// 顶点坐标（两个三角形构成一个矩形）
		if (axios === 'x') {
			vertices = new Float32Array([
				curcutlinenum,
				minLat,
				0,
				curcutlinenum,
				minLat,
				planedepth,
				curcutlinenum,
				maxLat,
				planedepth,

				curcutlinenum,
				maxLat,
				planedepth,
				curcutlinenum,
				maxLat,
				0,
				curcutlinenum,
				minLat,
				0,
			]);
		} else {
			vertices = new Float32Array([
				minLon,
				curcutlinenum,
				0,
				minLon,
				curcutlinenum,
				planedepth,
				maxLon,
				curcutlinenum,
				planedepth,

				maxLon,
				curcutlinenum,
				planedepth,
				maxLon,
				curcutlinenum,
				0,
				minLon,
				curcutlinenum,
				0,
			]);
		}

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
		// 片元着色器
		const fragmentShader = linecutfrag;

		const uniforms = {
			u_wind: { value: this.textures.windtexture },
			u_wind_min: {
				value: this.windData.SpeedMin,
			},
			u_wind_max: {
				value: this.windData.SpeedMax,
			},
			u_axios: {
				value: u_axios,
			},
			u_axios_value: {
				value: value,
			},
			u_color_ramp: { value: this.textures.colorRamp },
			u_wind_res: {
				value: new THREE.Vector3(
					this.windData.NumLatitude,
					this.windData.NumLongitude,
					this.windData.AltitudeLevels,
				),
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
			transparent: true,
			uniforms: uniforms,
		});

		// 创建 Mesh
		const mesh = new THREE.Mesh(geometry, material);
		mesh.name = 'cutlineplane';
		mesh.position.z = this.options.height;
		this.add(mesh);
	}

	enableCutLine(axios, value, windData) {
		const linecutplane = this.getObjectByName('cutlineplane');
		this.remove(linecutplane);
		let uniformvalue = 0;
		const maxnum = axios === 'x' ? this.windData.EndLongitude : this.windData.EndLatitude;
		const minnum = axios === 'x' ? this.windData.StartLongitude : this.windData.StartLatitude;
		if (value < minnum) {
			uniformvalue = -1;
		} else if (value > maxnum) {
			uniformvalue = 2;
		} else {
			uniformvalue = (value - minnum) / (maxnum - minnum);
		}
		window.uniformvalue = uniformvalue;
		console.log(axios, value, uniformvalue);
		this.addLinecutPlane(axios, uniformvalue);
		const path = [];
		if (axios === 'x') {
			path.push(
				{ x: value, y: windData.StartLatitude },
				{ x: value, y: windData.EndLatitude },
				{ x: windData.StartLongitude, y: windData.EndLatitude },
				{ x: windData.StartLongitude, y: windData.StartLatitude },
				{ x: value, y: windData.StartLatitude },
			);
		} else if (axios === 'y') {
			path.push(
				{ x: windData.StartLongitude, y: value },
				{ x: windData.EndLongitude, y: value },
				{ x: windData.EndLongitude, y: windData.EndLatitude },
				{ x: windData.StartLongitude, y: windData.EndLatitude },
				{ x: windData.StartLongitude, y: value },
			);
		}
		this.maskpath = path;
	}

	endCutLine() {
		const linecutplane = this.getObjectByName('cutlineplane');
		this.remove(linecutplane);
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
		const opacity = planeheight === -1 ? 0.8 : 1;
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
			u_wind_height_max: {
				value: this.windData.PerLayerMaxSpeeds[showheight],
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
				value: this.hebeimask,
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

		this.isolines = null;

		return mesh;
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
