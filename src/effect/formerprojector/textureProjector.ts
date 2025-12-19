import * as THREE from 'three';
import { Object3D } from 'three';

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

const fragmentShader = /* glsl */ `//
uniform sampler2D map;
uniform mat4 clipMatrix;
varying vec3 vPositionWS;
varying vec3 vClipPosition;
uniform float opacity;

void main() {
    vec2 uv = vClipPosition.xy;
    if(any(lessThan(vClipPosition, vec3(0.0))) || any(greaterThan(vClipPosition, vec3(1.0)))  ) {
        discard;
    }

    gl_FragColor = texture2D(map,uv);
    gl_FragColor.a *= opacity;
}
`;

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
export class FMTextureProjector extends THREE.Mesh {
	//
	// static
	/** 模版材质 */
	static materialTemplate = new THREE.ShaderMaterial({
		transparent: true,
		polygonOffset: true,
		polygonOffsetFactor: -1,
		polygonOffsetUnits: -1,
		uniforms: {
			map: { value: null },
			clipMatrix: { value: null },
			opacity: { value: 1 },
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
		if ('map' in this._material) {
			this._material.map = value;
		}
		this._map = value;
	}
	private _map = new THREE.Texture();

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
	_material = FMTextureProjector.materialTemplate.clone();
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

		this._updateClipMatrix();
		_material.uniforms['clipMatrix'] = {
			get value() {
				return getClipMatrix();
			},
		};
		_material.uniforms['map'] = {
			get value() {
				return getMap();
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
		decalMesh.renderOrder = 3;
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
