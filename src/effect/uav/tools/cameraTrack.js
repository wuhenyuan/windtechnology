import { vector3ToCoord } from '@src/tools/vector3ToCoord';
import { createTimer } from 'animejs';
const THREE = window.ftcity;

const _v = new THREE.Vector3();
// const _v1 = new THREE.Vector3();
// const _v2 = new THREE.Vector3();
// const _quat = new THREE.Quaternion();
// const _mat = new THREE.Matrix4();

/**
 *  这个类会在lock为true的时候将maptalks摄像机锁定到Object3D
 */
export class CameraTracker {
	zoom = 16;

	/**
	 * @param {THREE.Object3D} target
	 */
	constructor(target) {
		this.target = target;
		this.timer = createTimer({
			autoplay: false,
			onBeforeUpdate: () => this.onUpdate()
		});
	}

	get lock() {
		return this._lock;
	}
	set lock(value) {
		this._lock = value;
		if (this._lock) {
			viewer.map.options.dragPan = false;
			this.timer.play();
		} else {
			viewer.map.options.dragPan = true;
			this.timer.pause();
		}
	}
	_lock = false;

	onUpdate() {
		this.target.updateMatrixWorld();
		let worldPos = this.target.getWorldPosition(_v);
		let coord = vector3ToCoord(worldPos);
		// viewer.map.setCenterAndZoom(coord, this.zoom);
		viewer.map.setCenter(coord);
	}

	dispose() {
		this.timer.cancel();
		this.timer = null;
		this.target = null;
	}
}
