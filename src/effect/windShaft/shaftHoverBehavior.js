// @ts-check
import { WindShaftManage } from './windShaftManage';
import { getMapPickRaycaster } from '@src/tools/getMapPickRaycaster';
import { MiniSignal } from 'mini-signals';
import { createShaftInfoVue } from './createShaftInfoVue';

const THREE = window.ftcity;
// @ts-ignore
const _matrix = new THREE.Matrix4();

/**@typedef { {next:THREE.Intersection, last:THREE.Intersection} }  HoverState*/

const host = document.createElement('div');
const shaftInfo = createShaftInfoVue(host);

/**
 * 添加一个行为, 当鼠标移入风杆时, 发出hover事件
 */
export class ShaftHoverBehavior extends THREE.Object3D {
	constructor() {
		super();
		this.ray = new THREE.Raycaster();

		document.body.appendChild(host);
		this.shaftInfo = shaftInfo;
	}

	on = {
		/** @type {MiniSignal<[HoverState],"">} */
		hoverChange: new MiniSignal(),
		/** 第一个返回的当前的风的信息, 第二个是相交检测的结果
		 * @type {MiniSignal<[object, THREE.Intersection],"">} */
		infoChange: new MiniSignal()
	};

	/** @type {THREE.Intersection} */
	_lastHoverInfo = null;

	/** @type {THREE.Intersection} */
	_currentHoverInfo = null;

	/**
	 * @param {WindShaftManage} shaftManage
	 */
	use(shaftManage) {
		this.shaftManage = shaftManage;
		let map = viewer.map;
		const ids = ['1496852', '1423927', '1423932', '1423925', '1661092'];
		ids.forEach((id) => {
			const el = document.getElementById(id);
			if(el) {
				el.style.pointerEvents = 'all';
			}
		});

		const onMouseMove = (e) => {
			
			let result = getMapPickRaycaster(e.containerPoint).intersectObjects(
				shaftManage.getWindShaftList().filter(v => v.visible)
			);
			let hitInfo = result[0];
			if(this.shaftManage && this.shaftManage._visible) {
				this.checkHoverChange(hitInfo);
			} else {
				// @ts-ignore
				this.shaftInfo.hide();
			}
		};
		const onMouseOut = () => {
			// @ts-ignore
			this.shaftInfo.hide();
		}
		map.on('mousemove', onMouseMove);
		map.on('mouseout', onMouseOut);
		return this;
	}

	/**
	 * 检查鼠标移入目标是否改变, 因为需要检查实例id, 就算mesh不变, 只要实例id改变, 则认为目标改变
	 * @param {THREE.Intersection} newHoverInfo
	 */
	checkHoverChange(newHoverInfo) {
		let lastInfo = this._lastHoverInfo;
		if (lastInfo == newHoverInfo) return false;

		if (
			lastInfo?.object == newHoverInfo?.object &&
			lastInfo.instanceId == newHoverInfo.instanceId
		) {
			return false;
		}

		this._lastHoverInfo = newHoverInfo;

		let param = {
			next: newHoverInfo,
			last: lastInfo
		};

		this.onHoverChange(param);
		return true;
	}

	/**
	 * @param {HoverState} param
	 */
	onHoverChange(param) {
		this.on.hoverChange.dispatch(param);
		const { next, last } = param;
		if (last && last.object && last.object instanceof THREE.InstancedMesh) {
			// 颜色复原
			last.object.instanceColor.copy(last.object.userData['source_instanceColor']);
			last.object.instanceColor.needsUpdate = true;
		}

		if (next && next.object && next.object instanceof THREE.InstancedMesh) {
			// 颜色备份
			next.object.userData['source_instanceColor'] ??= next.object.instanceColor.clone();
			next.object.setColorAt(next.instanceId, new THREE.Color(0xffffff));
			next.object.getMatrixAt(next.instanceId, _matrix);

			next.object.setMatrixAt(next.instanceId, _matrix.multiplyScalar(5));
			next.object.instanceColor.needsUpdate = true;
			next.object.instanceMatrix.needsUpdate = true;
		}
		// @ts-ignore
		let shaftInfo = next?.object?.parent._datas[next.instanceId];
		this.on.infoChange.dispatch(shaftInfo, next);

		if (shaftInfo && next?.object?.parent?.visible) {
			// @ts-ignore
			this.shaftInfo.show();
			// @ts-ignore
			this.shaftInfo.animatable.height(shaftInfo.minMeasureHeight);
			// @ts-ignore
			this.shaftInfo.animatable.speed(shaftInfo.windSpeed);
			// @ts-ignore
			this.shaftInfo.animatable.dir(shaftInfo.windDirection);
			let device = null;
			if (window.modelService.pointLayer.deviceEquiments) {
				device = window.modelService.pointLayer.deviceEquiments.find(v => v.stationCode === shaftInfo.stationNum);
			}
			this.shaftInfo.stationName = device ? device.stationShortName : ''; // device
			// @ts-ignore
			this.shaftInfo.stationCode = shaftInfo.stationNum;
		} else {
			// @ts-ignore
			this.shaftInfo.hide();
		}
	}
}
