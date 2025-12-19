import * as THREE from 'three';
import { Object3D } from 'three';
import fragmentShader from './shaders/project.frag.glsl';

const VEC_ZERO = Object.freeze(new THREE.Vector3(0, 0, 0));
const _tempBox = new THREE.Box3(); // 临时复用变量优化gc
const _tempVec = new THREE.Vector3();

const NORMALIZED_PROJECTOR_MATRIX = new THREE.Matrix4(
	1,
	0,
	0,
	0,
	0,
	1,
	0,
	0,
	0,
	0,
	1,
	0,
	0.5,
	0.5,
	0.5,
	0,
).transpose();

//@note vertexShader
const vertexShader = /* glsl */ `//
varying vec3 vPositionWS;
varying vec3 vClipPosition;
uniform mat4 clipMatrix;

void main() {
    vPositionWS = (modelMatrix * vec4(position, 1.0)).xyz;
    vClipPosition = (clipMatrix * vec4(vPositionWS, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// const fragmentShader = /* glsl */ `//

// precision mediump float;
// precision highp sampler3D;

// uniform mat4 clipMatrix;
// varying vec3 vPositionWS;
// varying vec3 vClipPosition;

// uniform sampler3D u_wind;
// uniform float u_wind_max;
// uniform float u_show_alt;
// uniform vec3 u_wind_res;
// uniform float u_opacity;

// uniform sampler2D u_color_ramp;
// uniform sampler2D u_mask;

// float getMaskAlpha(vec2 uv,float z) {
//     float raw = texture(u_wind, vec3(uv, z)).a;
//     float alpha = step(0.0001, raw);
//     return alpha;
// }

// float computeFeatherAlpha(vec2 uv,float z) {
//     vec2 px = 1.0 / u_wind_res.xy;
//     float edgeScore = 0.0;
//     float count = 0.0;

//     // 3x3 范围内差值（包括自身和8邻域）
//     for (int dx = -1; dx <= 1; dx++) {
//         for (int dy = -1; dy <= 1; dy++) {
//             vec2 offset = vec2(float(dx), float(dy)) * px;
//             float a = getMaskAlpha(uv + offset,z);
//             edgeScore += a;
//             count += 1.0;
//         }
//     }

//     // 平均 alpha：越接近透明边缘，平均值越低
//     float avgAlpha = edgeScore / count;

//     // feather：中心区域返回1，边缘逐渐向0过渡
//     return smoothstep(0.0, 1.0, avgAlpha);
// }

// void main() {

//     vec2 uv = vClipPosition.xy;
//     if(any(lessThan(vClipPosition, vec3(0.0))) || any(greaterThan(vClipPosition, vec3(1.0)))  ) {
//         discard;
//     }

//     float z = u_show_alt / u_wind_res.z;
//     vec2 newuv = vec2(uv.x, uv.y);
//     vec3 texCoord = vec3(newuv, z);
//     vec4 windSample = texture(u_wind, texCoord);
//     float xyzspeed = windSample.a * u_wind_max;
//     vec2 uvsample = windSample.rg * 2.0 - 1.0;
//     float speed = xyzspeed * length(uvsample);

//     if (abs(uvsample.x) < 0.004 && abs(uvsample.y) < 0.004) {
//         speed = 0.0;
//     }

//     // float speed_t = clamp(speed / 24.0, 0.0, 1.0);
//     float speed_t = clamp(windSample.a, 0.0, 1.0);
//     vec2 rampUV = vec2(speed_t, 0.5);
//     vec4 rampColor = texture2D(u_color_ramp, rampUV);

//     float feather = computeFeatherAlpha(newuv,z);
//     vec4 maskrgba = texture2D(u_mask,uv);
//     float finalAlpha = u_opacity * maskrgba.a * feather;

//     gl_FragColor = vec4(rampColor.rgb * 0.5, finalAlpha);
//     // gl_FragColor = vec4(1.0,1.0,1.0,0.3);
// }

// `;

export const isProjectorDecalMeshSymbol = Symbol('isProjectorDecal');
export const isMaterialSetupSymbol = Symbol('isMaterialInjectClip');

/**
 * 用于向Mesh添加图片投影, 可以通过 {@link filterPredicate} 来过滤哪些模型需要投影
 * @example```ts
 * let textureProjector = new TextureProjector()
 * textureProjector.size.set(40, 40, 30)
 * textureProjector.filterPredicate = mesh => isMaptalksProxyMesh(mesh)
 * textureProjector.map = new THREE.TextureLoader().load("/1.jpg")
 * scene.add(textureProjector)
 * ```
 */
export class TextureProjector extends THREE.Mesh {
	//
	// static
	/** 模版材质 */
	static materialTemplate = new THREE.ShaderMaterial({
		transparent: true,
		polygonOffset: true,
		polygonOffsetFactor: -1,
		polygonOffsetUnits: -1,
		uniforms: {
			u_wind: { value: null },
			clipMatrix: { value: null },
			u_wind_max: {
				value: 10,
			},

			u_show_alt: {
				value: 0,
			},
			u_color_ramp: { value: null },
			u_wind_res: {
				value: new THREE.Vector3(1, 1, 1),
			},
			u_mask: {
				value: null,
			},
			u_opacity: {
				value: 1,
			},
			u_terrain: { value: new THREE.TextureLoader().load('./data/wind/img/tiftest.png') },
		},

		vertexShader: vertexShader,
		fragmentShader: fragmentShader,
	});

	/** 检查一个对象是否是Texture生成的材质 */
	public static isProjectorDecalMesh(object: THREE.Object3D) {
		return isProjectorDecalMeshSymbol in object;
	}

	/** 检查一个对象是否已经Setup过了 */
	public static isMaterialSetup(material: THREE.Material) {
		return isMaterialSetupSymbol in material;
	}

	/** 定义投影盒的大小 */
	public readonly size = new THREE.Vector3(1, 1, 1);

	/** 谓词函数, 用来过滤在哪些模型上需要投影 */
	public filterPredicate: (mesh: THREE.Mesh) => boolean;

	/** 投影的贴图 */
	public get map() {
		return this._map;
	}
	public set map(value: THREE.Texture | null) {
		if (value && value === this._map) return;
		if ('u_wind' in this._material) {
			this._material.u_wind = value;
		}
		this._map = value;
	}
	private _map = new THREE.Texture();

	public get windata() {
		return this._windata;
	}
	public set windata(value: Object | null) {
		if ('u_wind_max' in this._material) {
			this._material.uniforms.u_wind_max.value = value.SpeedMax;
		}
		if ('u_show_alt' in this._material) {
			this._material.uniforms.u_show_alt.value = 18;
		}
		if ('u_wind_res' in this._material) {
			this._material.uniforms.u_wind_res.value = new THREE.Vector3(
				value.NumLatitude,
				value.NumLongitude,
				value.AltitudeLevels,
			);
		}
		this._windata = value;
	}
	private _windata = {};

	public get colorRamp() {
		return this._colorRamp;
	}

	public set colorRamp(value: THREE.Texture | null) {
		if ('u_color_ramp' in this._material) {
			this._material.u_color_ramp = value;
		}
		this._colorRamp = value;
	}
	private _colorRamp = new THREE.Texture();

	public get mask() {
		return this._mask;
	}

	public set mask(value: THREE.Texture | null) {
		if ('u_mask' in this._material) {
			this._material.u_mask = value;
		}
		this._mask = value;
	}
	private _mask = new THREE.Texture();

	/** 是否自动更新 */
	public get autoUpdate() {
		return this._autoUpdate;
	}
	public setAutoUpdate(value: boolean, interval: number = 50) {
		this._autoUpdate = value;
		this._autoUpdateInterval = interval;
		clearInterval(this._autoUpdateTimer);
		if (value) {
			this._autoUpdateTimer = setInterval((e) => {
				this.update();
			}, this._autoUpdateInterval);
		}
	}
	private _autoUpdate: boolean;
	private _autoUpdateTimer: number;
	private _autoUpdateInterval: number;

	/** 自定义投影的材质 */ // @todo
	// public get customMaterial() {
	//     return this._material
	// }
	// public set customMaterial(value) {
	//     if (value === this._material) return
	//     this._material = value
	//     this._setupMaterial(this._material)
	//     this._material.uniforms.map.value = this.map
	//     this._decals.forEach((decal) => {
	//         decal.material = this._material
	//     })
	// }

	_box = new THREE.Box3();
	_decals: THREE.Mesh[] = [];
	_lastIntersectedMeshes = new Set<THREE.Mesh>();
	_lastWorldMatrix = new THREE.Matrix4();
	_material = TextureProjector.materialTemplate.clone();
	_clipMatrix = new THREE.Matrix4();

	constructor(options?: {
		/**是否自动更新 @default true */
		autoUpdate?: boolean;
		/**自动更新的间隔 @default 64 */
		autoUpdateInterval?: number;
	}) {
		super();
		this.name = 'ProjectorDecal';
		this._setupMaterial(this._material);
		this.setAutoUpdate(options?.autoUpdate ?? true, options?.autoUpdateInterval ?? 64);
	}

	/** 更新投影模型 */
	public update(force = false) {
		const scene = this.getRoot();
		if (!scene) return console.warn('ProjectorDecal 必须添加到场景中');

		this._updateBox();
		this._updateClipMatrix();

		// #Step 1 查找所有相交的物体
		const intersectedMeshes = this._findIntersectedMeshes();
		const isMeshesUnchanged = isSetEqual(intersectedMeshes, this._lastIntersectedMeshes);

		//非强制更新的情况下 如果 相交的物体没有变化 且 世界矩阵没有变化 则不需要更新
		if (!force && isMeshesUnchanged && this._lastWorldMatrix.equals(this.matrixWorld)) {
			return;
		}

		// #Step 2  清除旧的贴花
		this.clearAllDecals();

		// #Step 3 生成新贴花
		intersectedMeshes.forEach((mesh) => {
			this._decals.push(this._createDecal(mesh));
		});

		// #Step 4 更新状态
		this._lastIntersectedMeshes = intersectedMeshes;
		this._lastWorldMatrix.copy(this.matrixWorld);
	}

	public dispose() {
		this.removeFromParent();
		this.clearAllDecals();
		this.setAutoUpdate(false);

		this._material.dispose();
		this._lastIntersectedMeshes.clear();
		this._decals.length = 0;
	}

	/** 清除所有贴花 */
	public clearAllDecals() {
		this._decals.forEach((decal) => {
			decal.removeFromParent();
			// decal.geometry.dispose()
		});
		this._decals.length = 0;
	}

	/** 向上查找根节点 */
	public getRoot() {
		let mark = this.parent;
		if (!mark) return null; // 没有父节点，返回null
		// 如果父节点是Scene 或者根节点，就停止查找
		while (mark.parent) {
			mark = mark.parent;
		}

		return mark as THREE.Scene | Object3D;
	}

	_updateClipMatrix() {
		this._clipMatrix
			.compose(this.position, this.quaternion, this.size)
			.invert()
			.premultiply(NORMALIZED_PROJECTOR_MATRIX);
	}

	_setupMaterial(_material: THREE.ShaderMaterial) {
		if (!_material) return;
		if (isMaterialSetupSymbol in _material) return;
		_material[isMaterialSetupSymbol] = true;

		const getClipMatrix = () => this._clipMatrix;
		const getMap = () => this.map;
		const getMask = () => this.mask;
		const getColorRamp = () => this.colorRamp;
		const getWindmax = () => {
			return this.windata.SpeedMax;
		};
		const getShowAlt = () => 18;
		const getWindRes = () => {
			return new THREE.Vector3(
				this.windata.NumLatitude,
				this.windata.NumLongitude,
				this.windata.AltitudeLevels,
			);
		};

		this._updateClipMatrix();
		_material.uniforms['clipMatrix'] = {
			get value() {
				return getClipMatrix();
			},
		};
		_material.uniforms['u_wind'] = {
			get value() {
				return getMap();
			},
		};
		_material.uniforms['u_mask'] = {
			get value() {
				return getMask();
			},
		};
		_material.uniforms['u_color_ramp'] = {
			get value() {
				return getColorRamp();
			},
		};
		_material.uniforms['u_wind_max'] = {
			get value() {
				return getWindmax();
			},
		};

		_material.uniforms['u_show_alt'] = {
			get value() {
				return getShowAlt();
			},
		};
		_material.uniforms['u_wind_res'] = {
			get value() {
				return getWindRes();
			},
		};
	}

	_findIntersectedMeshes() {
		const scene = this.getRoot();
		if (!scene) return new Set<THREE.Mesh>();

		const intersectedMeshes = new Set<THREE.Mesh>();
		scene.traverseVisible((mesh) => {
			//跳过自己
			if (mesh === this) return;
			//跳过贴花
			if (mesh[isProjectorDecalMeshSymbol]) return;
			//跳过非Mesh
			if (!(mesh instanceof THREE.Mesh)) return;
			//检测是否相交
			if (!this._box.intersectsBox(_tempBox.setFromObject(mesh))) return;
			//应用过滤谓词函数
			if (this.filterPredicate && !this.filterPredicate(mesh)) return;

			intersectedMeshes.add(mesh);
		});
		return intersectedMeshes;
	}

	_createDecal(mesh: THREE.Mesh) {
		const decalMesh = mesh.clone();
		decalMesh.material = this._material;

		decalMesh.name = 'ProjectorDecalMesh';
		decalMesh[isProjectorDecalMeshSymbol] = true; // 标记为 ProjectorDecal

		decalMesh.updateMatrixWorld();
		decalMesh.renderOrder = 1;
		decalMesh.matrixWorldAutoUpdate = false;
		this.attach(decalMesh);

		this._decals.push(decalMesh);
		return decalMesh;
	}

	_updateBox() {
		this._box.setFromCenterAndSize(VEC_ZERO, this.size);
		this._box.applyMatrix4(this.matrixWorld);
	}
}

/**
 * 比较两个Set是否相等
 */
function isSetEqual<T>(a: Set<T>, b: Set<T>) {
	if (a.size !== b.size) return false;
	for (const v of a) {
		if (!b.has(v)) return false;
	}
	return true;
}
