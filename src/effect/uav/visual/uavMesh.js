//@ts-check
import NormalMesh from '@src/effect/NormalMesh';
import { ClickBehavior } from '@src/tools/behavior/clickBehavior';
import { GltfAnimationController } from '@src/tools/gltfAnimationController';
import { RemoterTransform } from '@src/tools/remoterNode';
import { Tags } from '@src/tools/tags/tags';
import { Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

const THREE = window.ftcity;

export class UavMesh extends Object3D {
	constructor() {
		super();
		this._loadGltf();

		this.clickBox = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3));
		this.clickBox.visible = false;
		this.clickBehavior = new ClickBehavior().attach(this.clickBox);

		// 为了规避高光效果节点下的内容无法被点击的问题
		const normalMesh = new NormalMesh(viewer, this.clickBox, {});
		viewer.threeLayer.addMesh(normalMesh);

		this._remoteTransform = new RemoterTransform();
		this.add(this._remoteTransform);
		this._remoteTransform.target = this.clickBox; // uavClickBox的位置会被设置到remoteTransform的位置下. 但是层级上clickBox在normalMesh上面

		this.on = {
			...this.clickBehavior.on,
		};
	}

	_loadGltf() {
		const loader = new GLTFLoader();

		// ✈️ 默认模型
		loader.load(new URL('/data/uav/uav.glb', import.meta.url).href, (gltf) => {
			this.gltfIdle = gltf; // 默认模型状态
			// config
			gltf.scene.scale.setScalar(2);
			// gltf.scene.scale.setScalar(15);
			gltf.scene.rotateX(Math.PI * 0.5);
			this.add(gltf.scene);

			Tags.set(gltf.scene, ['uav']);

			// 动画
			this.idleAnimation = new GltfAnimationController(gltf);
			this.idleAnimation.loop = THREE.LoopRepeat;
		});

		loader.load(new URL('/data/uav/uav-fall.glb', import.meta.url).href, (gltf) => {
			this.gltfFall = gltf; // 默认模型状态
			// config
			gltf.scene.scale.setScalar(2);
			gltf.scene.rotateZ(Math.PI * 0.5);
			gltf.scene.rotateX(Math.PI * 0.5);

			gltf.scene.position.copy({
				x: -0.5,
				y: 0.8,
				z: -2,
			});
			this.add(gltf.scene);

			Tags.add(gltf.scene, 'uav');

			// 动画
			this.fallAnimation = new GltfAnimationController(gltf);
		});

		// ✈️💥 模型
		loader.load(new URL('/data/uav/uav-exp.glb', import.meta.url).href, (gltf) => {
			this.gltfExp = gltf;
			// config
			gltf.scene.scale.setScalar(2);
			gltf.scene.rotateX(Math.PI * 0.5);
			gltf.scene.position.copy({
				x: 0,
				y: 0,
				z: 0.5,
			});
			gltf.scene.visible = false;
			this.add(gltf.scene);

			Tags.add(gltf.scene, 'uav');

			// 动画
			this.expAnimation = new GltfAnimationController(gltf);
			this.expAnimation.loop = THREE.LoopOnce;
		});

		// ✈️🌀 涡流
		loader.load(new URL('/data/uav/vortex.glb', import.meta.url).href, (gltf) => {
			this.gltfVortex = gltf;
			gltf.scene.scale.setScalar(20);
			gltf.scene.position.y = -0.5;
			gltf.scene.rotateX(Math.PI * 0.5);
			gltf.scene.rotateY(-Math.PI * 0.5);

			gltf.scene.visible = false;
			Tags.add(gltf.scene, 'effect');
			this.add(gltf.scene);

			this.effectController = new GltfAnimationController(gltf);
			this.effectController.playAll(5);
		});

		// // ✈️💥 爆炸
		// loader.load('./data/uav/uav-exp.glb', (gltf) => {
		// 	this.uavExpGltf = gltf;
		// 	gltf.scene.scale.set(1.5, 1.5, 1.5);
		// 	gltf.scene.rotateX(Math.PI * 0.5);
		// 	this.add(gltf.scene);
		// 	this.expAnimation = new GltfAnimationController(gltf);
		// 	this.expAnimation.loop = THREE.LoopOnce;
		// });
	}

	/**
	 * @param {'idle'| 'fly' | 'fall'  | "explode" | 'flyBegin' |'flyEnd'} state
	 */
	setState(state) {
		// prettier-ignore
		switch (state) {
		case 'fly': // 起飞降落
			Tags.$$(this,"uav").forEach(e=>e.visible =false)
			Tags.$$(this,"effect").forEach(e=>e.visible =true)
			this.gltfIdle.scene.visible =true
			break;
		case "fall":
			Tags.$$(this,"uav").forEach(e=>e.visible =false)
			Tags.$$(this,"effect").forEach(e=>e.visible =false)
			this.gltfFall.scene.visible =true
			this.fallAnimation.replayAll(2)
			break;
		case 'explode': // 碎裂
			this.explode();
			break;
		case 'flyBegin':
			Tags.$$(this,"uav").forEach(e=>e.visible =false)
			Tags.$$(this,"effect").forEach(e=>e.visible =false)
			this.gltfIdle.scene.visible =true
			this.idleAnimation.playAll()  
			// this.idleAnimation.playAll(0.2)
			break;
		case 'flyEnd':
			Tags.$$(this,"effect").forEach(e=>e.visible =false)
			break;
		}
	}

	explode() {
		Tags.findAll(this, 'uav').forEach((e) => (e.visible = false));
		this.gltfExp.scene.visible = true;
		this.expAnimation.replayAll();

		setTimeout(() => {
			this.gltfExp.scene.visible = false;
		}, 1500);
	}
}
