/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-05-29 17:15:32
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-06-03 16:52:31
 * @FilePath: \windtechnology\src\effect\windVolume\cuttingEditor\cuttingEditor.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import { DepthEffect, EffectPass } from 'postprocessing';
// import * as THREE from "three"
import { Camera, Object3D, Plane, Raycaster } from 'three';

const THREE = window.ftcity;
const _vec2 = new THREE.Vector2();
const _vec3 = new THREE.Vector3();

const debugPointGeometry = new THREE.SphereGeometry(0.005);
const debugPointMaterial = new THREE.MeshBasicMaterial({
	color: 0xff0000,
	depthTest: false
});

/**
 * windVolume剖切编辑器
 */
export class CuttingEditor extends Object3D {
	constructor(camera, renderer, map) {
		super();
		this._camera = camera;
		this.renderer = renderer;
		// this._dom = renderer.domElement
		this._dom = map;
		this._raycastObj = new Raycaster();
		this._points = [];
		this._isEditing = false;
		this._debugPoints = [];

		this._raycastPlaneMesh = new THREE.Mesh(
			new THREE.PlaneGeometry(1, 1),
			new THREE.MeshBasicMaterial({
				wireframe: true,
				color: 0xffffff,
				transparent: true,
				opacity: 1,
				side: THREE.DoubleSide
			})
		);
		// this._raycastPlaneMesh.rotation.x = -Math.PI / 2
		this._raycastPlaneMesh.visible = false;
		// this._raycastPlaneMesh.position.y = 0

		this._debugLine = new THREE.Line(
			new THREE.BufferGeometry(),
			new THREE.LineBasicMaterial({ color: 0xff0000, depthTest: false })
		);
		this._debugLine.renderOrder = 10;

		this._maskRenderer = createMaskRenderer(renderer);
		this.add(this._raycastPlaneMesh);
		// this.rotation.x = -Math.PI / 2
		this._showDebugLine();
	}

	get debugPlaneVisible() {
		return this._raycastPlaneMesh.visible;
	}

	set debugPlaneVisible(visible) {
		this._raycastPlaneMesh.visible = visible;
	}

	get isEditing() {
		return this._isEditing;
	}

	get maskTexture() {
		return this._maskRenderer.renderTarget.texture;
	}

	startEdit() {
		if (!this._dom) return;
		if (this._isEditing) return;

		this._points = [];
		this.clearDebug();

		this._isEditing = true;
		this._dom.addEventListener('mousedown', this._onMouseDown);
		this._dom.addEventListener('mousemove', this._onMousemove);
	}

	endEdit() {
		if (!this._dom) return;
		if (!this._isEditing) return;

		if (this._points.length > 2) {
			this._updateMask();
		}

		this._points = [];

		this._isEditing = false;
		this._dom.removeEventListener('mousedown', this._onMouseDown);
		this._dom.removeEventListener('mousemove', this._onMousemove);
	}

	clearDebug() {
		this._clearDebugPoint();
		this._clearDebugLine();
	}

	hideDebugLine() {
		this.remove(this._debugLine);
	}

	_onMouseDown = (e) => {
		if (!this._isEditing) return;
		if (e.domEvent.button !== 0) return;
		// if (!e.domEvent.ctrlKey) return

		const intersection = this._raycastPlane(e.domEvent);
		if (intersection) {
			this._addWolrdPoint(intersection.point);
		}
	};

	_onMousemove = (e) => {
		if (!this._isEditing) return;
		if (this._points.length === 0) return;
		// if (!e.domEvent.altKey) return

		const intersection = this._raycastPlane(e.domEvent);
		if (!intersection) return;
		if (this._points.length > 1) {
			const localPoint = this.worldToLocal(intersection.point.clone());
			this._points[this._points.length - 1].copy(localPoint);
			this._debugPoints[this._debugPoints.length - 1].position.copy(localPoint);
		}
		this._updateDebugLine();
		this._updateMask();
	};

	_addWolrdPoint(point) {
		this._addPoint(this.worldToLocal(point.clone()));
	}

	_addPoint(point) {
		this._points.push(point);
		this._addDebugPoint(point);

		this._updateDebugLine();
		this._updateMask();
	}

	_addDebugPoint(point) {
		const debugPoint = new THREE.Mesh(debugPointGeometry, debugPointMaterial);
		debugPoint.renderOrder = 10;
		debugPoint.position.copy(point);
		this._debugPoints.push(debugPoint);
		this.add(debugPoint);
	}

	_raycastPlane(e) {
		_vec2.set((e.clientX / this._dom.width) * 2 - 1, -(e.clientY / this._dom.height) * 2 + 1);
		this._raycastObj.setFromCamera(_vec2, this._camera);
		return this._raycastObj.intersectObject(this._raycastPlaneMesh)[0];
	}

	_updateDebugLine() {
		if (this._points.length < 2) {
			this._debugLine.geometry.setFromPoints([]);
			return;
		}
		this._debugLine.geometry.setFromPoints([...this._points, this._points[0]]);
	}

	_showDebugLine() {
		if (this._debugLine.parent) return;
		this.add(this._debugLine);
		this._updateDebugLine();
	}

	_clearDebugPoint() {
		this._debugPoints.forEach((point) => {
			point.removeFromParent();
		});
		this._debugPoints = [];
	}

	_clearDebugLine() {
		this._debugLine.geometry.setFromPoints([]);
	}

	clearMask() {
		this._maskRenderer.clear(1);
	}

	_updateMask() {
		this._maskRenderer.setFromPath(this._points);
		this._maskRenderer.render();
	}
}

export function createMaskRenderer(renderer) {
	const renderTarget = new THREE.WebGLRenderTarget(512, 512);
	const scene = new THREE.Scene();

	scene.name = 'maskScene';
	const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 100);
	camera.position.set(0, 0, 2);
	camera.updateProjectionMatrix();

	const mesh = new THREE.Mesh(
		undefined,
		new THREE.MeshBasicMaterial({
			color: 0xff0000,
			side: THREE.DoubleSide
		})
	);
	mesh.name = 'maskMesh';
	scene.add(mesh);
	clear(1);

	/**
	 * @param {Array<THREE.Vector2Like>} path
	 */
	function setFromPath(paths) {
		let shape = null;
		if (Array.isArray(paths[0])) {
			shape = [];
			paths.forEach((path) => {
				shape.push(new THREE.Shape(path.map((v) => new THREE.Vector2(v.x, v.y))));
			});
		} else {
			shape = new THREE.Shape(paths.map((v) => new THREE.Vector2(v.x, v.y)));
		}
		const geometry = new THREE.ShapeGeometry(shape);
		mesh.geometry = geometry;
	}

	function renderOrClear(shouldRender = true, clearValue) {
		const sourceRt = renderer.getRenderTarget();
		const sourceClearColor = renderer.getClearColor(new THREE.Color());
		const sourceClearAlpha = renderer.getClearAlpha();

		renderer.setRenderTarget(renderTarget);
		if (shouldRender) {
			renderer.setClearColor(0x000000, 0);
			renderer.clear();
			renderer.render(scene, camera);
		} else {
			renderer.setClearColor(clearValue === 0 ? 0x000000 : 0xffffff, 1);
			renderer.clear();
		}

		renderer.setRenderTarget(sourceRt);
		renderer.setClearColor(sourceClearColor, sourceClearAlpha);
		return shouldRender ? renderTarget.texture : undefined;
	}

	function render() {
		return renderOrClear(true);
	}

	function clear(value) {
		renderOrClear(false, value);
	}

	return {
		render,
		setFromPath,
		renderTarget,
		clear
	};
}
