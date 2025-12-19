import { MissionEditor } from '@src/effect/uav/missionEditor';
import { defaultMission } from '@src/effect/uav/missions/defaultMission';
import { routeListPreview } from '@src/effect/uav/routeListPreview';
import { CameraTracker } from '@src/effect/uav/tools/cameraTrack';
import { UAVApiHelper } from '@src/effect/uav/tools/uavApiHelper';
import { createConfirmDialog } from '@src/effect/uav/ui/ConfirmDialog';
import { createUavAlertPopup } from '@src/effect/uav/ui/UavAlertPopup';
import { UavMesh } from '@src/effect/uav/visual/uavMesh';
import { vector3ToCoord } from '@src/tools/vector3ToCoord';
import { animate, createTimer, JSAnimation } from 'animejs';
import { MiniSignal } from 'mini-signals';
import { GisPath } from '../effect/uav/gisPath';
import { UavAirRoute } from '../effect/uav/UavAirRoute';
import { AlertArea } from '../effect/uav/visual/alertArea';
import { waitSignal } from '@src/tools/signalHelper';
import { BI } from '@src/tools/BI';
import { withDispose } from '@src/tools/dispose';

const _vec = new THREE.Vector3();

// @ts-check
export class UavService {
	on = {
		dispose: new MiniSignal(),
		stop: new MiniSignal(),
	};
	warning = false;

	/**@type {JSAnimation[]} */
	_animations = [];

	constructor() {
		this._res = viewer.threeLayer.altitudeToVector3(1, 1).x;
		this.animationList = [];
		this.viewer = viewer;
		this.threeLayer = viewer.threeLayer;
		this.emitter = window.emitter;

		// 编辑器
		this.missionEditor = new MissionEditor();
		this.missionEditor.on.editComplete.add((mission) => {
			this._onEditComplete(mission);
		});

		this.root = new THREE.Group();
		this.root.add(this.missionEditor);

		this.root.position.z = 0.5;
		viewer.threeLayer.getScene().add(this.root);

		window.emitter.on('airLine', (e) => {
			if (!e?.value) return;
			this._handleRouteData(e.value);
		});

		this.routePreview = new routeListPreview();
		this.root.add(this.routePreview);

		this.confirmDialog = createConfirmDialog(); // 最新的对象

		this.windstate = {
			wind: false,
			volume: false,
		};

		this._init();
	}

	get cameraFollowEnable() {
		return this._cameraFollowEnable;
	}
	set cameraFollowEnable(value) {
		this._cameraFollowEnable = value;
		this.updateCameraLockState();
	}
	_cameraFollowEnable = false;

	// 进入专题的时候
	enter() {
		this.routePreview.show();

		this.viewer.map.setView({
			center: [114.52784821 - 0.356, 38.03621496 - 0.209],
			zoom: 15.40052461766333,
			pitch: 60.25000000000205,
			bearing: -2.3559468130265486,
		});
		this.root.visible = true;
		// mapService.windCity.addWind();
		// mapService.windCity.windFlow.removeFromParent();
	}

	// 退出专题的时候
	exit() {
		this.root.visible = false;
		this._clear();
	}

	biEnableCameraFollow = BI.withBiEvent(1468361, () => {
		this.cameraFollowEnable = true;
		console.log('相机锁定切换: ', this.cameraFollowEnable);
	});

	biDisableCameraFollow = BI.withBiEvent(1468362, () => {
		this.cameraFollowEnable = false;
		console.log('相机锁定切换: ', this.cameraFollowEnable);
	});

	dispose = withDispose(() => {
		this.on.dispose();
	});

	setVolumeVisible(visible) {
		this.windstate.volume = visible;
		if (this.windstate.volume) {
			this.windstate.wind = false;
		}
		mapService.windCity.switchCity(false);
		if (mapService.windCity.volumeBox) {
			mapService.windCity.volumeBox.getObject3d().children[0].visible = visible;
			if (mapService.windCity?.windFlow?.windmesh) {
				mapService.windCity.windFlow.windmesh.material.uniforms.u_show_opacity.value = this
					.windstate.wind
					? 1
					: 0;
			}
		} else {
			mapService.windCity.addWind();
			setTimeout(() => {
				mapService.windCity.switchCity(false);
				mapService.windCity.volumeBox.getObject3d().children[0].visible = visible;
				if (mapService.windCity?.windFlow?.windmesh) {
					mapService.windCity.windFlow.windmesh.material.uniforms.u_show_opacity.value = this
						.windstate.wind
						? 1
						: 0;
				}
			}, 1000);
		}
	}

	setWindFlowVisible(visible) {
		this.windstate.wind = visible;
		if (this.windstate.wind) {
			this.windstate.volume = false;
		}
		mapService.windCity.switchCity(false);
		if (mapService.windCity.volumeBox) {
			mapService.windCity.volumeBox.getObject3d().children[0].visible = this.windstate.volume;
			if (mapService.windCity?.windFlow?.windmesh) {
				mapService.windCity.windFlow.windmesh.material.uniforms.u_show_opacity.value = visible
					? 1
					: 0;
			}
		} else {
			mapService.windCity.addWind();
			setTimeout(() => {
				mapService.windCity.switchCity(false);
				mapService.windCity.volumeBox.getObject3d().children[0].visible = this.windstate.volume;
				if (mapService.windCity?.windFlow?.windmesh) {
					mapService.windCity.windFlow.windmesh.material.uniforms.u_show_opacity.value = visible
						? 1
						: 0;
				}
			}, 1000);
		}
	}

	_init() {
		// 航线
		this.uavAirRoute = new UavAirRoute(); // 航线
		this.uavAirRoute.progress = 0;
		this.root.add(this.uavAirRoute);
		// 避让航线
		this.avoidRoute = new UavAirRoute();
		this.avoidRoute.progress = 0;
		this.root.add(this.avoidRoute);
		// 无人机挂载点
		this.uav = new UavMesh();
		this.uav.on.clicked.add((intersection) => {
			this._onUavClicked(intersection);
		});

		this.alertGroup = new THREE.Group();
		this.alertGroup.position.z = 0.01;
		this.root.add(this.alertGroup);

		this._cameraTracker = new CameraTracker(this.uav);
		this._cameraTracker.lock = false;

		this._createUavStateMark();
		this.alertPopup = createUavAlertPopup();
	}

	setMission(mission) {
		/**@type {Type.UavMission} */
		this.mission = mission;
	}

	updateCameraLockState() {
		if (!this.cameraFollowEnable || !this.isMissionRunning) {
			this._cameraTracker.lock = false;
		}
		if (this.cameraFollowEnable && this.isMissionRunning) {
			this._cameraTracker.lock = true;
		} else {
			this._cameraTracker.lock = false;
		}
	}

	/**
	 * 开始执行飞行任务
	 * @param {Type.UavMission} mission
	 */
	async runUavMission() {
		this._onMissionStart();
		this.missionEditor.setSimulateFlay();
		const mission = this.mission;

		viewer.map.setCenter(mission.path[0]);
		console.log('run mission', mission);

		this.emitter.emit('uav.missionStart');

		this._clear();
		this.pathAnimation?.cancel();
		this.uavAirRoute.visible = true;
		this.avoidRoute.visible = false;

		this.uavAirRoute.setCoordPath(mission.path);
		this.avoidRoute.setCoordPath(mission.avoidPath ?? mission.path);

		this.uavAirRoute.path.clearColorRegion();
		this.avoidRoute.path.clearColorRegion();
		if (mission.warningStart) {
			this.uavAirRoute.path.addColorRegion(0xff0000, [mission.warningStart, mission.warningEnd]);
			this.avoidRoute.path.addColorRegion(0xff0000, [mission.warningStart, mission.warningEnd]);
		}
		this.uavAirRoute.progress = this.avoidRoute.progress = 0;
		this.uavAirRoute.pathFollower.add(this.uav);

		// 告警区域
		this._createAlertArea();

		const startHeight = this.uavAirRoute.path.positionPath[0].z;
		this.uav.position.z = -startHeight;

		// 起飞动画
		this.uav.setState('flyBegin');

		this.takeOffAnimation = animate(this.uav.position, {
			z: [this.uav.position.z, 0],
			duration: 1000, // 1秒起飞
			ease: 'outQuad',
			delay: 500,
			onUpdate: () => {
				this._updateUavStateMark();
			},
		});
		this.animationList.push(this.takeOffAnimation);
		await this.takeOffAnimation;

		this.uav.setState('fly');

		// 路径动画
		this.pathAnimation = animate([, /* proxy */ this.uavAirRoute, this.avoidRoute], {
			progress: [0, 1],
			duration: 15000,
			ease: 'linear',
			onBegin: () => {
				this._cameraTracker.lock = false;
				setTimeout(() => {
					this.updateCameraLockState();
				}, 50); // 大hack , 为了调整相机锁定和物体矩阵更新的顺序
			},
			onUpdate: (ev) => {
				this.missionProgress = ev.progress;
				this._checkCrash();
				this._checkWarning();
				this._updateUavStateMark();
			},
			onComplete: () => {
				viewer.threeLayer.map.options.dragPan = true;
				this.emitter.emit('uav.missionEnd');
			},
			delay: 500,
		});
		this.animationList.push(this.pathAnimation);
		await this.pathAnimation;

		// 降落动画
		this.landFallAnimation = animate(this.uav.position, {
			z: [0, -startHeight],
			duration: 1000, // 降落时间
			ease: 'outQuad',
		});
		this.uav.setState('flyEnd');

		this.animationList.push(this.landFallAnimation);
		await this.landFallAnimation;
		this._onMissionEnd();
	}

	handleStopMission() {
		this.stopMission();
		this.routePreview.show();
	}

	stopMission() {
		this.animationList.forEach((item) => {
			item.cancel();
		});
		this._clear();
		viewer.threeLayer.map.options.dragPan = true;
		this._onMissionEnd();

		this.on.stop.dispatch();
	}

	runDefaultMission() {
		this.setMission(defaultMission.DEFAULT_MISSION);
		this.runUavMission();
	}

	runCrashMission() {
		this.setMission(defaultMission.CRASH_MISSION);
		this.runUavMission();
	}

	startEditor() {
		this.missionEditor.edit();
	}

	endEdit() {
		this.missionEditor._completeEdit();
	}

	_handleRouteData(data) {
		let mission = JSON.parse(data?.routeData ?? '{}');
		const id = data.id;
		if (
			id == '1948007006867144706' ||
			id == '1' ||
			mission.name == '未命名1' ||
			mission.name == '大风危险'
		) {
			// 假任务 飞机爆炸任务
			this.runCrashMission();
		} else if (
			id == '1948007350569385985' ||
			id == '2' ||
			mission.name == '未命名2' ||
			mission.name == '无人机避让'
		) {
			// 假任务 避让任务
			this.runDefaultMission();
		} else {
			try {
				if (!data.routeData) return console.warn('缺少routeData');
				if (!mission?.path) return console.warn('缺少path');
				this.setMission(mission);
				this.runUavMission();
			} catch (error) {
				console.error(error);
			}
		}
	}

	_onMissionStart() {
		this.isMissionRunning = true;
		this.updateCameraLockState();
	}

	_onMissionEnd() {
		this.isMissionRunning = false;
		this.updateCameraLockState();

		// this.routePreview.show();
	}

	_onEditComplete(mission) {
		UAVApiHelper.saveMission(mission).then(() => {
			emitter.emit('airLine', { action: '添加' });
			this.routePreview.show();
		});
	}

	_createAlertArea() {
		this.mission.alertAreas?.forEach((ev) => {
			const alertArea = new AlertArea();
			alertArea.opacity = 0.5;
			const position = viewer.threeLayer.coordinateToVector3(ev.coord);
			const size = ev.size;

			alertArea.position.copy(position);
			alertArea.position.z = ev.coord.z ?? 0;
			alertArea.scale.set(size[0], size[1], 1);
			this.alertGroup.add(alertArea);
			this._addMark({ ...ev.coord, z: 100 });
		});
	}

	_checkWarning() {
		const isInRange =
			this.missionProgress > this.mission.warningStart &&
			this.missionProgress < this.mission.warningEnd;
		if (isInRange !== this.warning) {
			if (isInRange) {
				this._startWarning();
			} else {
				this._endWarning();
			}
			this.warning = isInRange;
		}
	}
	_checkCrash() {
		if (this.missionProgress > this.mission.crashTime) {
			animate(this.uav.position, {
				z: -2,
				ease: 'linear',
				duration: 2000,
			}).then(() => {
				this.uav.setState('explode');
			});
			this.uav.setState('fall');

			this.pathAnimation.cancel();
			setTimeout(() => {
				this._onMissionEnd();
			}, 2000);
		}
	}

	_getUavCoordinate() {
		return vector3ToCoord(this.uav.getWorldPosition(_vec));
	}

	async _startWarning() {
		console.log('warning area');
		window.emitter.emit('uav.enterWarningArea');

		// 暂停动画
		this.pathAnimation.pause();

		this._showAlertPopup();
		await createTimer({ duration: 1000 });

		const preview = this._showAvoidRoutePreview();

		// 等待回避命令
		let result = await this._waitConfirm();
		preview.dispose();
		this.pathAnimation.resume();

		if (!result) {
			return;
		}

		// switch avoid route
		this.uavAirRoute.visible = false;
		this.avoidRoute.visible = true;
		this.avoidRoute.pathFollower.attach(this.uav);
		window.emitter.emit('uav.avoid');

		const p = this.uav.position.clone();
		const q = this.uav.quaternion.clone();
		const zero = new THREE.Vector3(0, 0, 0);
		const zeroR = new THREE.Quaternion();
		await animate(this.uav, {
			progress: [0, 1],
			duration: 500,
			onUpdate: (ev) => {
				this.uav.position.lerpVectors(p, zero, ev.progress);
				this.uav.quaternion.slerpQuaternions(q, zeroR, ev.progress);
			},
		});
	}

	_endWarning() {
		console.log('warning area end');
		this.emitter.emit('uav.leaveWarningArea');
		this.alertPopup?.hide();
	}

	async _waitConfirm() {
		this.confirmDialog.show();

		this.confirmDialog.waitShow(5);

		let result = await Promise.race([
			waitSignal(this.confirmDialog.on.confirm),
			waitSignal(this.confirmDialog.on.cancel),
		]);

		return result;
	}

	_addMark(coord) {
		this.warningMark = createClickMark({
			title: '大风告警',
			image: new URL('/image/uav/大风告警-默认.png', import.meta.url).href,
			coord: coord,
		});
		this.warningMark.addTo(viewer.map);
	}

	_avoidAnimation() {
		animate(this.uav.position, {
			x: [0, 4, 2, 3, 0],
			y: [0, random(), random(), random(), random(), random(), random(), 0],
			z: [0, random(), random(), random(), random(), random(), random(), 0],

			duration: 4000,
			ease: 'inOutBack',
		});
		console.log('avoid');
	}

	_showAvoidRoutePreview() {
		const previewPath = new GisPath({ color: 0xffd800 });
		previewPath.setCoordPath(this.avoidRoute.path.coordPath);
		this.root.add(previewPath);
		let anime = animate(previewPath, {
			progress: [0, 1],
			duration: 1500,
			delay: 500,
			loop: true,
		});
		const dispose = () => {
			anime.cancel();
			previewPath.dispose();
		};
		return { dispose };
	}

	_clear() {
		this.warningMark?.remove();
		this.avoidRoute.visible = false;
		this.uavAirRoute.visible = false;
		this.alertGroup.clear();
		this.alertPopup.hide();
		this.routePreview.clear();
	}

	_onUavClicked(e) {
		this.uavStateMark.isVisible() ? this.uavStateMark.hide() : this.uavStateMark.show();
	}

	_showAlertPopup() {
		this.alertPopup.show();
	}

	_createUavStateMark() {
		this.uavStateMark = new ftcity.ui.UIMarker([114.56230709669929, 38.04558061221179], {
			content: `
			<div style="position: relative; display: flex; ">
				<img style="width: 180px;" src=${new URL('/image/uav/uav_state.png', import.meta.url).href} />
			</div>
			`,
			verticalAlignment: 'top',
			collision: false,
		});
		this.uavStateMark.addTo(viewer.map);

		this.uavStateMark.on('click', () => {
			this.uavStateMark.hide();
		});
		this.uavStateMark.hide();
	}

	/**更新跟随的StateMark 位置 */
	_updateUavStateMark() {
		const coord = this._getUavCoordinate();
		coord.z += 100;
		this.uavStateMark.setCoordinates(coord);
	}
}

function random() {
	return Math.random() * 2 - 1;
}

function createClickMark({ title, image, selectedImage, coord }) {
	const mark = new ftcity.ui.UIMarker([coord.x, coord.y, coord.z], {
		content: `
    <div style="position: relative; display: flex; transform: scale(0.9);">
        <img style="height: 128px;" src='${image}' />
        <div style="position: absolute;  top: 12px; left: 70px; color: #dddddd;">
            <span style="font-size: 1.1rem;">${title}</span> <br />
            <div style="height: 2px;"></div>
            <span style="font-size: 0.9rem; color: #999999;">113.36', 37.82'</span>
        </div>
    </div>
`,
		verticalAlignment: 'top',
		collision: false,
	});
	return mark;
}
