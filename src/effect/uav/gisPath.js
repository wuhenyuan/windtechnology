import { ShaderKit } from '@src/tools/shaderKit';
import { MiniSignal } from 'mini-signals';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

let kit = new ShaderKit();

kit.setUniforms({
	uTotalDistance: { value: 0 },
	uProgress: { value: 0 },
});

kit.vertex.patch`
#ifndef USE_DASH
attribute float instanceDistanceStart;
attribute float instanceDistanceEnd;
#endif
varying float vDistanceU;


${'void main() {'}
`;

//
kit.vertex.patch`
vDistanceU = ( position.y < 0.5 ) ?  instanceDistanceStart : instanceDistanceEnd;

${`float aspect = resolution.x / resolution.y;`}
`;

kit.fragment.patch`
uniform float uTotalDistance;
uniform float uProgress;
uniform bool uFlip;

varying float vDistanceU;
${'void main() {'}
`;

//
kit.fragment.patch`
float distanceU = vDistanceU / uTotalDistance;
alpha = step(uProgress-0.001, distanceU);
alpha = 1.0 - alpha;
${'gl_FragColor = vec4( diffuseColor.rgb, alpha );'}
`;

const THREE = window.ftcity;
/**
 *	用于显示GIS 上的一条路径
 */
export class GisPath extends THREE.Object3D {
	on = {
		progressChanged: new MiniSignal(),
		update: new MiniSignal(),
	};

	lineVertexCount = 256;
	ignoreHeight = false;

	colorRegions = [];

	get progress() {
		return this._progress;
	}

	set progress(value) {
		this._progress = value;

		this._updateProgress();
	}
	_progress = 1;

	get lineGeometry() {
		return this.lineMesh.geometry;
	}

	set lineGeometry(value) {
		this.lineMesh.geometry = value;
	}

	get color() {
		return this._color;
	}
	set color(value) {
		this._color.set(value);
		// this.lineMesh.material.color.set(value);
		this.lineMesh2.material.color.set(value);
		this._updateRegionColor();
	}
	_color = new THREE.Color();

	get flip() {
		return this._flip;
	}

	set flip(value) {
		this._flip = value;
		// 内部会根据flip状态翻转 curve 顶点数组
		this._update();
	}
	_flip = false;

	/**
	 * @param {Object} [options]
	 * @param {THREE.ColorRepresentation} [options.color]
	 */
	constructor(options) {
		super();
		this._options = {
			...{
				useLine2: false,
			},
			...options,
		};

		this.positionPath = [];

		// this._createLine();

		this._createLine2();

		this._dash = this._options.dash;
		this.color = this._options.color ?? 0x00ffff;
	}

	/**
	 * @param {THREE.Vector3Like} coordPath  **/
	setCoordPath(coordPath) {
		this.coordPath = coordPath;
		let positionPath = coordPath.map((coord) => {
			let h = coord[2] ?? coord.z ?? 0;
			let z = viewer.threeLayer.altitudeToVector3(h, h).x;

			return viewer.threeLayer.coordinateToVector3(coord, z);
		});
		this.setPositionPath(positionPath);
	}

	/**
	 * @param {Path} positionPath
	 */
	setPositionPath(positionPath) {
		/**@type {Path} */
		this.positionPath = positionPath;
		this._update();
	}

	/**
	 * 给线段部分添加着色
	 * @param  {THREE.ColorRepresentation} color
	 * @param  {[number,number]} region  // [0,1] 范围
	 */
	addColorRegion(color, region) {
		this.colorRegions.push({ color: new THREE.Color(color), region });
		this._updateRegionColor();
	}

	/**
	 * 给线段部分添加着色
	 * @param  {THREE.ColorRepresentation} color
	 * @param  {[number,number]} region // 顶点索引范围
	 */
	addRegionColorByIndex(color, region) {
		region = [
			region[0] / this.lineVertexCount, //
			region[1] / this.lineVertexCount,
		];
		this.colorRegions.push({ color: new THREE.Color(color), region });
		this._updateRegionColor();
	}

	addRegionColorByDistance(color, distance) {
		// TODO
	}

	clearColorRegion() {
		this.colorRegions = [];
		this._updateRegionColor();
	}

	_updateRegionColor() {
		// line1
		const colors = this._generatorRegionColors();
		this.lineMesh?.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

		// lin2
		this.lineMesh2.geometry.setColors(colors);
	}

	_update() {
		if (this.positionPath.length < 2) {
			this.positionPath = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
		}
		// 处理数据
		let points = this._getPoints();

		// this._updateLine(points);
		this._updateLine2(points);

		this._updateRegionColor();

		this.dispatchEvent({ type: 'update' }); // 触发更新事件
		this.on.update.dispatch();
	}

	_getPoints() {
		this.curve = new THREE.CatmullRomCurve3(this.positionPath);
		// 等距点
		let points = this.curve.getSpacedPoints(this.lineVertexCount);
		if (this.flip) {
			points = points.reverse();
		}
		if (this.ignoreHeight) {
			points = points.map((p) => new THREE.Vector3(p.x, p.y, 0));
		}
		return points;
	}

	_updateProgress() {
		let t = this.progress;
		if (this.flip) {
			t = 1 - t;
		}

		// this._updateLineProgress(t);
		this._updateLine2Progress(t);

		this.dispatchEvent('progressChanged', {
			progress: this.progress,
		});
		this.on.progressChanged.dispatch({
			progress: this.progress,
		});
	}

	/**
	 * @deprecated
	 */
	_createLine() {
		this._lineMaterial = new THREE.LineBasicMaterial({
			linewidth: 5,
			vertexColors: true,
		});
		this._dashLineMaterial = new THREE.LineDashedMaterial({
			color: this._options.color ?? 0xffffff,
			dashSize: 0.2,
			gapSize: 0.2,
			vertexColors: true,
		});
		this.lineMesh = new THREE.Line(
			new THREE.BufferGeometry(),
			this._dash ? this._dashLineMaterial : this._lineMaterial,
		);
		this.add(this.lineMesh);
	}

	/**
	 * @deprecated
	 */
	_updateLine(points) {
		this.lineGeometry?.dispose();
		this.lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
		this.lineMesh.computeLineDistances();
		this.lineMesh.material.color.set(this.color);

		this.dispatchEvent({ type: 'update' }); // 触发更新事件
		this.on.update.dispatch();
	}

	/**
	 * @deprecated
	 */
	_updateLineProgress(t) {
		const size = (this.lineVertexCount + 1) * t;
		this.lineMesh.geometry.setDrawRange(0, size + 1);
	}

	_updateLine2(points) {
		this._updateLine2Geometry(points);
		this._updateLine2Progress(this.progress);
	}

	_updateLine2Geometry(points) {
		const positions = [];
		points.forEach((p) => {
			positions.push(p.x, p.y, p.z);
		});

		this.lineMesh2.geometry?.dispose();
		this.lineMesh2.geometry = new LineGeometry().setPositions(positions);
		this.lineMesh2.computeLineDistances();
	}

	_updateLine2Progress(t) {
		this._matProxyLine2.uniforms.uProgress.value = t;
		this._matProxyLine2.uniforms.uTotalDistance.value = this.curve?.getLength() || 1;
	}

	_createLine2() {
		const line2Material = this._createLine2Material();
		this.lineMesh2 = new Line2(new LineGeometry(), line2Material);
		this.add(this.lineMesh2);

		this._updateLine2Progress(this.progress);
	}

	_createLine2Material() {
		const line2Material = new LineMaterial({
			color: this._options.color ?? 0xffffff,
			vertexColors: true,
			transparent: true,
			worldUnits: false,
			linewidth: 0.004,
			dashed: !!this._options.dash,
			alphaToCoverage: true,
		});

		// proxy 可以代理修改shader的uniform之类的属性, 目前只支持uniform,后续可能会展开
		this._matProxyLine2 = kit.applyTo(line2Material, (shader) => {
			// console.log(shader.vertexShader);
			// console.log(shader.fragmentShader);
		});
		return line2Material;
	}

	_generatorRegionColors() {
		const colors = new Float32Array(this.lineVertexCount * 3 + 3);
		for (let i = 0; i < this.lineVertexCount + 1; i++) {
			colors[i * 3] = this.color.r;
			colors[i * 3 + 1] = this.color.g;
			colors[i * 3 + 2] = this.color.b;
		}

		this.colorRegions.forEach((colorRegion) => {
			let { color, region } = colorRegion;
			let [min, max] = region;

			min = Math.max(min, 0);
			max = Math.min(max, 1);

			min = Math.floor(min * this.lineVertexCount) || 0;
			max = Math.floor(max * this.lineVertexCount) || 0;

			for (let i = min; i <= max; i++) {
				const index = i * 3;

				colors[index] = color.r;
				colors[index + 1] = color.g;
				colors[index + 2] = color.b;
			}
		});
		return colors;
	}

	dispose() {
		// this.lineMesh.geometry.dispose();
		// this.lineMesh.material.dispose();
		this.lineMesh2.geometry.dispose();
		this.lineMesh2.material.dispose();
		this.removeFromParent();
	}
}

/**
 * @typedef {Array<THREE.Vector3>} Path
 */
