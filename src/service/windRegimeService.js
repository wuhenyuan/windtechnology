import { get } from '../utils/http';
import { MockWindMarkers } from '../config/config';
import { addHours } from '@src/utils';
import SlidingWindowPlayer from './SlidingWindowPlayer';

const WindRegimeParams = {
	startdate: '2025-05-28 00:00:00', // 2025-04-24 00:00:00
	enddate: '2025-05-28 00:59:00', // 2025-04-24 00:59:00
	showEventTime: '2025-05-28 00:02:00', // 2025-04-24 00:00:00
	showMarkerTime: '2025-05-28 00:02:00', // 2025-04-24 00:00:00
	markerSpeed: 1, // 1分钟刷新一次marker
	speed: 1, // 1分钟刷新一次风雨图
	maxheight: 300, // 最小风雨图高度
	minheight: 0 // 最大风雨图高度
};
const markerAltitude = 18000;

class WindRegimeService {
	constructor(viewer) {
		this.viewer = viewer;
		this.map = viewer.map;
		this.alertVisible = false;
		this.alertTypes = [
			{
				type: '大风告警',
				className: 'windG',
				alertType: 'feather',
				offset: [0, 0],
				markers: []
			},
			{
				type: '风切变告警',
				className: 'windQ',
				alertType: 'shear',
				offset: [0.001, 0],
				markers: []
			},
			{
				type: '湍流告警',
				className: 'windT',
				alertType: 'tur',
				offset: [-0.001, 0],
				markers: []
			}
		];

		// 风况分析--bi参数
		this.windRegimeParams = JSON.parse(JSON.stringify(WindRegimeParams));

		if (!this.infoWindowclickEvent) {
			this.infoWindowclickEvent = (e) => {
				console.log(e.target.getAttribute('data-id'));
				const id = e.target.getAttribute('data-id');
				const type = e.target.getAttribute('data-type');
				const markers = this.alertTypes.find((v) => v.type === type)?.markers;
				if (!markers) return;
				const marker = markers.find((marker) => {
					return marker.userData && marker.userData.id == id;
				});
				marker.infoWindow.hide();
			};
		}
		this.isDistrictVisible = false;
		this.realMapVisible = true;
		this.slidingPlayer = new SlidingWindowPlayer(
			this.windRegimeParams,
			0,
			this.render.bind(this),
			this.fetchAlertList.bind(this)
		)
		// this.loadExtrude();
	}

	getDeviceListByList(districtList) {
		let deviceList = [];
		districtList.forEach((v) => {
			const device = this.deviceEquiments.filter(a => a.district === v.name);
			if(device) deviceList.push(...device);
		});
		return deviceList;
	}

	async fetchAlertList(currentTimeStr) {
		let stationStr = '';
		let rows = this.getDeviceListByList(this.districtList);
		rows.forEach((v) => {
			stationStr += v.stationCode + ',';
		});
		if (stationStr === '') return [];
		stationStr = stationStr.substring(0, stationStr.length - 1);
		const { data } = await get('/system/windAlert/alertList', {
			params: {
				stationNumList: stationStr,
				startHeight: this.windRegimeParams.minheight,
				endHeight: this.windRegimeParams.maxheight,
				startDate: currentTimeStr,
				endDate: currentTimeStr
			}
		});
		return data;
	}

	async getDeviceEquipment() {
		if (!this.deviceEquiments) {
			const fetchData = await get('/system/deviceEquipment/list');
			let rows = fetchData.rows;
			rows = rows.filter(
				(v) =>
					Number(v.longitude) > 80 &&
					Number(v.latitude) > 10 &&
					Number(v.longitude) < 180 &&
					Number(v.latitude) < 90,
			);
			this.deviceEquiments = [];
			window.allowedStationCodes.forEach((v) => {
				const device = rows.find(a => a.stationCode === v)
				if (device) {
					this.deviceEquiments.push(device);
				}
			});
		}
		return this.deviceEquiments;
	}

	async render(data, currentTime) {
		this.removeAllMarkers(true);
		// 请求所有的站点设备
		if (!this.deviceEquiments) {
			await this.getDeviceEquipment();
		}
		if (this.deviceEquiments.length <= 0) return;
		if (data.length === 0) {
			console.log(currentTime, '风况分析没有告警数据');
			return;
		}
		let startTime = new Date(currentTime).getTime();
		// 1分钟更新一次
		let endTime = startTime + this.windRegimeParams.markerSpeed * 60 * 1000;
		data.forEach((point) => {
			this.createMarkerAndInfoWindow(point, startTime, endTime);
		});
	}

	// 根据时间设置起始时间，结束时间
	setDateTime(time) {
		this.windRegimeParams.enddate = time;
		if (time.length < 17) {
			this.windRegimeParams.enddate = time + ':00';
		}
		this.windRegimeParams.startdate = addHours(this.windRegimeParams.enddate, -3);
	}

	// 风况分析-时间轴事件
	timeLineEvent(action, timeLine, slideHeight) {
		switch (action) {
			case '时间初始化':
				this.setBIParams(timeLine, slideHeight);
				break;
			case '时间更新':
			case '播放':
				this.setBIParams(timeLine, slideHeight);
				// this.windRegimeParams.showEventTime = timeLine.currentTime;
				this.updateByBITime();
				break;
			case '日期改变':
				this.setBIParams(timeLine, slideHeight);
				this.slidingPlayer.clear();
				this.addAlertPoint(this.districtList, false);
				// this.updateExtrude();
				break;
			case '高度更新':
				this.windRegimeParams.maxheight = slideHeight;
				this.slidingPlayer.clear();
				this.addAlertPoint(this.districtList, false);
				// this.updateExtrude();
				break;
			default:
				break;
		}
	}

	pauseTimeLine() {
		const a = document.getElementById(1559270)
		if(!a) return;
		const b = a.querySelector('.control-buttons')?.childNodes[0]
		if(!b) return;
		if (!(b.style.background.indexOf('5a236d81-') > -1) || b.style.background.indexOf('9bf58f0d-8f47-4941') > -1) return;
		b.click()
	}

	setBIParams(params, height) {
		this.windRegimeParams.showEventTime = params.currentTime;
		this.windRegimeParams.showMarkerTime = params.currentTime;
		if (height !== undefined) this.windRegimeParams.maxheight = height;
	}

	updateByBITime() {
		// 更新设备状态
		// this.updateAlertDevice(this.windRegimeParams.showEventTime);
		this.slidingPlayer.updateTime(this.windRegimeParams.showMarkerTime);
		// 更新高亮区域
		// this.updateExtrude();
	}

	async updateExtrude() {
		this.extrudeMeshs.forEach((m) => m.hide());
		const {data} = await get('/system/combinationData/analyze', { params: { datetime: this.windRegimeParams.showEventTime, height: this.windRegimeParams.maxheight } });
		if (!data || !data.citySet) return;
		const citySet = data.citySet
		const height = wind2d.windFlow.getObjectByName('planemesh').position.z || 800;
		this.alertAreaList = citySet;
		const method = this.extrudeVisible ? 'show' : 'hide';
		citySet.forEach((v) => {
			const mesh = this.extrudeMeshs.find((m) => m.options.polygon.properties.name == v);
			if (mesh) {
				mesh.getObject3d().material.color.set(1, 0, 0);
				mesh.getObject3d().position.z = height;
				mesh[method]();
			}
		})
	}

	toggleExtrude(isBool) {
		this.extrudeVisible = isBool;
		this.extrudeMeshs.forEach((m) => m.hide());
		const height = wind2d?.windFlow?.getObjectByName('planemesh')?.position?.z || 800;
		if (isBool && this.alertAreaList) {
			this.alertAreaList.forEach((v) => {
				const mesh = this.extrudeMeshs.find((m) => m.options.polygon.properties.name == v);
				if (mesh) {
					mesh.getObject3d().material.color.set(1, 0, 0);
					mesh.getObject3d().position.z = height;
					mesh.show();
				}
			})
		}
	}

	// 行政区切换
	toggleDistrictText(isBool) {
		this.isDistrictVisible = isBool;
		window.mapService.modelService.pointLayer.districtTextlayer[this.isDistrictVisible ? 'show' : 'hide']();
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
	enter(timeline, height) {
		this.toggleDistrictText(this.isDistrictVisible);
		this.toggleRealMap(this.realMapVisible);
		// this.toggleExtrude(this.extrudeVisble);
		this.toggleMarkers(this.alertVisible);
		this.setBIParams(timeline, height);
	}

	async loadExtrude() {
		const data = await fetch('./mcity/geojson/河北省.json').then((res) => res.json());
		const material = new THREE.MeshBasicMaterial({ color: '#eee', transparent: true, opacity: 0.5 });
		this.extrudeMeshs = [];
		const clock = new THREE.Clock();
		data.features.forEach((f, i) => {
			const m = material.clone();
			const mesh = this.viewer.threeLayer.toExtrudePolygon(
				f,
				{
					height: 10,
					topColor: '#fff',
					bottomColor: '#fff',
					asynchronous: true,
				},
				m,
			);
			mesh._animation = function () {
				var num = clock.getElapsedTime()
    			this.getObject3d().material.opacity = num - Math.floor(num);
			};
			mesh.options.interactive = false;
			mesh.hide();
			// mesh.setAltitude(60000);
			this.extrudeMeshs.push(mesh);
		});
		this.viewer.threeLayer.addMesh(this.extrudeMeshs);
		console.log(data);
	}

	clearSlidngCache() {
		this.slidingPlayer.clear();
	}

	// 全场风控--添加告警
	async addAlertPoint(districtList, needsUpdate = true) {
		// 如果在播放，先暂停
		this.pauseTimeLine();
		if (needsUpdate || !districtList) return;
		this.removeAllMarkers(false);
		// 请求所有的站点设备
		if (!this.deviceEquiments) {
			await this.getDeviceEquipment();
		}
		this.districtList = districtList;
		if (this.districtList.length <= 0) return;

		// if (city == '京津冀') {
		// 	const el = document.getElementById('1424309');
		// 	if (el) {
		// 		el.querySelector('input').value = '京津冀';
		// 	}
		// }
		// 获取alertList stationNumList
		this.slidingPlayer.updateTime(this.windRegimeParams.showMarkerTime);
		
	}

	// 测试--点击全省
	clickProvince() {
		this.removeAllMarkers(false);
		MockWindMarkers.forEach((point, i) => {
			const alertType = this.alertTypes[i % 3];
			const maxLevel = Math.max(i % 4, 1);
			point.type = alertType.type;
			const uiMarker = new ftcity.ui.UIMarker(
				[
					parseFloat(point.x + alertType.offset[0]),
					parseFloat(point.y + alertType.offset[1]),
					markerAltitude
				],
				{
					content: `
                            <div
                                class=${alertType.className}
                                style="cursor: pointer;"
                                >
                            </div>
                            `,
					verticalAlignment: 'top',
					// horizontalAlignment: 'right',
					collision: false,
					collisionFadeIn: false
				}
			);
			uiMarker.userData = {
				...point,
				maxLevel: maxLevel,
				type: alertType.type
			};

			// 添加信息框
			const infoWindow = new ftcity.ui.InfoWindow({
				single: false,
				width: 183,
				height: 105,
				custom: true,
				autoOpenOn: null,
				autoCloseOn: null,
				content: this.getInfoWindowContent(uiMarker.userData, alertType)
			});
			infoWindow.addTo(this.map).hide();
			uiMarker.infoWindow = infoWindow;

			uiMarker.on('click', (e) => {
				if (e.target.infoWindow.isVisible()) {
					e.target.infoWindow.hide();
					return;
				}
				e.target.infoWindow.show(e.target._coordinate);

				setTimeout(() => {
					if (!e.target.infoWindow.__uiDOM) return;
					const iw = e.target.infoWindow.__uiDOM.querySelector('.closeIcon');
					iw.removeEventListener('click', this.infoWindowclickEvent);
					iw.addEventListener('click', this.infoWindowclickEvent);
				});
			});
			const markers = this.alertTypes.find((v) => v.type === alertType.type).markers;
			markers.push(uiMarker);
			markers.push(infoWindow);
			uiMarker.addTo(this.map);
		});
	}

	// 风况分析--根据alertPoint创建marker
	createMarkerAndInfoWindow(point, startTime, endTime) {
		const alertType = this.alertTypes.find(v => v.alertType === point.alertType);
		if(!alertType) return;
		const t = new Date(point.eventTime).getTime();
		if(!(t >= startTime && t < endTime)) return;

		const station = this.deviceEquiments.find(v => v.stationCode === point.stationNum);
		if (!station) return;
		const markers = this.alertTypes.find((v) => v.type === alertType.type).markers;
		const existMarker = markers.find(v => v.infoWindow && v.userData.stationNum === point.stationNum && v.userData.eventTime === point.eventTime);
		if (existMarker) {
			console.log('jdidfjlsdjflsd');
			return;
		}
		// const alertColor = this.getAlertColor(point.alertLevel);
		// 添加图标
		const uiMarker = new ftcity.ui.UIMarker(
			[
				parseFloat(station.longitude) + alertType.offset[0],
				parseFloat(station.latitude) + alertType.offset[1],
				markerAltitude
			],
			{
				content: `
                        <div
                            class='${point.alertLevel < 4 ? 'windInfoMarker1' : 'windInfoMarker'} ${alertType.className}${point.alertLevel}'
                            >
                        </div>
                        `,
				verticalAlignment: 'top',
				// horizontalAlignment: 'right',
				collision: false,
				collisionFadeIn: false
			}
		);
		uiMarker.userData = {
			...point,
			maxLevel: point.alertLevel,
			type: alertType.type
		};

		// 添加信息框
		const infoWindow = new ftcity.ui.InfoWindow({
			single: false,
			width: 183,
			height: 105,
			custom: true,
			autoOpenOn: null,
			autoCloseOn: null,
			content: this.getInfoWindowContent(uiMarker.userData, alertType)
		});
		infoWindow.addTo(this.map).hide();
		uiMarker.infoWindow = infoWindow;

		uiMarker.on('click', (e) => {
			if (e.target.infoWindow.isVisible()) {
				e.target.infoWindow.hide();
				return;
			}
			e.target.infoWindow.show(e.target._coordinate);

			setTimeout(() => {
				if (!e.target.infoWindow.__uiDOM) return;
				const iw = e.target.infoWindow.__uiDOM.querySelector('.closeIcon');
				iw.removeEventListener('click', this.infoWindowclickEvent);
				iw.addEventListener('click', this.infoWindowclickEvent);
			});
		});
		markers.push(uiMarker);
		markers.push(infoWindow);
		uiMarker.addTo(this.map);
		uiMarker[this.alertVisible ? 'show' : 'hide']();
	}

	// 风况分析-更新设备状态（图标、信息更新）
	updateAlertDevice(_startTime) {
		let startTime = new Date(_startTime).getTime();
		// 1分钟更新一次
		let endTime = startTime + 1000 * 60 * this.windRegimeParams.markerSpeed;
		this.removeAllMarkers(false);
		
		this.alertList?.forEach((point) => {
			this.createMarkerAndInfoWindow(point, startTime, endTime);
		});
	}

	getAlertColor(level) {
		const list = [
			{
				level: 1,
				color: '#42a8fd',
				name: '轻度',
			},
			{
				level: 2,
				color: '#d7bc22',
				name: '警告'
			},
			{
				level: 3,
				color: '#f68c21',
				name: '严重'
			},
			{
				level: 4,
				color: '#eb5442',
				name: '紧急'
			}
		];
		const l = level > 4 ? 4 : level;
		return list[l - 1];
	}

	toggleMarkers(isBool) {
		this.alertVisible = isBool;
		const key = isBool ? 'show' : 'hide';
		this.alertTypes.forEach((v) => {
			v.markers.forEach((marker) => {
				if (marker.infoWindow) {
					marker[key]();
				}
			});
		});
	}

	getInfoWindowContent(point, alertType) {
		const colorInfo = this.getAlertColor(point.maxLevel);
		switch (alertType.type) {
			case '湍流告警':
			case '风切变告警':
			case '大风告警':
				return `
                    <div class="windRegimeInfo">
                        <div class="windRegimeInfoTitle">
                            <span class="deviceStatus" style="background:${colorInfo.color}">${colorInfo.name}</span>
                            <image data-type="${point.type}" data-id="${point.id}" class="closeIcon" style="cursor: pointer; width: 20px; height: 20px;" src="./mcity/image/windInfo/关闭.png" />
                        </div>
                        <div class="windRegimeInfoContent">
							<div class="line" style="margin-bottom: 0.5em;">时间:<span style="margin-left: 1em;">${point.eventTime}</span></div>
							<div class="line" style="margin-bottom: 0.5em;">告警高度:<span style="margin-left: 1em;">${point.height || 0}米</span></div>
							<div class="line">描述:<span class="blueText" style="margin-left: 1em; color: ${colorInfo.color}">${point.description}</span></div>
						</div>
                    </div>
                `;
				
			default:
				return '';
		}
	}

	removeAllMarkers(needRemoveAlertList = true) {
		this.alertTypes.forEach((v) => {
			v.markers.forEach((marker) => {
				marker.remove();
			});
			v.markers = [];
		});
		if (needRemoveAlertList) {
			this.alertList = null;
		}
		this.extrudeMeshs?.forEach((m) => m.hide());
	}
}

export default WindRegimeService;
