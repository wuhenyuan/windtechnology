import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import * as THREE from 'three';

/**
 * 用于显示预警区域的视觉效果
 */
export class AlertArea extends THREE.Object3D {
	constructor() {
		super();
		this._opacity = 1.0; // 默认不透明度
		this._loadGltf();
	}

	get opacity() {
		return this._opacity;
	}

	set opacity(value) {
		this._opacity = value;
		this.traverse((obj) => {
			if (obj.isMesh) {
				if (Array.isArray(obj.material)) {
					obj.material.forEach((material) => {
						material.transparent = true;
						material.opacity = this._opacity;
					});
				} else {
					obj.material.transparent = true;
					obj.material.opacity = this._opacity;
				}
			}
		});
	}

	_loadGltf() {
		new GLTFLoader().load(new URL('/data/glb/告警区域.glb', import.meta.url).href, (gltf) => {
			gltf.scene.rotateX(Math.PI * 0.5);
			this.add(gltf.scene);

			this.opacity = this.opacity; //  更新透明度
		});
	}
}
