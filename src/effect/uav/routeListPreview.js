import { MiniSignal } from 'mini-signals';
import * as THREE from 'three';
import { animate } from 'animejs';
import { UAVApiHelper } from './tools/uavApiHelper';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';

// 模块常量 - 保存加载后的原始模型
let loadedModel = null;
const MODEL_LOAD_PROMISE = new GLTFLoader()
	.loadAsync(new URL('/data/glb/箭头.glb', import.meta.url).href)
	.then((gltf) => {
		loadedModel = gltf.scene;
		gltf.scene.traverse((child) => {
			if (child.isMesh  && child.geometry) {
				// child.geometry.rotateX(Math.PI / 2);
			}
		});
		return loadedModel;
	});

export class routeListPreview extends THREE.Object3D {
	on = {
		clear: new MiniSignal(),
	};

	paths = [];
	marks = [];
	routeObjects = [];

	async show() {
		this.clear();
		const res = await UAVApiHelper.getRoutreList();
		let decode = res.rows.map((item) => ({
			routeName: item.routeName,
			routeData: JSON.parse(item.routeData),
		}));
		console.log(decode);

		decode.forEach((item) => {
			const routeName = item.routeName;
			const pathData = item.routeData.path;
			if (!pathData[0]) return;

			// add path
			// const gisPath = new GisPath({ color: new THREE.Color(0x00d0ff).convertLinearToSRGB() });
			// gisPath.setCoordPath(pathData);
			// this.add(gisPath);
			// this.paths.push(gisPath);

			let start = pathData[0];
			let end = pathData[pathData.length - 1];

			let startZ = viewer.threeLayer.altitudeToVector3(start.z).x;
			let endZ = viewer.threeLayer.altitudeToVector3(end.z).x;

			start = viewer.threeLayer.coordinateToVector3(start, startZ);
			end = viewer.threeLayer.coordinateToVector3(end, endZ);

			let flyLine = createRouterPreview(start, end);
			this.add(flyLine.group);
			this.routeObjects.push(flyLine);

			// add mark
			// let marker = this._createRouteNameMark(routeName, pathData[0]);
			// this.marks.push(marker);
		});
	}

	_createRouteNameMark(routeName, coord) {
		let marker = new ftcity.ui.UIMarker([coord.x ?? 0, coord.y ?? 0, coord.z ?? 200], {
			content: `
				<div style="display: flex; align-items: center; white-space: nowrap; color: white; cursor: pointer; background-color: rgba(0, 0, 0, 0.5); padding: 5px; border-radius: 5px;"> 

					${routeName}
				</div>
			`,
			verticalAlignment: 'top',
			collision: false,
			collisionFadeIn: false,
		});
		marker.addTo(viewer.map);
		return marker;
	}

	clear() {
		this.paths.forEach((gisPath) => {
			gisPath.dispose();
		});

		this.marks.forEach((marker) => {
			marker.remove();
		});

		this.routeObjects.forEach((routeObj) => {
			routeObj.dispose();
		});
		this.routeObjects = [];
	}
}

function createRouterPreview(startPosition, endPosition) {
	if (!startPosition || !endPosition) return null;

	const lineWidth = 0.8;
	const lineColor = new THREE.Color("#d8ff5d");
	const arrowColor = new THREE.Color("#5dd9ff");
	const controlPointOffset = 10;

	// 创建向量
	const start = new THREE.Vector3(startPosition.x ?? 0, startPosition.y ?? 0, startPosition.z ?? 0);
	const end = new THREE.Vector3(endPosition.x ?? 0, endPosition.y ?? 0, endPosition.z ?? 0);

	const group = new THREE.Group();

	// 创建球体
	const createSphere = (position) => {
		const sphere = new THREE.Mesh(
			new THREE.PlaneGeometry(lineWidth * 30, lineWidth * 30 /* , 16, 16 */),
			new THREE.MeshBasicMaterial({
				alphaMap: new THREE.TextureLoader().load(
					new URL('/image/uav/Radial.png', import.meta.url).href,
				),
				color: lineColor,
				transparent: true,
				depthWrite: false,
				depthTest: false,
				opacity: 0.9,
			}),
		);
		sphere.position.copy(position);
		return sphere;
	};
	const startSphere = createSphere(start);
	const endSphere = createSphere(end);
	group.add(startSphere, endSphere);

	// 创建曲线控制点
	const midPoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
	const horizontalDistance = Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2));
	const baseArcHeight = Math.max(horizontalDistance * 0.3, 20);
	const controlPoint = midPoint.clone();
	controlPoint.z += baseArcHeight + controlPointOffset;

	// 创建线条
	const curve = new THREE.QuadraticBezierCurve3(start, controlPoint, end);
	const geometry = new THREE.TubeGeometry(curve, 64, lineWidth, 8, false);
	const material = new THREE.MeshBasicMaterial({
		color: lineColor,
		transparent: true,
		depthWrite: false,
		opacity: 1,
	});

	const lineMesh = new THREE.Mesh(geometry, material);
	lineMesh.renderOrder = 5;
	group.add(lineMesh);

	// 创建移动小球组
	const movingBallGroup = new THREE.Group();
	movingBallGroup.renderOrder = 10;
	movingBallGroup.position.copy(start);
	group.add(movingBallGroup);

	// 异步加载模型并添加到组中
	MODEL_LOAD_PROMISE.then((originalModel) => {
		const clonedModel = originalModel.clone();
		// 调整模型缩放，使其与原来的球体大小相当
		const baseScale = lineWidth * 5 * 2; // 基于原来的球体半径
		clonedModel.scale.set(baseScale, baseScale, baseScale);
		// 设置模型材质属性
		clonedModel.traverse((child) => {
			if (child.isMesh && child.material) {
				child.material.color = arrowColor;
				child.material = child.material.clone();
				child.material.transparent = true;
				child.material.depthTest = false;
				child.material.depthWrite = false;
				child.renderOrder = 20;
			}
		});
		movingBallGroup.add(clonedModel);
	}).catch((error) => {
		console.error('模型加载失败:', error);
		// 如果模型加载失败，创建一个简单的球体作为后备
		const ballColor = new THREE.Color(lineColor);
		const ballRadius = lineWidth * 5;
		const fallbackBall = new THREE.Mesh(
			new THREE.SphereGeometry(ballRadius, 16, 16),
			new THREE.MeshBasicMaterial({
				color: ballColor.multiplyScalar(1.5),
				transparent: true,
				depthTest: false,
			}),
		);
		movingBallGroup.add(fallbackBall);
	});

	// 创建动画
	const obj = { alpha: 0 };
	const ballAnimation = animate(obj, {
		alpha: [0, 1],
		duration: (3000 + Math.random() * 2000) * curve.getLength() * 0.05,
		loop: true,
		ease: 'linear',
		onUpdate: (animation) => {
			const alpha = animation.targets[0].alpha;
			const point = curve.getPoint(alpha);
			movingBallGroup.position.copy(point);

			// 计算曲线朝向
			const tangent = curve.getTangent(alpha);
			const nextPoint = point.clone().add(tangent);

			// 创建矩阵，Z轴朝上
			const matrix = new THREE.Matrix4();
			matrix.lookAt(point, nextPoint, new THREE.Vector3(0, 0, 1));

			// 应用旋转
			movingBallGroup.quaternion.setFromRotationMatrix(matrix);

			let zoom = viewer.map.getZoom();
			let scale = 12 / zoom;
			movingBallGroup.scale.set(scale, scale, scale);
		},
	});

	return {
		group,
		animate: () => {},
		dispose: () => {
			// 停止动画
			ballAnimation?.cancel();

			// 释放小球组资源
			movingBallGroup.traverse((child) => {
				if (child.isMesh) {
					child.geometry?.dispose();
					if (Array.isArray(child.material)) {
						child.material.forEach((material) => material.dispose());
					} else {
						child.material?.dispose();
					}
				}
			});

			// 释放其他资源
			geometry?.dispose();
			material?.dispose();
			startSphere.geometry?.dispose();
			startSphere.material?.dispose();
			endSphere.geometry?.dispose();
			endSphere.material?.dispose();
			group.removeFromParent();
		},
	};
}
