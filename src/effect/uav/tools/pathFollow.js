import { GisPath } from '../gisPath';

/**
 * 用于跟随gisPath, 需要放在gisPath下方. 根据progress的值出现在gisPath的当前进度位置
 */
export class PathFollower extends THREE.Object3D {
	constructor() {
		super();
		this._progress = 0; // 初始化 _progress

		this.addEventListener('added', () => {
			this.progress = this.progress;
		});
	}

	/**
	 * @param {GisPath} gisPath -
	 */
	get gisPath() {
		if ((!this.parent) instanceof GisPath) {
			console.warn('parent is not GisPath');
		}
		return this.parent;
	}

	get progress() {
		return this._progress;
	}
	set progress(value) {
		this._progress = value;
		if (this.gisPath && this.curve) {
			const point = this.curve.getPointAt(value);

			const tangent = this.curve.getTangentAt(value);

			this.position.copy(point);
			// 计算旋转
			const up = new THREE.Vector3(0, 1, 0); // Y轴朝上
			const axis = new THREE.Vector3().crossVectors(up, tangent).normalize();
			const angle = Math.acos(up.dot(tangent));
			this.quaternion.setFromAxisAngle(axis, angle);
		}
	}

	/** @type {THREE.Curve} */
	get curve() {
		return this.gisPath.curve;
	}

	dispose() {
		this.removeFromParent();
		delete this.curve;
	}
}
