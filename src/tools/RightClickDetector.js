import { MiniSignal } from 'mini-signals';

const RIGHT_MOUSE_BUTTON = 2;

/**
 *
 * RightClickDetector 类用于检测地图上的右键点击事件。
 * 它通过监听鼠标的按下和抬起事件，并在短时间内完成右键点击时触发自定义事件。 */
export class RightClickDetector {
	/**
	 * 当右键点击的时候触发 */
	onRightClick = new MiniSignal();
	/**
	 * 右键点击的间隔 */
	duration = 200;
	/* 最大鼠标移动距离 */
	maxDistance = 50;

	constructor() {
		this._lastPressTimestamp = 0;
		this._lastPressPosition = [0, 0];
		this._onMouseDown = this._onMouseDown.bind(this);
		this._onMouseUp = this._onMouseUp.bind(this);
	}

	/**
	 *
	 * 启用右键检测器。
	 * 注册鼠标事件监听器到viewer.map。*/
	enable() {
		if (!(viewer && viewer.map)) {
			console.warn('RightClickDetector: viewer.map is not available. Cannot enable.');
			return;
		}

		viewer.map.on('mousedown', this._onMouseDown);
		viewer.map.on('mouseup', this._onMouseUp);
	}

	/**
	 *
	 * 禁用右键检测器。
	 * 从viewer.map移除鼠标事件监听器。 */
	disable() {
		if (!(viewer && viewer.map)) {
			console.warn('RightClickDetector: viewer.map is not available. Cannot disable.');
			return;
		}

		viewer.map.off('mousedown', this._onMouseDown);
		viewer.map.off('mouseup', this._onMouseUp);
	}

	/** @param {maptalks.MaptalksPointEvent} e  */
	_onMouseDown(e) {
		if (e.domEvent.button !== RIGHT_MOUSE_BUTTON) return;

		this._lastPressTimestamp = Date.now();
		this._lastPressPosition = [e.containerPoint.x, e.containerPoint.y];
	}
	_onMouseUp(e) {
		if (e.domEvent.button !== RIGHT_MOUSE_BUTTON) return;

		const distance = Math.sqrt(
			// prettier-ignore
			Math.pow(e.containerPoint.x - this._lastPressPosition[0], 2) +
			Math.pow(e.containerPoint.y - this._lastPressPosition[1], 2)
		);
		if (distance > this.maxDistance) return;

		if (Date.now() - this._lastPressTimestamp < this.duration) {
			this.onRightClick.dispatch(e);
		}
	}
}
