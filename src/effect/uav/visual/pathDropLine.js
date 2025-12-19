import { GisPath } from '../gisPath';

/**
 * uavArithRoute的垂直线部分
 */
export class PathDropLine extends THREE.Object3D {
	constructor() {
		super();
		this.step = 3; // 默认每隔10米生成一根高度线
		this.lineMesh = new THREE.LineSegments(
			new THREE.BufferGeometry(),
			new THREE.LineDashedMaterial({
				color: 0xffffff,
				dashSize: 0.1,
				gapSize: 0.1
			})
		);

		this.addEventListener('added', this.onAdded);
		this.addEventListener('removed', this.onRemoved);

		this.add(this.lineMesh);
		this._progress = 1; // 初始化进度
	}

	get progress() {
		return this._progress;
	}
	set progress(value) {
		this._progress = value;
		this.build(); // 进度改变时重新构建
	}

	_flip = false;
	get flip() {
		return this._flip;
	}
	set flip(value) {
		this._flip = value;
		this.build();
	}

	onAdded = () => {
		if (this.target) {
			this.target.addEventListener('update', this.build);
			this.build(); // 首次添加时构建
		}
	};

	onRemoved = () => {
		if (this.target) {
			this.target.removeEventListener('update', this.build);
		}
	};

	build = () => {
		this._clearLine();

		if (!this.target || !this.target.curve) {
			return;
		}
		if (this.target.curve.points.length < 2) {
			return;
		}

		const curve = this.target.curve;
		const curveLength = curve.getLength();
		const positions = [];

		if (curveLength <= 0) {
			return;
		}

		let progress = this.progress;
		if (this.flip) {
			progress = 1 - progress;
		}

		// 根据步长生成高度线，并考虑进度
		const displayLength = curveLength * progress;
		for (let i = 0; i < displayLength; i += this.step) {
			const point = curve.getPointAt(i / curveLength);
			if (point) {
				// 从路径点到Z=0的垂直线
				positions.push(point.x, point.y, point.z);
				positions.push(point.x, point.y, 0);
			}
		}
		const lastPoint = curve.getPointAt(displayLength / curveLength);
		positions.push(lastPoint.x, lastPoint.y, lastPoint.z);
		positions.push(lastPoint.x, lastPoint.y, 0);
		this.lineMesh.geometry = new THREE.BufferGeometry();
		this.lineMesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
	};

	_clearLine() {
		this.lineMesh.geometry?.dispose();
		this.lineMesh.geometry = new THREE.BufferGeometry();
	}
	/**
	 * @type {GisPath}
	 */
	get target() {
		return this.parent;
	}

	dispose(){
		this.removeFromParent()
		this.lineMesh.geometry.dispose();
		delete this.target
	}
}
