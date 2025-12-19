/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-06-12 10:13:32
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-12-18 14:55:53
 * @FilePath: \windtechnology\src\service\windTweenService.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */

import { ThreeTerrainPlugin } from 'maptalks-three-proxy';
import { WindTweenMarker, CityLayer } from '../config/config';
import StreetAlarmService from './StreetAlarmService';

const sceneList = [
	{
		name: '平原',
		view: {
			bearing: -5.655946813026048,
			center: [114.28381232, 37.7849681, 164.625],
			pitch: 70.20000000000083,
			zoom: 15.627548287474793,
		},
	},

	{
		name: '高原',
		view: {
			bearing: 14.894053186973224,
			center: [114.17049071, 37.93705975, -28.5],
			pitch: 61.05000000000035,
			zoom: 15.154814850181863,
		},
	},
	{
		name: '山地',
		view: {
			bearing: 119.17462801880185,
			center: [114.1222565, 37.91847465, -28.5],
			pitch: 65.55000000000136,
			zoom: 14.696006407872186,
		},
	},
	{
		name: '山谷',
		view: {
			bearing: 144.11737006665714,
			center: [114.16557203, 37.92408595, 464.92498779296875],
			pitch: 69.75000000000239,
			zoom: 14.870460744419317,
		},
	},
	{
		name: '海陆线',
		view: {
			bearing: -168.70527092008564,
			center: [119.56428749, 39.90294617, 7],
			pitch: 63.45000000000149,
			zoom: 15.414771391740253,
		},
	},
	{
		name: '边界层',
		view: {
			bearing: 4.030744715517585,
			center: [114.24354939, 37.82304471, -28.5],
			pitch: 84.00000000000009,
			zoom: 13.895156355380731,
		},
	},
];

const markerAltitude = 20000;
class WindTweenService {
	constructor(viewer) {
		this.viewer = viewer;
		this.map = viewer.map;
		this.markers = [];
		// this.addTerrain();
		window.wsv = this;
		this.streetAlarmService = new StreetAlarmService(viewer);

		this.isDistrictVisible = false;
		this.realMapVisible = true;
		this.topic = '全国场景';
		this.curWind3dSceneIndex = -1;
	}

	addPoint() {
		this.markers.forEach((item) => {
			item.remove();
		});
		this.markers = [];
		WindTweenMarker.forEach((item) => {
			let uiMarker = new ftcity.ui.UIMarker([item.coord.x, item.coord.y, markerAltitude], {
				content: `
                <div style="width: 94px; height: 94px; background: url(./mcity/image/windTween/${item.name}.png) no-repeat; background-size: 100% 100%; cursor: pointer;" > 
                </div>
            `,
				verticalAlignment: 'top',
				horizontalAlignment: 'right',
				collision: false,
				collisionFadeIn: false,
			});
			uiMarker.name = item.name;
			uiMarker.on('click', (e) => {
				console.log(e);
				const index = sceneList.findIndex((item) => item.name.indexOf(e.target.name) > -1) + 1;
				window.emitter.emit('post-outside-message', {
					type: 'frontopDynamic',
					data: [
						{
							id: 1502381,
							info: {
								status: index,
							},
						},
					],
				});
				// if (e.target.name === '山地') {
				// 	this.toggleMoutainScene(true);
				// 	return;
				// }
				// this.viewer.map.setCenter([
				// 	e.target.getCoordinates().x,
				// 	e.target.getCoordinates().y,
				// 	markerAltitude
				// ]);
				// this.viewer.map.setZoom(9);
			});
			this.markers.push(uiMarker);
			uiMarker.addTo(this.map);
		});
	}

	closeVideo() {
		window.emitter.emit('post-outside-message', {
			type: 'frontopDynamic',
			data: [
				{
					id: 1502381,
					info: {
						status: 0,
					},
				},
			],
		});
	}

	removeAllMarkers() {
		this.markers.forEach((item) => {
			item.remove();
		});
		this.markers = [];
	}

	toggleMarker(isBool) {
		const key = isBool ? 'show' : 'hide';
		this.markers.forEach((item) => {
			item[key]();
		});
	}

	// 行政区切换
	toggleDistrictText(isBool) {
		this.isDistrictVisible = isBool;
		window.mapService.modelService.pointLayer.districtTextlayer[
			this.isDistrictVisible ? 'show' : 'hide'
		]();
		window.mapService.modelService.pointLayer.proviceMarkers.forEach((marker) => {
			marker[isBool ? 'show' : 'hide']();
		});
	}

	// 切换实时地图
	toggleRealMap(value) {
		this.realMapVisible = value;
		const district = value ? 'province' : 'city';
		window.mapService.modelService.pointLayer.toggleDistrict(district);
		window.mapService.modelService.toggleHebeiPlane(!value);
	}

	// 进入专题
	enter() {
		this.toggleDistrictText(this.isDistrictVisible);
		this.toggleRealMap(this.realMapVisible);
	}

	toggleMoutainScene(isBool) {
		this.toggleMarker(!isBool);
		// 隐藏线框
		mapService.edgeclass[!isBool ? 'show' : 'hide']();
		// 隐藏暗黑底图
		this.viewer.funcity.layerHandler.toggleLayer({ id: 2219279 }, !isBool); // 2212420
		// 显示写实底图
		this.viewer.funcity.layerHandler.toggleLayer({ id: 2213506 }, isBool);
		// 隐藏区级行政边界
		this.viewer.funcity.layerHandler.toggleLayer({ id: CityLayer['市线'] }, !isBool);
		window.mapService.wind3D.windFlow.visible = !isBool;
		window.mapService.modelService.toggleLayer(!isBool);
		this.toggleTerrain(isBool);
		const view = isBool
			? {
					center: [115.14481023, 39.55576064, 827.2437744140625],
					zoom: 11.573042858226025,
					pitch: 77.25000000000128,
					bearing: -8.399999999999409,
				}
			: {
					center: [116.2518287, 39.97282196],
					zoom: 7.128888594891916,
					pitch: 25.950000000000887,
					bearing: -4.649999999998954,
				};
		this.map.setView(view);
	}

	// 风场孪生-点击左侧图标
	clickMarker(name) {
		const index = sceneList.findIndex((item) => item.name.indexOf(name) > -1);
		if (this.curWind3dSceneIndex === index) {
			this.curWind3dSceneIndex = -1;
		} else {
			this.curWind3dSceneIndex = index;
		}
		this.gotoWindScene(this.curWind3dSceneIndex);
	}

	toggleTerrain(isBool) {
		if (isBool) {
			this.viewer.groupLayer.setTerrain({
				type: 'mapbox',
				urlTemplate: import.meta.env.VITE_TERRAIN_MAP,
				// urlTemplate: 'http://10.7.11.226:8000/hebeiterrain/{z}/{x}/{y}.png',
			});
			new ThreeTerrainPlugin().install(this.viewer.groupLayer, this.viewer.threeLayer);
		} else {
			this.viewer.groupLayer.setTerrain(null);
		}
	}

	// 风场孪生-切换省级市级
	switchTopic(value, needsUpdate = true) {
		const topic = value == 1 ? '全国场景' : '城市';
		if (mapService.wind3D.windFlow) {
			mapService.wind3D.windFlow.visible = value === 1;
		}
		if (needsUpdate && this.topic === topic) return;
		this.topic = topic;
		this.streetAlarmService.removeAll();
		window.mapService.switchScene(topic);
		this.toggleTerrain(false);
		if (value === 1) {
			// this.viewer.map.setView({
			// 	center: [116.45159902, 39.07436541],
			// 	zoom: 7.634282686755092,
			// 	pitch: 59.700000000001,
			// 	bearing: -23.699999999998454,
			// });
			window.modelService.fitExtent();
			this.viewer.map.setView({
				pitch: 59.700000000001,
				bearing: -23.699999999998454,
			})
			// this.toggleMarker(true);
			window.mapService.changeBloom(false);
			// 重置缩放等级，解决切换后粒子大小异常的问题
			window.mapService.wind3D.onzoom(7.634282686755092);
			window.mapService.wind3D.option.edge.setEdgeVisible(false);
			window.mapService.windCity.removeself();
			window.mapService.windCity.resetBuilding();
		} else {
			// this.toggleMarker(false);
			window.mapService.windCity.addWind();
			window.mapService.windCity.curtopic = 'city';
			window.mapService.windCity.addplanwind();
			setTimeout(() => {
				this.loadAlertStreet();
			});
			// window.mapService.windCity.switchCity(true);
		}
	}

	handleLeftLabel(option) {
		switch (option.label) {
			case '城市绿地':
				this.handleCityGreenGround(option.isChecked);
				break;
			case '通风廊道':
				this.handleCorridor(option.isChecked);
				break;
			default:
				break;
		}
	}

	handleCityGreenGround(isChecked) {
		window.mapService.windCity.handleCorridor(false);
		if (isChecked) {
			this.viewer.map.setView({
				center: [114.52983847, 38.02082288],
				zoom: 17.085312875059774,
				pitch: 70.50000000000036,
				bearing: -18.705946813025776,
			});
		} else {
			this.viewer.map.setView({
				center: [114.52784821, 38.03621496],
				zoom: 15.640052461766333,
				pitch: 80.25000000000205,
				bearing: -2.3559468130265486,
			});
		}
	}

	handleCorridor(isChecked) {
		window.mapService.windCity.handleCorridor(isChecked);
		if (isChecked) {
			this.viewer.map.setView({
				center: [114.52717772, 38.03171853],
				zoom: 19.903430605176766,
				pitch: 76.6500000000001,
				bearing: -0.5559468130250025,
			});
		} else {
			this.viewer.map.setView({
				center: [114.52784821, 38.03621496],
				zoom: 15.640052461766333,
				pitch: 80.25000000000205,
				bearing: -2.3559468130265486,
			});
		}
	}

	loadAlertStreet() {
		this.streetAlarmService.currentTime = undefined;
		// this.streetAlarmService.load(this.streetAlarmService.height);
	}

	changeHeight(height) {
		console.log('对接街道告警高度', height);
		this.streetAlarmService.height = height;
		if (this.topic === '城市') {
			this.streetAlarmService.load(height);
		}
	}

	handeTimeLine(timeline, height) {
		console.log('对接街道告警时间线', timeline);
		this.streetAlarmService.height = height;
		this.streetAlarmService.currentTime = timeline;
		if (this.topic === '城市') {
			this.streetAlarmService.load(height);
		}
	}

	gotoWindScene(value) {
		if (mapService.wind3D.windFlow) {
			mapService.wind3D.windFlow.visible = value === -1;
		}
		this.streetAlarmService.removeAll();
		const topic = value == -1 ? '全国场景' : '城市';
		window.mapService.switchScene(topic);
		if (value === -1) {
			this.viewer.map.setView({
				center: [116.45159902, 39.07436541],
				zoom: 7.634282686755092,
				pitch: 59.700000000001,
				bearing: -23.699999999998454,
			});
			window.mapService.changeBloom(false);
			window.mapService.wind3D.onzoom(7.634282686755092);
			// 重置缩放等级，解决切换后粒子大小异常的问题
			window.mapService.wind3D.option.edge.setEdgeVisible(false);
			window.mapService.windCity.removeself();
			window.mapService.windCity.resetBuilding();
			this.toggleTerrain(false);
			window.mapService.windCity.switchProjector(false);
		} else {
			if (!window.mapService.windCity.windFlow) {
				window.mapService.windCity.addWind('fly', false);
			}

			this.viewer.map.setView(sceneList[value].view);
			this.toggleTerrain(true);
			window.mapService.windCity.switchProjector(true);
			window.mapService.windCity.moveToSeaLine(value === 4); // 海陆线要偏移

			// window.mapService.windCity.switchCity(true);
		}
	}
}

export default WindTweenService;
