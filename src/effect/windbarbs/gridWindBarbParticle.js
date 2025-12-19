import { bindColor, bindUinform, colorUniform } from '@src/tools/uniformTool';
import frag from './shader/gridBarbParticle/frag.glsl';
import vert from './shader/gridBarbParticle/vert.glsl';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MiniSignal } from 'mini-signals';

const THREE = window.ftcity;

const _v3 = new THREE.Vector3();
const _s3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _mat4 = new THREE.Matrix4();

const MAX_HEIGHT = 25;
const MAX_WIDTH = 25;
const MAX_DEPTH = 25;
const MAX_COUNT = MAX_WIDTH * MAX_HEIGHT * MAX_DEPTH;

export class GridWindBarbParticle extends THREE.Object3D {
	constructor(options = {}) {
		super();
		this._options = {
			...options,
			widthNum: 10,
			heightNum: 10,
			depthNum: 10,
			useGltfGeometry: true,
			gltfPath: './data/glb/风羽3d组.glb',
		};
		this._options;
		console.log(this._options);
		this.windMap = null;
		this._material = this._createMaterial();
		this._mesh = new THREE.InstancedMesh(
			new THREE.BufferGeometry(), //.rotateX(Math.PI / 2),
			this._material,
			MAX_COUNT,
		);
		this._mesh.frustumCulled = false;
		this._loaded = false;

		this.color = '#ffffff';
		this.add(this._mesh);
		this._updateGeometry();
		this._updateInstance();

		this.onDispose = new MiniSignal();
	}
	// #########################################################
	// #region 位置参数
	// baseHeight = 1500;
	// heightScale = 15;
	// #endregion
	// ###########################################################

	// #########################################################
	// #region 规模参数
	get instanceSize() {
		return this._instanceSize;
	}
	set instanceSize(value) {
		this._instanceSize = value;
		this._updateGeometry();
	}
	_instanceSize = 0.4;

	get widthNum() {
		return this._options.widthNum;
	}
	set widthNum(value) {
		this._options.widthNum = value;
		this._updateInstance();
	}

	get heightNum() {
		return this._options.heightNum;
	}
	set heightNum(value) {
		this._options.heightNum = value;
		this._updateInstance();
	}

	get depthNum() {
		return this._options.depthNum;
	}
	set depthNum(value) {
		this._options.depthNum = value;
		this._updateInstance();
	}
	// #endregion
	// #########################################################

	setTransformFromWindData(windData) {
		this._windData = windData;
		this._updateTransformFromWindData(windData);
	}

	_updateGeometry() {
		if (this._options.useGltfGeometry) {
			if (this._loaded) {
				this._updateGltfGeometrySize();
			} else {
				this._loaded = true;
				this._loadGltf();
			}
		} else {
			this._updatePlaneGeometry();
		}
	}

	_updatePlaneGeometry() {
		this._mesh.geometry?.dispose();
		this._mesh.geometry = new THREE.PlaneGeometry(this._instanceSize, this._instanceSize).rotateZ(
			Math.PI / 2,
		);
	}

	_updateGltfGeometrySize() {
		if (this._cacheGeometry) {
			this._mesh.geometry = this._cacheGeometry
				.clone()
				.scale(this._instanceSize, this._instanceSize, this._instanceSize);
		}
	}

	_loadGltf() {
		new GLTFLoader().loadAsync(this._options.gltfPath).then((gltf) => {
			if (gltf.scene.children[0].geometry) {
				this._cacheGeometry = gltf.scene.children[0].geometry;
				this._cacheGeometry.rotateX(Math.PI / 2);
				this._cacheGeometry.rotateZ(Math.PI / 2);
				this._updateGltfGeometrySize();
			}
		});
	}

	_updateInstance() {
		let { widthNum: width, heightNum: height, depthNum: depth } = this._options;
		width = Math.min(width, MAX_WIDTH);
		height = Math.min(height, MAX_HEIGHT);
		depth = Math.min(depth, MAX_DEPTH);

		const stepWidth = 1 / width;
		const stepHeight = 1 / height;
		const stepDepth = 1 / depth;

		for (let i = 0; i < width; i++) {
			for (let j = 0; j < height; j++) {
				for (let k = 0; k < depth; k++) {
					_v3.set(stepWidth * i - 0.5, stepHeight * j - 0.5, stepDepth * k - 0.5);
					_s3.set(1, 1, 1);
					_quat.set(0, 0, 0, 1);
					let id = i * height * depth + j * depth + k;
					this._mesh.setMatrixAt(id, _mat4.compose(_v3, _quat, _s3));
				}
			}
		}
		this._mesh.count = width * height * depth;
		this._mesh.instanceMatrix.needsUpdate = true;
	}

	_updateTransformFromWindData(windData) {
		// 更新位置
		const { maxpoint, minpoint, AltitudeLevels } = windData;
		this.position.copy(minpoint).add(maxpoint).multiplyScalar(0.5);
		this.position.z = (AltitudeLevels * this._options.heightScale) / 2 + windData.height;

		const size = new THREE.Vector3().subVectors(maxpoint, minpoint);
		// size.z = AltitudeLevels * 15;
		size.z = AltitudeLevels * this._options.heightScale; //this.heightScale;
		this._mesh.scale.set(size.x / 2, size.y / 2, size.z);
	}

	_createMaterial() {
		const texture = new THREE.TextureLoader().load('./data/wind/sourse/windbarbs.png');
		texture.anisotropy = 16;
		// texture.minFilter = THREE.LinearFilter;
		// texture.wrapT = THREE.ClampToEdgeWrapping;
		// texture.wrapS = THREE.ClampToEdgeWrapping;

		return new THREE.ShaderMaterial({
			defines: {
				USE_GLTF_GEOMETRY: this._options.useGltfGeometry,
			},
			uniforms: {
				uBarbMap: { value: texture }, // 风羽精灵图
				uWindMap: bindUinform(() => this.windMap),
				uColor: bindColor(() => this.color),
				uUseDirColor: { value: true }, // 颜色加上风向
				uUsePowerLight: { value: true }, // 亮度加上风力强度
				uColorRamp: { value: this._options.colorRamp },
				uClip: { value: 0 },
			},
			// blending: THREE.AdditiveBlending,
			transparent: false,
			// depthWrite: false,
			side: THREE.DoubleSide,
			vertexShader: vert,
			fragmentShader: frag,
		});
	}
}
