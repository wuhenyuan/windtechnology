import { GisPath } from './gisPath';
import { PathDropLine } from './visual/pathDropLine';
import { PathFollower } from './tools/pathFollow';
import { PathPoints } from './visual/pathPoints';

/**
 * 用于显示无人机的飞行路径, 包含各种视觉元素
 */
export class UavAirRoute extends THREE.Object3D {
	/**@type {ftcity.ui.UIMarker[]} */
	_pointMarks = [];

	enableStartAndEndMark = true;

	_progress = 0;
	get progress() {
		return this._progress;
	}
	set progress(value) {
		this._progress = value;
		this.paths.forEach((path) => {
			path.progress = value;
		});
	}

	get distanceProgress() {
		return this.progress * this.path.curve.getLength();
	}

	set distanceProgress(value) {
		const length = this.path.curve.getLength();
		this.progress = value / length;
	}

	getStartPos() {
		return this.path.positionPath[0];
	}
	getEndPos() {
		return this.path.positionPath[this.path.positionPath.length - 1];
	}

	getStartCoord() {
		const startPos = this.getStartPos();
		const coord = viewer.threeLayer.vector3ToCoordinate(startPos);
		return { ...coord, z: startPos.z };
	}
	getEndCoord() {
		const endPos = this.getEndPos();
		const coord = viewer.threeLayer.vector3ToCoordinate(endPos);
		return { ...coord, z: endPos.z };
	}

	constructor() {
		super();
		this.paths = [];
		this._initTree();
		this.progress = this.progress;
	}

	dispose() {
		this.paths.forEach((item) => {
			item.dispose();
		});
		this.paths = [];

		this._clearStartAndEndMark();
		this.removeFromParent();
	}

	_initTree() {
		this.path = new GisPath();
		this.path.color = 0xdddddd;

		this.pathUnfinished = new GisPath();
		this.pathUnfinished.color = 0x00ffdd;
		this.pathUnfinished.flip = true;

		this.pathGround = new GisPath({ dash: true });
		this.pathGround.ignoreHeight = true;
		this.pathGround.color = 0xdddddd;
		this.pathGround.position.z = 0.1;

		this.pathDropLine = new PathDropLine();
		this.pathFollower = new PathFollower();
		this.position.z = 0.05;

		this.paths = [
			this.path,
			this.pathFollower,
			this.pathUnfinished,
			this.pathDropLine,
			this.pathGround,
		];

		// scene
		// --pathUnfinished
		// --pathGround
		// --path
		//   --pathHightLine 高度线
		//   --pathFollower (会按 progress 跟踪 path 的位置)
		this.add(this.path, this.pathUnfinished, this.pathGround);
		this.path.add(this.pathFollower, this.pathDropLine);
	}

	setCoordPath(coordPath) {
		this.path.setCoordPath(coordPath);
		this.pathGround.setCoordPath(coordPath);
		this.pathUnfinished.setCoordPath(coordPath);
		this._updateStartAndEndMark();
		this.progress = this.progress;
	}

	_clearStartAndEndMark() {
		this.startMark?.remove();
		this.endMark?.remove();
	}

	_updateStartAndEndMark() {
		this._clearStartAndEndMark();
		if (!this.enableStartAndEndMark) return;

		const startCoord = this.getStartCoord();
		const endCoord = this.getEndCoord();

		const scale = viewer.threeLayer.altitudeToVector3(1, 1).x;

		this.startMark = new ftcity.ui.UIMarker(
			[startCoord.x, startCoord.y, startCoord.z / scale + 10],
			{
				content: `
				<div style="display: flex; align-items: center; white-space: nowrap; color: white; cursor: pointer;"> 
					<image style="width: 32px; margin-right: 10px;" src= "${new URL('/image/uav/起点.png', import.meta.url).href}" />
				</div>
			`,
				verticalAlignment: 'top',
				collision: false,
				collisionFadeIn: false,
			},
		);
		this.startMark.addTo(viewer.map);

		this.endMark = new ftcity.ui.UIMarker([endCoord.x, endCoord.y, endCoord.z / scale + 10], {
			content: `
				<div style="display: flex; align-items: center; white-space: nowrap; color: white; cursor: pointer;"> 
					<image style="width: 32px; margin-right: 10px;" src= "${new URL('/image/uav/终点.png', import.meta.url).href}" />
				</div>
			`,
			verticalAlignment: 'top',
			collision: false,
			collisionFadeIn: false,
		});
		this.endMark.addTo(viewer.map);
	}

	_visible = true;
	set visible(value) {
		this._visible = value;

		this.paths?.forEach((path) => (path.visible = value));

		[this.startMark, this.endMark].forEach((mark) => {
			if (!mark) return;
			if (value) {
				mark.show();
			} else {
				mark.hide();
			}
		});
	}
	get visible() {
		return this._visible;
	}
}
