const THREE = window.ftcity;

const _vec = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _matrix = new THREE.Matrix4();

/**
 * 这个节点会将自己的坐标推送弄到目标节点,
 * 具体来说, 目标物体会被吸附到当前物体上. 这在逻辑关系和层级关系不一致的时候很有用.
 * 比如, 我要抓取一个东西,但是这个东西是别人写的. 我可以将其吸附到我代码控制的这个物体上.
 */
export class RemoterTransform extends THREE.Mesh {
	constructor() {
		super();
		this.name = 'remoterTransform';
	}

	/**
	 * @type {THREE.Object3D}
	 */
	_target;
	get target() {
		return this._target;
	}
	set target(value) {
		this._target = value;
		this._syncMatrix();
	}

	onBeforeRender() {
		if (!this.target) return;
		this._syncMatrix();
	}

	_syncMatrix() {
		let transform = _matrix.copy(this.matrixWorld);

		if (this.target.parent) {
			transform = transform.premultiply(this.target.parent.matrixWorld);
		}

		transform.decompose(_vec, _quat, _scale);
		this.target.position.copy(_vec);
		this.target.quaternion.copy(_quat);
		this.target.scale.copy(_scale);
	}
}
