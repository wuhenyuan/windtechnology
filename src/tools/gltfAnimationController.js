import { createTimer } from 'animejs';

export class GltfAnimationController {
	/**
	 * @param {import("three/examples/jsm/Addons.js").GLTF} gltf
	 */
	constructor(gltf) {
		this.gltf = gltf;
		this.mixer = new THREE.AnimationMixer(gltf.scene);
		this.timer = createTimer({
			onUpdate: (t) => {
				this.mixer.update(t.deltaTime * 0.001);
			},
		});

		this.getAllAction().forEach((action) => {
			action.clampWhenFinished = true;
		});
	}

	/**
	 * @param {THREE.AnimationActionLoopStyles} value
	 */
	set loop(value) {
		this.getAllAction().forEach((action) => {
			action.loop = value;
		});
	}

	playAll(timeScale = 1) {
		this.timer.play();
		this.gltf.animations.forEach((clip) => {
			const action = this.mixer.clipAction(clip);
			action.timeScale = timeScale;
			if (action.time >= clip.duration) action.reset();
			action.paused = false;
			action.play();
		});
	}

	resetAll() {
		this.getAllAction().forEach((action) => {
			action.reset();
		});
	}

	replayAll(timeScale = 1) {
		this.resetAll();
		this.playAll(timeScale);
	}

	pauseAll() {
		this.getAllAction().forEach((action) => {
			action.paused = true;
		});
	}

	getAllAction() {
		return this.gltf.animations.map((c) => this.mixer.clipAction(c));
	}

	dispose() {
		this.gltf = null;
		this.timer.complete();
		this.mixer.stopAllAction();
	}
}
