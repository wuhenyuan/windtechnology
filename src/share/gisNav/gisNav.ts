//@ts-check

import * as PF from 'pathfinding';

const RADIUS = 6378137;
const LENGTH = 2 * Math.PI * RADIUS;

/**
 * 每米多少经纬度
 */
const UNIT = 360 / LENGTH;

interface Obstacle {
	minCoord: [number, number];
	maxCoord: [number, number];
}

/**
 * #TODO GIS导航地图, 向上面添加目标点和障碍, 他会最终生成一条路径
 */
export class NavMap {
	/**  导航网格大小, 指一个网格相当于多少经纬度. 默认为10米 */
	unit = UNIT * 10;
	debugEnable = true;

	constructor() {}

	_debugHelper = new THREE.Group();
	_grid = new PF.Grid(1, 1);
	_targetList = [] as [number, number][];
	_obstacleList = [] as Obstacle[];
	_maxCoord = [0, 0];
	_minCoord = [0, 0];

	gridToCoord(x, y) {
		// 先求局部坐标
		let minCoord = [x * this.unit, y * this.unit];
		// 加上minCoord
		minCoord[0] += this._minCoord[0];
		minCoord[1] += this._minCoord[1];
		return minCoord;
	}

	coordToGrid(coord: [number, number]) {
		let relative = [coord[0] - this._minCoord[0], coord[1] - this._minCoord[1]];
		return [Math.floor(relative[0] / this.unit), Math.floor(relative[1] / this.unit)];
	}

	updateDebug() {
		this._computeBounding();
		viewer.threeLayer.coordinateToVector3(this._minCoord, 0, this._debugHelper.position);
		this._obstacleList.forEach((obstacle) => {});
		return this._debugHelper;
	}

	_computeBounding() {
		this._targetList.forEach((coord) => {
			this._maxCoord[0] = Math.max(this._maxCoord[0], coord[0]);
			this._maxCoord[1] = Math.max(this._maxCoord[1], coord[1]);
			this._minCoord[0] = Math.min(this._minCoord[0], coord[0]);
			this._minCoord[1] = Math.min(this._minCoord[1], coord[1]);
		});

		this._obstacleList.forEach((obstacle) => {
			this._maxCoord[0] = Math.max(this._maxCoord[0], obstacle.maxCoord[0]);
			this._maxCoord[1] = Math.max(this._maxCoord[1], obstacle.maxCoord[1]);
			this._minCoord[0] = Math.min(this._minCoord[0], obstacle.minCoord[0]);
			this._minCoord[1] = Math.min(this._minCoord[1], obstacle.minCoord[1]);
		});
	}

	_createDebugGrid() {
		let min = viewer.threeLayer.coordinateToVector3(this._minCoord, 0);
		let max = viewer.threeLayer.coordinateToVector3(this._maxCoord, 0);

		let size = [max.x - min.x, max.y - min.y];
	}
}

class NavAgent {
	currentCoord = [0, 0];
	findNextCoord(current) {}
}
