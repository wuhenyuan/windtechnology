// @ts-check

import * as THREE from 'three';
import { defineDebugScene } from './defineDebugScene';

const _box = new THREE.Box3();

/**
 * 地图上的矩形框定位器， 用来将three.js中的对象
 * 定位到地图上的一个矩形框中
 */
export class BoxLocator {
	/**
	 * 将一个 BoxMesh 对象定位到一个矩形框中
	 * @param {THREE.Object3D} obj
	 * @param {THREE.Vector3} minPoint
	 * @param {THREE.Vector3} maxPoint
	 * @param {number} height
	 */
	static setTransformFromMinMax(obj, minPoint, maxPoint, height = 0) {
		_box.min.set(minPoint.x, minPoint.y, 0);
		_box.max.set(maxPoint.x, maxPoint.y, height);
		const size = _box.getSize(new THREE.Vector3());
		const center = _box.getCenter(new THREE.Vector3());
		center.z = height / 2;
		obj.position.copy(center);
		obj.scale.copy(size);
	}

	/**
	 * 将一个 BoxMesh 对象定位到地图上的一个矩形框中
	 * @param {THREE.Object3D} obj
	 * @param {number[]} coordMin
	 * @param {number[]} coordMax
	 * @param {number} height
	 */
	static setTransformFromCoordMinMax(obj, coordMin, coordMax, height = 0) {
		const minPoint = viewer.threeLayer.coordinateToVector3(coordMin);
		const maxPoint = viewer.threeLayer.coordinateToVector3(coordMax);
		BoxLocator.setTransformFromMinMax(obj, minPoint, maxPoint, height);
	}
}

export default defineDebugScene((viewer) => {
	const scene = viewer.threeLayer.getScene();
	const map = viewer.threeLayer.getMap();

	map.setCenter([114.3145, 22.5432]);
	map.setZoom(10);

	const boxMesh = new THREE.Mesh(
		new THREE.BoxGeometry(1, 1, 1),
		new THREE.MeshBasicMaterial({ color: 0xff0000 }),
	);
	scene.add(boxMesh);

	const coordMin = [114.3145, 22.5432];
	const coordMax = [114.42, 22.7];

	// ==========================================================
	// 测试 setTransformFromMinMax
	// =============================
	const minPoint = viewer.threeLayer.coordinateToVector3(coordMin);
	const maxPoint = viewer.threeLayer.coordinateToVector3(coordMax);
	BoxLocator.setTransformFromMinMax(boxMesh, minPoint, maxPoint, 200);

	// ==========================================================
	// 测试 setTransformFromCoordMinMax
	// =============================
	BoxLocator.setTransformFromCoordMinMax(boxMesh, coordMin, coordMax, 200);
});
