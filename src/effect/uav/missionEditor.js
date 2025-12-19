//@ts-check
import { MiniSignal } from 'mini-signals';
import { RightClickDetector } from '../../tools/RightClickDetector';
import { GisPath } from './gisPath';
import { createAirRouteEditorPanel } from './ui/AirRouteEditorPanel';
import { createAirRouterCreatePopup } from './ui/AirRouterCreatePopup';
import { UavAirRoute } from './UavAirRoute';
import { PathPoints } from './visual/pathPoints';
import { BI } from '@src/tools/BI';

const THREE = window.ftcity;

export class MissionEditor extends THREE.Object3D {
	on = {
		/**编辑完成 */
		editComplete: new MiniSignal(),
		/**取消编辑 */
		editCancel: new MiniSignal(),
	};

	_height = 120;
	_rightClickEvent = new RightClickDetector();

	get height() {
		return this._height;
	}
	set height(value) {
		this._height = value;
	}

	constructor() {
		super();
		this.coordPath = [];

		this._gisPath = new UavAirRoute();
		this._gisPath.enableStartAndEndMark = false;
		this._pathPoints = new PathPoints(this._gisPath.path);

		this._gisPath.pathDropLine.flip = true;
		this._gisPath.pathGround.flip = true;
		this._gisPath.position.z += 0.1;
		this.add(this._gisPath);

		// UI
		this.panelEdit = createAirRouteEditorPanel(); // 编辑航线的面板
		this.panelCreate = createAirRouterCreatePopup(); // 创建航线的弹窗
		this.panelEdit.visible = false;

		window.emitter.on('post-inside-message', (message) => {
			if (message.id == '1559265') {
				this.edit();
			}
		});

		this._startListenUI();
	}

	_startListenUI() {
		this._rightClickEvent.onRightClick.add(this._onClick.bind(this));

		// 创建确认
		this.panelCreate.on.confirm.add(this._onUiCreate.bind(this));

		// 编辑航线点
		this.panelEdit.on.changed.add(this._updatePath.bind(this));
		// 编辑保存
		this.panelEdit.on.save.add(this._onUiEditSave.bind(this));
		// 编辑取消
		this.panelEdit.on.cancel.add(this._onUiEditCancel.bind(this));
	}

	_stopListenUI() {
		this.panelCreate.on.confirm.detach(this._onUiCreate['handel']);
	}

	edit() {
		// 外部调用, 打开创建航线面板
		this.panelCreate.missionName = '未命名';
		this.panelCreate.height = 120;
		this.panelCreate.open();

		setTimeout(() => {
			this._closeBiDialog();
		}, 200);
	}

	_startEdit() {
		// 内部调用, 实际的开始编辑流程
		this.isEditing = true;
		setEditState();

		// 接受创建面板参数
		this.height = Number(this.panelCreate.height) || 120;
		this.panelEdit.missionName = this.panelCreate.missionName;

		this.panelEdit.visible = true;
		this._gisPath.visible = true;
		this._pathPoints.visible = true;

		this._rightClickEvent.enable();

		// coord
		this.coordPath = [];
		this._gisPath.setCoordPath(this.coordPath);
		this.panelEdit.coords = this.coordPath; // 引用关系, ui中修改会反馈到这里
	}

	_stopEdit() {
		this.isEditing = false;

		this.panelEdit.visible = false;

		this._gisPath.visible = false;
		this._pathPoints.visible = false;

		this._rightClickEvent.disable();

		setDefaultState();
	}

	_cancelEdit() {
		this._stopEdit();
		this.on.editCancel.dispatch();
	}

	_completeEdit() {
		/**@type {Type.UavMission} */
		this.mission = {
			...this.mission,
			name: this.panelEdit.missionName,
			// @ts-ignore
			path: [
				...this.coordPath.map((e) => ({
					x: e.x,
					y: e.y,
					z: e.z ?? this.height,
				})),
			],
		};

		this.on.editComplete.dispatch(this.mission);

		this._stopEdit();

		// //TODO 临时的, 后续可能需要改
		// setSimulateFlyState();

		return this.mission;
	}

	_onUiEditSave() {
		this._completeEdit();
	}
	_onUiEditCancel() {
		this._cancelEdit();
	}

	_onUiCreate() {
		this._startEdit();
	}

	_onClick(e) {
		this.coordPath.push({ ...e.coordinate, z: this.height });
		this._updatePath();
	}

	_updatePath() {
		this._gisPath.setCoordPath(this.coordPath);
	}

	_dispose() {
		Object.values(this.on).forEach((e) => e.detachAll());
		this._stopEdit();
	}

	_closeBiDialog() {
		// 先代码关掉bi的面板
		BI.SetStatus(1559238, 0);
	}

	setDefault() {
		setDefaultState();
	}
	setSimulateFlay() {
		setSimulateFlyState();
	}
}

const CENTER = 1460791;
const LEFT = 1419944;
const RIGHT = 1419945;

window['BI'] = BI;

function setEditState() {
	// // 关闭左右面板
	// BI.SetStatus(LEFT, 0); //隐藏 左侧面板
	// BI.SetStatus(RIGHT, 0); // 隐藏 右侧面板
	// // 关闭模拟飞行
	// BI.SetStatus(CENTER, 0);
	setLR(false);
	setCenter(false);
}

function setSimulateFlyState() {
	// // 关闭左右面板
	// BI.SetStatus(LEFT, 0); //隐藏 左侧面板
	// BI.SetStatus(RIGHT, 0); // 隐藏 右侧面板
	// // 开启模拟飞行
	// BI.SetStatus(CENTER, 1);
	setLR(false);
	setCenter(true);
}

function setDefaultState() {
	// //打开左右面板
	// BI.SetStatus(LEFT, 4);
	// BI.SetStatus(RIGHT, 4);
	// // 关闭模拟飞行
	// BI.SetStatus(CENTER, 0);
	setLR(true);
	setCenter(false);
}

function setLR(value) {
	BI.SetStatus(1419944, value ? 4 : 0); //隐藏 左侧面板
	BI.SetStatus(1419945, value ? 4 : 0); // 隐藏 右侧面板
}

function setCenter(value) {
	BI.SetStatus(1460791, value ? 1 : 0); // 模拟飞行
}