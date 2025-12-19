export class Behavior {
	static GetObject3DBehavior(target) {
		return target.userData['behavior'] ?? [];
	}

	/**
	 * @param {THREE.Object3D} target
	 */
	attach(target) {
		if (this.target) {
			this.detach(this.target);
			target.userData['behavior'] = target.userData['behavior'].filter((b) => b !== this);
		}
		this.target = target;
		target.userData['behavior'] ??= [];
		target.userData['behavior'].push(this);

		return this
	}

	detach(target) {}

	dispose() {}
}
