/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-06-06 14:29:31
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-12-18 14:51:56
 * @FilePath: \windtechnology\src\service\BIhandle\index.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */

// import emitter from "../../tools/eventhandle";

import _, { debounce, throttle } from 'lodash';
import MapService from '..';
// import { throttle } from '../../utils/index';
import { BI } from '@src/tools/BI';

export default class BIhandle {
	/**@param {MapService} mapService */
	constructor(map, mapService) {
		this.map = map;
		this.mapService = mapService;
		this.BIhandle = null;
		this.topic = '装备监控';
		this.secondMenu = '激光风速雷达';
		this.emitter = window.emitter;
		window.bihandle = this;
		this.slideHeight = 300;
		this.timeline = {
			currentTime: '2025-07-10 14:47:00',
			currentTimeMinutes: 0,
			selectedDate: '2025-07-10 14:47',
			selectedScale: 10,
			isPlaying: false,
		};
		this.BI2Scene();
	}

	catchMassage(massage) {
		console.log(massage);
		const { index, data } = massage;
		BI.emitEvent(index, data);
		console.log('---------------------', index, data?.label);
		if (index === 1408868) {
			this.topic = data.label;
			if (this.topic === '装备监控') this.secondMenu = '激光风速雷达';
			console.log('---------------------', data?.label, '---------------------');
			emitter.emit('menu-changed', { name: data.label });
		} else if (index === 1424355 || index === 1424602) {
			emitter.emit('windFlow-changed', { name: data.label, value: data.value, ...data });
		} else if (index === 1424049) {
			emitter.emit('timeline-changed', { name: data.text, value: data.value });
		} else if (index === 1430716) {
			emitter.emit('drawTools-changed', { name: data.value, index });
		} else if (index === 1488043) {
			emitter.emit('2ddrawTools-changed', { name: data.value });
		} else if (index === 1430727) {
			emitter.emit('citydrawTools-changed', { name: data.value, label: data.label });
		} else if (index === 1670857 || index === 1670843) {
			this.secondMenu = data.label;
			emitter.emit('secondMenu-changed', { name: data.label });
		}
		let { label, value } = data;
		if (value === undefined && Array.isArray(data) && data.length > 0) {
			value = data[0].value;
			label = data[0].label;
		}

		switch (index) {
			// 登录
			case 1553135:
				setTimeout(() => {
					if(data._token === 'logout') {
						this.mapService.modelService.afterLogout();
						window.emitter.on('city-list', window.getInitAllowCity);
						window.emitter.on('area-option', getInitDistrictList);
						this.hasLogout = true;
					} else {
						this.mapService.modelService.afterLogin();
						if (this.hasLogout) {
							const el = document.getElementById(1408868);
							el.querySelector('ul').children[0].click();
							this.hasLogout = false;
						}
					}
				}, 200);
				// this.mapService.modelService.pointLayer.addProvincePoint();
				break;
			// // 装备监控-选择城市
			// case 2207028:
			// 	if (this.secondMenu !== '激光风速雷达') return;
			// 	this.mapService.modelService.pointLayer.setProvice(label, value);
			// 	break;
			// // 装备监控-下拉按钮
			// case 2207885:
			// 	if (this.secondMenu !== '激光风速雷达') return;
			// 	this.mapService.modelService.pointLayer.setProvice(label);
			// 	break;
			// 装备监控-全省
			case 1423993:
				this.mapService.modelService.pointLayer.setDefaultView();
				// if (this.secondMenu !== '激光风速雷达') return;
				// this.mapService.modelService.pointLayer.setProviceNewMethod(null, true);
				break;
			// 二维风场高度切换
			case 1425081:
				emitter.emit('2dheight-changed', { value: data.value });
				break;
			// 三维风场高度切换
			case 1425082:
				emitter.emit('3dheight-changed', { value: data.value });
				break;
			case 1424311:
				emitter.emit('2dtime-changed', { ...data });
				break;
			case 1488054:
				emitter.emit('3dtime-changed', { ...data });
				break;
			// 装备监控-快进
			case 1424021:
				if (this.topic !== '装备监控') return;
				if (this.secondMenu !== '激光风速雷达') return;
				this.mapService.modelService.pointLayer.handlerProgress('+');
				break;
			// 装备监控-回退
			case 1424019:
				if (this.topic !== '装备监控') return;
				if (this.secondMenu !== '激光风速雷达') return;
				this.mapService.modelService.pointLayer.handlerProgress('-');
				break;
			// 装备监控-播放
			case 1428228:
				if (this.topic !== '装备监控') return;
				if (this.secondMenu !== '激光风速雷达') return;
				this.mapService.modelService.pointLayer.playhWindShaft();
				break;
			// 装备监控-暂停播放--undo
			case 1428229:
				if (this.topic !== '装备监控') return;
				if (this.secondMenu !== '激光风速雷达') return;
				this.mapService.modelService.pointLayer.pauseWindShaft();
				break;
			// 装备监控-点击进度条
			case 1424049:
				if (this.topic !== '装备监控') return;
				if (this.secondMenu !== '激光风速雷达') return;
				this.mapService.modelService.pointLayer.clickProgress(value);
				break;
			// 装备监控-点击最大高度
			case 1424602:
				if (this.topic !== '装备监控') return;
				if (this.secondMenu !== '激光风速雷达') return;
				this.mapService.modelService.pointLayer.updateWindShaft(value, true, false);
				break;
			// 装备监控-点击显示隐藏三维风羽图
			case 1685493:
				this.mapService.modelService.pointLayer.windShaftVisible = value;
				if (this.secondMenu !== '激光风速雷达') return;
				this.mapService.modelService.pointLayer.toggleWindShaft(value);
				break;
			// 装备监控-点击显示隐藏radar
			case 1685494:
				this.mapService.modelService.pointLayer.radarVisible = value;
				if (this.secondMenu !== '激光风速雷达') return;
				this.mapService.modelService.pointLayer.toggleRadar(value);
				break;
			// 装备监控-点击显示隐藏全省图标
			case 1582474:
				this.mapService.modelService.pointLayer.radarMarkerVisible = value;
				if (this.secondMenu !== '激光风速雷达') return;
				if (
					['京津冀', '河北省', '北京市', '天津市'].includes(
						this.mapService.modelService.pointLayer.city,
					)
				) {
					this.mapService.modelService.pointLayer.toggleMarkers('cityDevice', value);
				}
				break;
			// 装备监控-弹出设置面板
			case 1496853:
				setTimeout(() => {
					const el = document.getElementById('1496852');
					if (el) {
						el.style.pointerEvents = 'all';
					}
				});
				break;
			// 装备监控-点击行政区按钮
			case 1752451:
				this.mapService.modelService.pointLayer.toggleDistrictText(value);
				break;
			// 装备监控-点击-实景地图
			case 1499396:
				// if (this.secondMenu !== '激光风速雷达') return;
				this.mapService.modelService.pointLayer.toggleRealMap(value);
				break;
			// 装备监控-对比
			case 1423996:
				setTimeout(() => this.mapService.fixBIBug(true));
				break;
			// 装备监控-对比
			case 2120952:
				setTimeout(() => this.mapService.fixBIBug(false));
				break;
			case 1428282:
				emitter.emit('barbs-changed', { ...data });
				break;
			case 1859278:
				this.mapService.wind3D.windFlow.isColorful = data.value;
				break;
			case 1859268:
				emitter.emit('windFlow3d-changed', { name: data.label, value: data.value, ...data });
				break;
			// 城市景观图层切换
			// 城市景观风况粒子
			case 1860510:
				emitter.emit('windCity-changed', { name: data.label, value: !!data.value, ...data });
				break;
			case 1859283:
				emitter.emit('windCity-changed', { name: '粒子颜色', value: data.value, ...data });
				break;
			case 1860509:
				emitter.emit('windCity-changed', { name: '风况热立体', value: data.value, ...data });
				break;
			// 全场风况-点击城市
			case 1424309:
				this.mapService.windRegimeService.clearSlidngCache(label);
				this.mapService.windRegimeService.addAlertPoint(label);
				this.mapService.wind2D.setProvice(label);
				break;
			// 全场风况-全省
			case 1424308:
				this.mapService.flyScene('全国场景');
				// this.mapService.windRegimeService.clearSlidngCache(label);
				// this.mapService.windRegimeService.addAlertPoint('京津冀');
				// this.mapService.wind2D.setProvice('京津冀');
				break;
			// 全场风况-点击显示隐藏告警点位
			case 1496779:
				this.mapService.windRegimeService.toggleMarkers(value);
				break;
			// 全场风况-风况粒子
			case 1705709:
				mapService.wind2D.windFlow.windmesh.material.uniforms.u_show_opacity.value = value ? 1 : 0;
				mapService.wind2D.state.iswind = value;
				break;
			// 全场风况-粒子颜色
			case 1705711:
				mapService.wind2D.windFlow.isColorful = value;
				mapService.wind2D.state.iswindcolor = value;
				break;
			// 全场风况-风况色斑
			case 1705712:
				mapService.wind2D.windFlow.isShowPlane = value;
				mapService.wind2D.state.iswindplane = value;
				break;
			// 全场风况-点击显示隐藏告警区域
			case 1686062:
				// this.mapService.windRegimeService.toggleExtrude(value);
				break;
			// 全省风况-是否贴地
			case 1853564:
				this.mapService.wind2D.isClampGround = value;
				break;
			// 全省风况-等值线启闭
			case 1867000:
				this.mapService.wind2D.isIsolineVisible = value;
				// Tags.findAll(viewer.threeLayer.getScene(),"isoline").forEach((tag) => tag.visible = value);
				// this.mapService.wind2D.isClampGround = value;
				break;
			// 全场风况-点击实景地图
			case 1686063:
				this.mapService.windRegimeService.toggleRealMap(value);
				break;
			// 全场风况-点击行政区
			case 1762031:
				this.mapService.windRegimeService.toggleDistrictText(value);
				break;
			// 全省风况-风羽图密度设置
			case 1853596:
				this.mapService.wind2D.barbLevel = parseInt(value) - 1;
				break;
			// 风场孪生-点击实景地图
			case 1762003:
				this.mapService.windTweenService.toggleRealMap(value);
				break;
			// 风场孪生-点击行政区
			case 1762002:
				this.mapService.windTweenService.toggleDistrictText(value);
				break;
			// 风场孪生-点击左侧按钮
			case 1952096:
				this.mapService.windTweenService.clickMarker(label);
				break;
			// 风场孪生-切换视角专题
			case 1423874:
				this.mapService.windTweenService.switchTopic(value);
				break;
			// 风场孪生-点击城市
			case 2019793:
				this.mapService.wind3D.setProvice(label);
				break;
			// 风场孪生-重置按钮
			case 2010298:
				this.mapService.wind3D.setProvice(window._allowQuList || '京津冀');
				break;
			// 风场孪生-城市景观-城市绿地/通风廊道
			case 1423936:
				this.mapService.windTweenService.handleLeftLabel(data);
				break;

			// 风场孪生-城市景观-风速调整
			case 1867851:
				this.mapService.windCity.windFlow.speedFactor = value;
				break;

			// 低空经济-执飞
			case 1431607:
				console.log(massage);
				if (massage.data?.id == 1) {
					this.mapService.uavService.runDefaultMission();
				}
				if (massage.data?.id == 2) {
					this.mapService.uavService.runCrashMission();
				}
				break;
			// 低空经济-退出
			case 1460793:
				this.mapService.uavService.handleStopMission();
				break;
			// 低空经济-新建航线
			case 1431596:
				if (value == 2) {
					this.mapService.uavService.missionEditor.edit();
					console.log('新建航线');
				}
				break;

			case 1952276:
				this.mapService.windCity.switchProjector(!!data.value);
				break;
			// 低空经济-热力体控制
			case 1859285:
				this.mapService.uavService.setVolumeVisible(!!data.value);
				break;
			// 低空经济-风况粒子控制
			case 1859288:
				this.mapService.uavService.setWindFlowVisible(!!data.value);
				break;
			// 城市景观 近景风场
			case 1430725:
				// todo 近景风场
				this.mapService.windCity.swithPlanemesh(!!data.value);
				this.mapService.windCity.setBuilding(!!data.value ? 'plane' : 'building');

				break;
			case 1670955:
				// todo 近景风场
				this.mapService.windCity.windBarbParticle.visible = !!data.value;
				break;
			// 低空经济-切换底图
			case 1671475:
				this.mapService.switchBaseLayer(value);
				break;

			default:
				break;
		}
	}

	BI2Scene() {
		// 创建一次节流后的处理函数，保存到 this，确保可移除监听
		if (!this._throttledCatchMassage) {
			this._throttledCatchMassage = throttle(
				this.catchMassage.bind(this),
				1000, // 节流间隔，按需改
				// { leading: true, trailing: true },
			);
			this.debounceCatchMessage = debounce(this.catchMassage.bind(this), 1000);
		}

		// iframe 通信 针对项目模板
		if (window.self !== window.top) {
			// 备注：MessageEvent 通常不可取消，preventDefault() 基本无效
			this._onWindowMessage = (evt) => {
				console.log('from iframe: ', evt);
				try {
					this._throttledCatchMassage(evt);
				} catch (error) {
					throw new Error(`指令报错：${error}`);
				}
			};
			window.addEventListener('message', this._onWindowMessage);
		} else {
			// 本地
			this._onLocalMessage = (msg) => {
				console.log('from local:', msg);
				const { index } = msg;
				if ([1408868, 1670857, 1670843, 1553135].includes(index)) {
					this.debounceCatchMessage(msg);
				} else {
					this._throttledCatchMassage(msg);
				}
			};
			this.emitter.on('post-inside-message', this._onLocalMessage);
		}

		return this;
	}

	/**
	 * 发送指令给BI
	 */
	scene2BI(methodName, params) {
		const send = (type, data) => {
			if (window.self !== window.top) {
				window.parent.postMessage({ type, data }, '*');
			} else {
				this.emitter.emit('post-outside-message', { type, data });
			}
		};

		const handler = {
			// 基础通用
			basic: ({ id, type, info }) => {
				const data = [{ id, info }];
				send(type, data);
			},
			// 组件显隐
			componentVisible: ({ id, visible }) => {
				send('frontopAssembly', {
					id,
					info: {
						display: visible,
					},
				});
			},
			// 切换动态面板
			switchDynamicStatus: ({ id, statuKey }) => {
				const dict = {
					状态1: 1,
				};

				if (dict[statuKey]) {
					send('frontopDynamic', [
						{
							id,
							info: {
								status: dict[statuKey],
							},
						},
					]);
				}
			},
		};

		if (handler[methodName] !== undefined) {
			handler[methodName](params);
		}
		return this;
	}
}
