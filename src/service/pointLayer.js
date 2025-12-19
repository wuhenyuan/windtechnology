/*
 * @Author: aoyaZY 3284002331@qq.com
 * @Date: 2025-08-03 15:25:05
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-12-18 10:52:09
 * @FilePath: \windtechnology\src\service\pointLayer.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import NormalMesh from '@src/effect/NormalMesh';
import { WindShaftManage } from '../effect/windShaft/windShaftManage';
import { get } from '../utils/http';
import { updateBIData } from './BIhandle/biUtil';
import { addHours } from '@src/utils';
import { CityDefaultView, CityLayer } from '@src/config/config';
import SlidingWindowPlayer from '@src/effect/windShaft/SlidingWindowPlayer';

const WindShaftParams = {
	startdate: '2025-05-28 00:00:00', // 2025-04-24 00:00:00
	enddate: '2025-05-28 00:59:00', // 2025-04-24 00:59:00
	showEventTime: '2025-05-28 00:00:00', // 2025-04-24 00:00:00
	showMarkerTime: '2025-05-28 00:00:00', // 2025-04-24 00:00:00
	markerSpeed: 1, // 1分钟刷新一次marker
	speed: 1, // 1分钟刷新一次风雨图
	maxheight: 300, // 最小风雨图高度
	minheight: 0, // 最大风雨图高度
};
const DeviceAlertParams = {
	0: '维护',
	1: '标定',
	2: '运行',
	3: '待机',
	4: '故障',
};
const markerAltitude = 20000;
const cityLabelId = '2207885'
class PointLayer {
	constructor(viewer) {
		this.viewer = viewer;
		this.map = viewer.map;
		this.city = '京津冀';
		this.emitter = window.emitter;
		this.proviceMarkers = [];
		this.deviceMarkers = [];
		this.selectedMarker = null; // 添加选中的图标记录
		window.updateBIData = updateBIData;

		// 装备监控风雨图--bi参数
		this.windShaftBIParams = JSON.parse(JSON.stringify(WindShaftParams));
		// 风羽显影
		this.windShaftVisible = false;
		// radar显影
		this.radarVisible = false;
		// 全省-激光雷达显影
		this.radarMarkerVisible = true;
		// 行政区划显影
		this.isDistrictVisible = false;
		// 实景地图显影
		this.realMapVisible = true;

		this._initEvents();

		this.biCity = null;
		// this.addDistricTextLayer();
		this.windShaftBIParams.showEventTime = window.initTimeLine?.currentTime;
		this.windShaftBIParams.showMarkerTime = window.initTimeLine?.currentTime;
		this.windShaftBIParams.selectedDate = window.initTimeLine?.selectedDate;
		this.slidingPlayer = new SlidingWindowPlayer(
			this.windShaftBIParams,
			1,
			this.renderWindShaft.bind(this),
		);
		this.infoMarker = null;
		this.districtList = window._districtList;

		// 增加一个变量，解决多次请求的问题
		this.isLoading = false;

		this.allowCityList = window._allowCityList;
	}

	liveupdateDevice() {
		if (this.liveInterval) clearInterval(this.liveInterval);
		this.liveInterval = setInterval(async () => {
			this.deviceEquiments = null;
			await this.getDeviceEquipment();
			this.createDeviceMarkers(this.districtList);
		}, 10000);
	}

	stopLiveupdateDevice() {
		if (this.liveInterval) {
			clearInterval(this.liveInterval);
			this.liveInterval = null;
		}
	}

	renderWindShaft(data, currentTime) {
		Object.keys(data).forEach((v) => {
			this.windShaft.addByData(
				data[v],
				{
					stationCode: v,
					// showEventTime: "2025-07-24 10:10:00",
					scale: [3, 3, 3],
					showEventTime: currentTime,
				},
				this.viewer.threeLayer,
			);
		});
	}

	// 根据时间设置风雨图起始时间，结束时间
	setDateTime(time) {
		this.windShaftBIParams.enddate = time;
		if (time.length < 17) {
			this.windShaftBIParams.enddate = time + ':00';
		}
		this.windShaftBIParams.startdate = addHours(this.windShaftBIParams.enddate, -3);
	}

	// 添加行政区划
	async addDistricTextLayer() {
		if (this.districtTextlayer) {
			this.districtTextlayer.remove();
		}
		this.districtTextlayer = new ftcity.PointLayer('districtText', {
			visible: false,
			// minZoom: 8,
			collision: true,
			altitude: 22010,
			zIndex: 1001,
			geometryEvents: false,
		});
		const data = await fetch('./mcity/geojson/fenqushuju_center.geojson').then((res) => res.json());
		await this.getDeviceEquipment();
		data.features = data.features.filter(v => this.allowCityList.find(a => String(a.code).slice(0, 4) == String(v.properties.adcode).slice(0, 4)));
		const markerList = maptalks.GeoJSON.toGeometry(data);
		markerList.forEach((marker) => {
			marker.options.interactive = false;
			marker.addTo(this.districtTextlayer);
		});
		this.districtTextlayer.setStyle([
			{
				filter: true,
				renderPlugin: {
					dataConfig: {
						type: 'point',
					},
					sceneConfig: {
						collision: true,
						fading: true,
						depthFunc: 'always',
					},
					type: 'icon',
				},
				symbol: {
					textFaceName: 'sans-serif',
					textName: '{name}',
					textFill: '#000000',
					textHorizontalAlignment: 'center',
					textOpacity: 0.8,
					textSize: 12,
				},
			},
		]);
		this.districtTextlayer.config({ altitude: 22010 });
		this.districtTextlayer.addTo(this.viewer.groupLayer);
		this.districtTextlayer[this.isDistrictVisible ? 'show' : 'hide']();
	}

	// // 添加所有站点平面风羽
	async addWindShaftMarker(data) {
		if (!this.windShaftMarkerlayer) {
			this.windShaftMarkerlayer = new ftcity.PointLayer('windShaftMarker', {
				visible: false,
				altitude: 22010,
				zIndex: 1002,
				geometryEvents: false,
			});
			this.windShaftMarkerlayer.config({ altitude: 22010 });
			this.windShaftMarkerlayer.addTo(this.viewer.groupLayer);
		} else {
			this.windShaftMarkerlayer.clear();
		}

		// const levels = [
		// 	{ level: 0, max: 0.2, desc: '无风' },
		// 	{ level: 1, max: 1.5, desc: '软风' },
		// 	{ level: 2, max: 3.3, desc: '轻风' },
		// 	{ level: 3, max: 5.4, desc: '微风' },
		// 	{ level: 4, max: 7.9, desc: '和风' },
		// 	{ level: 5, max: 10.7, desc: '清风' },
		// 	{ level: 6, max: 13.8, desc: '强风' },
		// 	{ level: 7, max: 17.1, desc: '疾风' },
		// 	{ level: 8, max: 20.7, desc: '大风' },
		// 	{ level: 9, max: 24.4, desc: '烈风' },
		// 	{ level: 10, max: 28.4, desc: '狂风' },
		// 	{ level: 11, max: 32.6, desc: '暴风' },
		// 	{ level: 12, max: Infinity, desc: '飓风' },
		// ];

		const levels = [
			{ level: 0, max: 0.2, desc: '无风' },
			{ level: 1, max: 2, desc: '软风' },
			{ level: 2, max: 4, desc: '轻风' },
			{ level: 3, max: 6, desc: '微风' },
			{ level: 4, max: 8, desc: '和风' },
			{ level: 5, max: 10, desc: '清风' },
			{ level: 6, max: 12, desc: '强风' },
			{ level: 7, max: 14, desc: '疾风' },
			{ level: 8, max: 16, desc: '大风' },
			{ level: 9, max: 18, desc: '烈风' },
			{ level: 10, max: 20, desc: '狂风' },
			{ level: 11, max: 22, desc: '暴风' },
			{ level: 12, max: Infinity, desc: '飓风' },
		];

		data.forEach((item) => {
			console.log(`设备号：${item.stationNum},风速：${item.windSpeed},风向：${item.windDirection}`);

			const { level } = levels.find((l) => item.windSpeed <= l.max);
			const point = new maptalks.Marker([item.longitude, item.latitude], {
				symbol: {
					markerFile: `./data/wind/sourse/${level}.png`,
					markerWidth: 28,
					markerHeight: 40,
					markerRotation: -item.windDirection,
					markerRotationAlignment: 'map',
				},
			}).addTo(this.windShaftMarkerlayer);
		});
	}

	// 进入专题初始化
	enter(timeline, height) {
		this.toggleDistrictText(this.isDistrictVisible);
		this.toggleRealMap(this.realMapVisible);
		this.setBIParams(timeline, height);
	}

	toggleRealMap(isBool) {
		this.realMapVisible = isBool;
		// 行政区线
		const district1 = isBool ? 'province' : 'city';
		this.toggleDistrict(district1);
		window.mapService.modelService.toggleHebeiPlane(!isBool);
		if(this.windShaftMarkerlayer){
			this.windShaftMarkerlayer[isBool ? 'hide' : 'show']();
		}
	}

	// 装备监控-时间轴事件
	timeLineEvent(action, timeLine, slideHeight) {
		switch (action) {
			case '时间初始化':
				this.setBIParams(timeLine, slideHeight);
				this.prewindplane = null;
				break;
			case '时间更新':
			case '播放':
				this.setBIParams(timeLine, slideHeight);
				this.updateByBITime();
				break;
			case '日期改变':
			case '高度更新':
				this.setBIParams(timeLine, slideHeight);
				this.windShaftData = null;
				this.alertList = null;
				this.slidingPlayer.clear();
				this.setProviceNewMethod(this.districtList, true, false);
				break;
			default:
				break;
		}
		if(action !== '时间初始化') {
			this.addStationWindBarb();
		}
	}

	// 暂停播放
	pauseTimeLine() {
		const a = document.getElementById(1550689);
		if (!a) return;
		const b = a.querySelector('.control-buttons')?.childNodes[0];
		if (!b) return;
		if (
			!(b.style.background.indexOf('5a236d81-') > -1) ||
			b.style.background.indexOf('9bf58f0d-8f47-4941') > -1
		)
			return;
		b.click();
	}

	setBIParams(params, height) {
		this.windShaftBIParams.showEventTime = params.currentTime;
		this.windShaftBIParams.showMarkerTime = params.currentTime;
		this.windShaftBIParams.selectedDate = params.selectedDate;
		if (height !== undefined) this.windShaftBIParams.maxheight = height;
	}

	// 根据时间更新
	updateByBITime() {
		if (!this.windShaft) {
			this.addAllWindShaft();
		};
		this.windShaftData = null;
		this.removeWindShaft();

		const deviceList = this.getDeviceListByList(this.districtList);
		this.slidingPlayer.updateTime(this.windShaftBIParams.showEventTime, deviceList);
	}

	getDeviceList(cityName) {
		if(!this.deviceEquiments) return [];
		const deviceList = this.deviceEquiments.filter((v) => v.city === cityName || v.province === cityName || v.district === cityName);
		return deviceList;
	}

	// 添加激光雷达
	addRadarModel(marker) {
		if (!this.radarList) {
			this.radarList = [];
		}
		if (!this.radarMaterial) {
			this.radarMaterial = new THREE.ShaderMaterial({
				uniforms: {
					iTime: { value: 0 },
					iResolution: { value: new THREE.Vector2() },
				},
				vertexShader: `
				varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}
				`,
				fragmentShader: `
					uniform float iTime;
					varying vec2 vUv;

					float pi = 3.14159265;
					float oneDegreeInRadian = 0.01745329251;
					vec3 hue = vec3(0., .4, 0.);
					float progress = 0.15;

					float lineSegDist( vec2 uv, vec2 ba ) {
						vec2 pa = uv - ba;
						ba = -ba;
						return length( pa - ba*clamp( dot(pa,ba)/dot(ba,ba), 0.0, 1.0 ) );
					}

							float addRadii2(vec2 uv) {
								float theta = atan(-uv.y, -uv.x) + pi;
								float d = 36.0;
								float alpha = d * oneDegreeInRadian;
								float edge = round(theta/alpha);
								float angle = edge/(360.0/d) * 2.0 * pi;
								vec2 end = vec2(cos(angle), sin(angle));
								float line = lineSegDist(uv, end);
								float r = 1.0-smoothstep(0.002, 0.0025, line);
								return (1. - step(1.2, length(uv))) * r;
							}

							float addCircles(vec2 uv) {
								float diff = length(uv);
								float scale = 8.;
								float func = exp(-abs(sin(scale * pi * diff)));
								return (1. - step(1., diff)) * smoothstep(0.9, 0.99, func);
							}

							float drawCurrentArea(float fragAngle, float angle) {
								float diff = mod(-fragAngle + pi/2., 2. * pi) - angle;
								float edge = (diff) / pi;
								return 1. - smoothstep(0., 0. + 0.001, edge);
							}

							float drawArm(vec2 uv, float angle) {
								angle -= pi/2.;
								vec2 end = vec2(cos(-angle), sin(-angle));
								return 1.0-step(0.010, lineSegDist(uv, end));
							}

							void mainImage( out vec4 fragColor) {
								vec2 uv = vUv - .5;
								progress = clamp(fract(iTime), 0., 1.);
								
								vec3 color = vec3(0.0);
								color += hue * addCircles(uv) * 0.8;
								color += hue * addRadii2(uv) * 0.8;
								
								float fragAngle = atan(-uv.y, -uv.x) + pi;
								float progressAngle = progress * 2. * pi;
								float dist = length(uv);
								float grad = 1.0 - smoothstep(0.0, 1.8, dist);
								color += hue * drawCurrentArea(fragAngle, progressAngle) * grad;
								color += hue * drawArm(uv, progressAngle) * grad;
								
								fragColor = vec4(color, 1.0);
							}
							void main() {
								mainImage(gl_FragColor);
							}
					`,
			});
		}
		const radar = window.mapService.modelService.models.find(
			(v) => v.getObject3d().name === 'radar',
		);

		radar.getObject3d().getObjectByName('pSphere5').visible = false;
		radar.getObject3d().getObjectByName('pSphere3').material.opacity = 0.5;
		radar.getObject3d().getObjectByName('pSphere5').material.color.set(0x71ffa0);
		// radar.getObject3d().getObjectByName('Cable_Hist_04').material.color.set(0xffffff);
		radar.getObject3d().getObjectByName('saomiao').material = this.radarMaterial;
		const model = radar.getObject3d().children[0].clone(true);
		const position = this.viewer.threeLayer.coordinateToVector3(marker._markerCoord);
		model.position.set(position.x, position.y, 340);
		const nm = new NormalMesh(this.viewer, model, {
			name: 'myRadar',
		});
		const key = this.radarVisible ? 'show' : 'hide';
		nm[key]();
		nm.radarMaterial = this.radarMaterial;
		// nm.mixer = new THREE.AnimationMixer(model);
		// nm.animationPlayer = nm.mixer.clipAction(radar.getObject3d().children[0].__animations[0]);
		// nm.animationPlayer.loop = THREE.LoopRepeat;
		// nm.animationPlayer.play();
		if (!this.clock) {
			this.clock = new THREE.Clock();
		}
		const clock = this.clock;
		nm._animation = function () {
			// this.animationPlayer.getMixer().setTime(clock.getElapsedTime());
			if (this.radarMaterial) this.radarMaterial.uniforms.iTime.value = clock.getElapsedTime();
		};
		this.radarList.push(nm);
		this.viewer.threeLayer.addMesh(nm);
	}

	// 隐藏显示激光雷达
	toggleRadar(isBool) {
		this.radarVisible = isBool;
		if (!this.radarList) return;
		const key = isBool ? 'show' : 'hide';
		this.radarList.forEach((v) => {
			v[key]();
		});
	}

	// 清空激光雷达
	removeRadars() {
		if (!this.radarList) return;
		this.radarList.forEach((v) => {
			this.viewer.threeLayer.removeMesh(v);
			v.getObject3d().traverse((v) => {
				if (v.isMesh) {
					v.material.dispose();
					v.geometry.dispose();
				}
			});
		});
		this.radarList = [];
	}

	// 装备监控-清空展示
	removeAll() {
		this.removeMarkers('city');
		this.removeMarkers('cityDevice');
		this.removeWindShaft();
		this.removeRadars();
		this.pauseTimeLine();
		// if (this.tween) {
		// 	this.removeTween();
		// }
	}

	// 显示隐藏行政边界
	toggleDistrict(key) {
		let isVisible = false;
		if (key === '') {
			// 隐藏区级行政边界
			window.funcityMap.layerHandler.toggleLayer({ id: CityLayer['区线'] }, false);
			this.districtTextlayer.hide();
			// 显示行政区边界线
			window.funcityMap.layerHandler.toggleLayer({ id: CityLayer['市线'] }, false);
			return;
		}
		if (key === 'city') {
			isVisible = true;
			// 限制地图俯视和不可翻转
			window.funcityMap.map.setPitch(0);
			window.funcityMap.map.setOptions({ dragPitch: false });
		} else {
			isVisible = false;
			window.funcityMap.map.setOptions({ dragPitch: true });
		}
		// 隐藏区级行政边界
		window.funcityMap.layerHandler.toggleLayer({ id: CityLayer['区线'] }, isVisible);
		// this.districtTextlayer[isVisible ? 'show' : 'hide']();
		if (this.windShaftMarkerlayer) {
			this.windShaftMarkerlayer[isVisible ? 'show' : 'hide']();
		}
		// 显示行政区边界线
		window.funcityMap.layerHandler.toggleLayer({ id: CityLayer['市线'] }, !isVisible);
	}

	setDefaultView() {
		window.modelService.fitExtent();
		// this.viewer.map.flyTo({
		// 	center: [116.91422776, 39.24243312],
		// 	zoom: 7.315309853898825,
		// 	pitch: 0,
		// 	bearing: -6.599999999999227,
		// });
	}

	async setProviceNewMethod(districtList, needsUpdate = true, needToSetDefaultView = true) {
		// 如果在播放，先删掉tween播放，然后恢复进度
		this.pauseTimeLine();
		if (!needsUpdate) {
			this.setDefaultView();
			return;
		}
		this.isLoading = true;
		if (!districtList) {
			districtList = this.districtList;
		}
		this.districtList = districtList;
		
		await this.addDeviceByProvinceNewMethod(this.districtList, needsUpdate, needToSetDefaultView);
		this.isLoading = false;
	}

	async addDeviceByProvinceNewMethod(target, needsUpdate = true, needToSetDefaultView = true) {
		if (!needsUpdate) return;
		if (!this.biSelectEquipment) {
			this.biSelectEquipment = {};
		}
		if (this.deviceMarkers && this.deviceMarkers.length > 0) {
			this.deviceMarkers.forEach((marker) => {
				marker.remove();
			});
		}
		this.removeWindShaft();
		this.removeRadars();
		this.deviceMarkers = [];
		this.selectedMarker = null;
		// 隐藏city点
		this.toggleMarkers('city', false);
		await this.getDeviceEquipment();

		// 主要过滤逻辑
		const points = this.getDeviceListByList(target);
		if (points.length === 0) {
			this.setDefaultView();
			console.log(target, '没有数据');
			return;
		}
		let startTime = new Date(this.windShaftBIParams.showEventTime).getTime();
		// 1分钟更新一次
		let endTime = startTime + this.windShaftBIParams.markerSpeed * 1000 * 60;
		// 添加监控图标、信息框、雷达
		points.forEach((point) => {
			const uiMarker = this.createDeviceMarker(point, startTime, endTime);
			this.deviceMarkers.push(uiMarker);
			uiMarker.addTo(this.map);
			uiMarker[this.radarMarkerVisible ? 'show' : 'hide']();
		});
		this.slidingPlayer.updateTime(this.windShaftBIParams.showEventTime, points);
		if (needToSetDefaultView) {
			if (points.length > 100) {
				this.setDefaultView();
				return;
			}
			if (points.length < 1) return;
			
			this.setDefaultView();
		}
	}

	createDeviceMarkers(target) {
		if (this.deviceMarkers && this.deviceMarkers.length > 0) {
			this.deviceMarkers.forEach((marker) => {
				marker.remove();
			});
		}
		this.deviceMarkers = [];

		// 主要过滤逻辑
		const points = this.getDeviceListByList(target);

		let startTime = new Date(this.windShaftBIParams.showEventTime).getTime();
		// 1分钟更新一次
		let endTime = startTime + this.windShaftBIParams.markerSpeed * 1000 * 60;
		// 添加监控图标、信息框、雷达
		points.forEach((point) => {
			const uiMarker = this.createDeviceMarker(point, startTime, endTime);
			this.deviceMarkers.push(uiMarker);
			uiMarker.addTo(this.map);
			uiMarker[this.radarMarkerVisible ? 'show' : 'hide']();
		});
	}

	calculateExtent(point) {
		if(!window.modelService.polygonGeoList) return;
		let extent = new ftcity.Extent();
		const set = new Set();
		point.forEach((v) => {
			set.add(v.municipalCode);
		});
		if (set.size === 1) {
			this.viewer.map.setView(CityDefaultView[set.values().next().value]);
			return;
		}
		set.forEach((v) => {
			const device = window.modelService.polygonGeoList.find((a) => v == a.properties.adcode);
			if (device) {
				extent = extent.combine(device.getExtent());
			}
		});
		const size = extent.getSize();
		let zoom  = 0.2;
		if (size.width < 1 || size.height < 1) {
			zoom = -0.5;
		}
		this.map.fitExtent(extent, zoom);
	}

	getDeviceListByList(districtList) {
		let deviceList = [];
		districtList.forEach((v) => {
			const device = this.deviceEquiments.filter(a => a.district === v.name);
			if(device) deviceList.push(...device);
		});
		return deviceList;
	}

	// 添加省级图标
	async addProvincePoint() {
		// 如果在播放，先删掉tween播放，然后恢复进度
		this.pauseTimeLine();
		this.proviceMarkers = [];
		const data = await fetch('./mcity/geojson/shiqushuju_center.geojson').then((res) => res.json());
		data.features = data.features.filter(v => this.allowCityList.find(a => a.code == v.properties.adcode));
		const points = ftcity.GeoJSON.toGeometry(data);

		await this.getDeviceEquipment();
		this.biSelectEquipment = this.deviceEquiments.find(v => v.stationCode === window.selectedStationCode);
		if (!this.biSelectEquipment) {
			this.biSelectEquipment = {};
		}
		this.biStationCode = window.selectedStationCode;
		// const rows = []
		points.forEach((point) => {
			let uiMarker = new ftcity.ui.UIMarker(
				[point._coordinates.x, point._coordinates.y, markerAltitude],
				{
					content: `
            <div style="cursor:pointer; display: flex; align-items: center; white-space: nowrap; color: white; cursor: pointer; padding: 2px 4px; 
			font-size: 14px; background: url(./mcity/image/city/${this.biSelectEquipment && point.properties.adcode == this.biSelectEquipment.municipalCode ? 'cityBgSelect.png' : 'cityBg.png'})"> 
                <image style="width: 20px; height: 22px;margin-right: 2px;" src="./mcity/image/city/cityIcon.png" />
                <div>${point.getProperties().name}</div>
            </div>
          `,
					verticalAlignment: 'top',
					horizontalAlignment: 'right',
					collision: false,
					collisionFadeIn: false,
				},
			);
			uiMarker.city = point.getProperties().name;
			// uiMarker.on('click', (e) => {
			// 	console.log(e);
			// });
			this.proviceMarkers.push(uiMarker);
			uiMarker.addTo(this.map);
			uiMarker[this.isDistrictVisible ? 'show' : 'hide']();
		});

		// // await this.getAlertList();
		// this.addAllProvinceDevice();
		this.addAllWindShaft();
		this.setProviceNewMethod(this.districtList);
		this.addStationWindBarb();
	}

	toggleDistrictText(isBool) {
		this.isDistrictVisible = isBool;
		this.districtTextlayer[this.isDistrictVisible ? 'show' : 'hide']();
		this.proviceMarkers.forEach((marker) => {
			marker[isBool ? 'show' : 'hide']();
		});
	}

	// 添加全省风羽
	async addAllWindShaft() {
		if (!this.windShaft) {
			this.windShaft = new WindShaftManage({
				layer: this.viewer.threeLayer,
			});
			this.windShaft.getObject3d().position.z = 220;
			this.viewer.threeLayer.addMesh(this.windShaft);
		}
		this.toggleWindShaft(this.windShaftVisible);
		// this.slidingPlayer.updateTime(this.windShaftBIParams.showEventTime);
	}

	//  添加站点平面风羽
	async addStationWindBarb() {
		const data = await this.getStationWindShaftList();
		this.addWindShaftMarker(data);
	}

	// 添加全省设备图标/雷达/风雨
	addAllProvinceDevice() {
		let startTime = new Date(this.windShaftBIParams.showEventTime).getTime();
		// 1分钟更新一次
		let endTime = startTime + this.windShaftBIParams.markerSpeed * 1000 * 60;
		this.deviceEquiments.forEach((point) => {
			const uiMarker = this.createDeviceMarker(point, startTime, endTime);
			this.deviceMarkers.push(uiMarker);
			uiMarker.addTo(this.map);
			uiMarker[this.radarMarkerVisible ? 'show' : 'hide']();
		});
	}

	// 获取设备列表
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
			let citySet = new Set();
			
			window.allowedStationCodes.forEach((v) => {
				const device = rows.find(a => a.stationCode === v)
				if (device) {
					this.deviceEquiments.push(device);
					if (!citySet.has(device.city)) {
						// this.allowCityList.push({
						// 	name: device.city,
						// 	code: device.municipalCode,
						// });
						citySet.add(device.city);
					}
				}
			});
			
			
			// const num = this.deviceEquiments.filter((v) => v.deviceStatus === '4');
			// document.getElementById(1423933).querySelector('.ft-count-up').innerHTML = num.length;
		}
		return this.deviceEquiments;
	}

	// 获取设备告警列表
	async getAlertList() {
		// if (this.alertList) return;
		if (this.alertList && this.currentAlertRequestTime == this.windShaftBIParams.showEventTime) return;
		const { data } = await get('/system/windAlert/alertList', {
			params: {
				startHeight: 0,
				endHeight: this.windShaftBIParams.maxheight,
				alertType: 'device',
				startDate: this.windShaftBIParams.showEventTime,
				endDate: this.windShaftBIParams.showEventTime,
			},
		});
		this.currentAlertRequestTime = this.windShaftBIParams.showEventTime;
		this.alertList = data || [];
	}

	async getStationWindShaftList() {
		if(this.windShaftBIParams.showEventTime.length < 18){
			this.windShaftBIParams.showEventTime = this.slidingPlayer.formatTime(new Date(this.windShaftBIParams.showEventTime));
		}
		if(this.windShaftBIParams.showEventTime.length < 18){
			this.windShaftBIParams.showEventTime = this.slidingPlayer.formatTime(new Date(this.windShaftBIParams.showEventTime));
		}
		const params = {
			startDate: this.windShaftBIParams.showEventTime,
			endDate: this.windShaftBIParams.showEventTime,
			hight: this.windShaftBIParams.maxheight,
		};

		let { data } = await get('/system/deviceData/mapFeatherData', { params: params });
		if (!data || !data.length) {
			const  isBool = new Date(this.windShaftBIParams.selectedDate[1]).getTime() - new Date(this.windShaftBIParams.showEventTime).getTime() > 20 * 60 * 1000;
			if (isBool) return data;
			if (this.prewindplane) return this.prewindplane;
			let time = new Date(this.windShaftBIParams.selectedDate ? this.windShaftBIParams.selectedDate[1] : this.windShaftBIParams.showEventTime).getTime() - 20 * 60 * 1000;
			time = this.slidingPlayer.formatTime(new Date(time));
			params.startDate = time;
			params.endDate = time;
			console.log('params-------------', time);
			const d = await get('/system/deviceData/mapFeatherData', { params: params });
			this.prewindplane = d.data;
			data = d.data;
		}
		return data;
	}

	_initEvents() {
		// 鼠标事件
		if (!this.infoWindowclickEvent) {
			this.infoWindowclickEvent = (e) => {
				this.infoMarker?.hide();
			};
		}
		if (!this.checkDetailEvent) {
			this.checkDetailEvent = (e) => {
				const id = e.target.getAttribute('data-id');
				const marker = this.deviceMarkers.find((marker) => {
					return marker.userData && marker.userData.stationCode == id;
				});
				this.infoMarker?.hide();
				console.log('传递事件---', id);
				// TODO:传递事件给BI
				this.emitter.emit('deviceId', marker.userData.id);
			};
		}
		if (!this.checkAlertDetailEvent) {
			this.checkAlertDetailEvent = async (e) => {
				const id = e.target.getAttribute('data-id');
				const data = await this.getAlertInfo(id);
				const content1 = e.target.parentElement.parentElement.parentElement.querySelector('.deviceContent');
				const content2 = e.target.parentElement.parentElement.parentElement.querySelector('.deviceAlertContent');
				const detailBtn = e.target.parentElement.parentElement.parentElement.querySelector('.closeIconCtn');
				const alertBtn = e.target.parentElement.parentElement.parentElement.querySelector('.alertCloseBtn');
				this.infoMarker.__uiDOM.querySelector('.deviceInfoCtn').style.height = '400px';
				content1.style.display = 'none';
				content2.style.display = 'block';
				detailBtn.style.display = 'none';
				alertBtn.style.display = 'block';
				content2.innerHTML = `
					<div class="grid-table" role="list">
						<div class="row head" role="row">
							<div class="cell">时间</div>
							<div class="cell">告警信息</div>
						</div>
						${
							data &&
							data.map((v) => {
								return `
									<div class="row data" role="row">
										<div class="cell time">${v.eventTime}</div>
										<div class="cell message">${v.description}</div>
									</div>
								`;
							}).join('') || `<div class="row data" role="row" style="justify-content: center;">无告警信息</div>`
						}
					</div>
				`;
			}
		}

		if (!this.closeAlertDetailEvent) {
			this.closeAlertDetailEvent = (e) => {
				const content1 = e.target.parentElement.parentElement.parentElement.querySelector('.deviceContent');
				const content2 = e.target.parentElement.parentElement.parentElement.querySelector('.deviceAlertContent');
				const detailBtn = e.target.parentElement.parentElement.parentElement.querySelector('.closeIconCtn');
				const alertBtn = e.target.parentElement.parentElement.parentElement.querySelector('.alertCloseBtn');
				this.infoMarker.__uiDOM.querySelector('.deviceInfoCtn').style.height = '263.2px';
				content1.style.display = 'flex';
				content2.style.display = 'none';
				detailBtn.style.display = 'flex';
				alertBtn.style.display = 'none';
			}
		}
	}

	async getAlertInfo(stationCode) {
		const { data } = await get('/system/windAlert/getLatestWindDeviceAlerts', {
			params: {
				stationNum: stationCode,
			},
		})
		return data;
	}

	// 创建设备图标
	createDeviceMarker(point) {
		
		if (!point.deviceStatus) {
			point.deviceAlertStatus = '运行';
		} else {
			point.deviceAlertStatus = DeviceAlertParams[point.deviceStatus];
		}
		if (!this.biSelectEquipment) {
			this.biSelectEquipment = {};
		}
		const isAlert = ['故障'].includes(point.deviceAlertStatus);
		const uiMarker = new ftcity.ui.UIMarker(
			[parseFloat(point.longitude), parseFloat(point.latitude), markerAltitude - 5000],
			{
				content: `
          <div
             class="deviceCtn ${!isAlert ? 'deviceMarker' : 'deviceMarkerAlert'}"
             style="${point.stationCode === this.biSelectEquipment.stationCode ? `background: url(./mcity/image/city/${!isAlert ? 'citySelect.png' : 'deviceAlertSelect.png'}) no-repeat center/contain;` : ''}"
            >
              <div class="cityText">${point.stationShortName}</div>
          </div>
        `,
				verticalAlignment: 'top',
				// horizontalAlignment: 'right',
				collision: false,
				collisionFadeIn: false,
			},
		);
		uiMarker.userData = point;
		uiMarker.isAlert = isAlert;

		this.addRadarModel(uiMarker);
		// 选中城市需要高亮
		if (point.stationCode === this.biSelectEquipment.stationCode) {
			this.selectedMarker = uiMarker;
		}
		
		uiMarker.on('click', (e) => {
			if (this.biStationCode !== e.target.userData.stationCode) {
				this.emitter.emit('stationCode', e.target.userData.stationCode);
				this.biStationCode = e.target.userData.stationCode;
			}
			this.biSelectEquipment = e.target.userData;
			// 如果之前有选中的图标，恢复其样式
			if (this.selectedMarker && this.selectedMarker !== e.target) {
				const prevEl = this.selectedMarker.getDOM().querySelector('.deviceCtn');
				if (prevEl) {
					prevEl.style = '';
				}
			}
			// 设置当前点击的图标为选中状态
			const el = e.target.getDOM().querySelector('.deviceCtn');
			if (el) {
				el.style = `background: url(./mcity/image/city/${!e.target.isAlert ? 'citySelect.png' : 'deviceAlertSelect.png'}) no-repeat center/contain;`;
			}
			this.selectedMarker = e.target;

			this.createInfoMarker(e.target);

			setTimeout(() => {
				if (!this.infoMarker?.__uiDOM) return;
				const iw = this.infoMarker?.__uiDOM.querySelector('.closeIcon');
				iw.removeEventListener('click', this.infoWindowclickEvent);
				iw.addEventListener('click', this.infoWindowclickEvent);

				const checkDetail = this.infoMarker?.__uiDOM.querySelector('.checkDetail');
				checkDetail.removeEventListener('click', this.checkDetailEvent);
				checkDetail.addEventListener('click', this.checkDetailEvent);

				const alertButton = this.infoMarker?.__uiDOM.querySelector('.deviceStatus');
				alertButton.removeEventListener('click', this.checkAlertDetailEvent);
				alertButton.addEventListener('click', this.checkAlertDetailEvent);

				const alertCloseButton = this.infoMarker?.__uiDOM.querySelector('.alertCloseBtn');
				alertCloseButton.removeEventListener('click', this.closeAlertDetailEvent);
				alertCloseButton.addEventListener('click', this.closeAlertDetailEvent);
			});
		});
		return uiMarker;
	}

	createInfoMarker(point) {
		this.infoMarker && this.infoMarker.remove();
		this.infoMarker = null;
		// 添加信息框
		this.infoMarker = new ftcity.ui.InfoWindow({
			single: false,
			width: 183,
			height: 105,
			custom: true,
			autoOpenOn: null,
			autoCloseOn: null,
			content: this.getInfoWindowContent(point.userData, point.isAlert),
		});
		this.infoMarker.addTo(this.map);
		this.infoMarker.show(this.map.getCenter());
	}

	// 装备监控-更新设备状态（图标、信息更新）
	async updateCityDevice(_startTime) {
		// if (this.city == '京津冀') return;
		// await this.getAlertList();
		let startTime = new Date(_startTime).getTime();
		// 1分钟更新一次
		let endTime = startTime + 1000 * 60 * this.windShaftBIParams.markerSpeed;
		this.deviceMarkers.forEach((marker) => {
			// 跳过信息框
			if (!marker.infoWindow) return;
			const point = marker.userData;
			// 查询当前显示时间是否有告警
			const alertData = this.alertList
				.filter((v) => v.stationNum === point.stationCode)
				.filter((v) => {
					const t = new Date(v.eventTime).getTime();
					return t >= startTime && t < endTime;
				});
			let status = '';
			let alertInfo = null;
			if (alertData.length === 0) {
				status = '运行';
			} else {
				// 有告警找到最严重的等级
				alertInfo = alertData.reduce(
					(pre, cur) => {
						return cur.alertLevel > pre.alertLevel ? cur : pre;
					},
					{ alertLevel: -1 },
				);

				status = DeviceAlertParams[alertInfo.alertLevel];
			}
			const isAlert = ['故障'].includes(status); // status == '故障';
			marker.isAlert = isAlert;
			if (point.deviceAlertStatus !== status) {
				// 更换背景
				const el = marker.getDOM().querySelector('.deviceCtn');
				if (!el) return;
				el.className = `deviceCtn ${!isAlert ? 'deviceMarker' : 'deviceMarkerAlert'}`;
				if (
					this.selectedMarker &&
					this.selectedMarker.userData.stationCode == marker.userData.stationCode
				) {
					el.style.background = `url(./mcity/image/city/${!marker.isAlert ? 'citySelect.png' : 'deviceAlertSelect.png'}) no-repeat center/contain;`;
				}
			}
		});
	}

	getInfoWindowContent(point, isAlert, alertInfo) {
		return `
          <div class="${isAlert ? 'deviceInfoNoAlert' : 'deviceInfoAlert'} deviceInfoCtn" ${isAlert ? 'style="height: 263.2px;"' : ''}>
              <div class="deviceTitle">
                <div style="padding: 7px;">
                  <span data-id="${point.stationCode}" class="deviceStatus" style="background: ${
										isAlert ? '#FF0000' : '#00d372'
									}">${point.deviceAlertStatus || '运行'}</span>
                  <span>${point.stationName}</span>
                </div>
				<div class="closeIconCtn" style="display: flex; align-items: center;">
				    <span style="cursor: pointer; margin: 0 12px;" class="blueText checkDetail" data-id="${point.stationCode}">查看详情</span>
                	<image data-id="${point.stationName}" class="closeIcon" style="cursor: pointer; width: 20px; height: 20px;" src="./mcity/image/city/close.svg" />
				</div>
				<div style="display: none;" data-id="${point.stationName}" class="alertCloseBtn">关闭</div>
              </div>
              <div class="deviceContent">
			    <div class="deviceImg"> </div>
                <div>
                  <div class="line">设备编号:<span>${point.stationCode}</span></div>
                  <div class="line">序列号:<span>${point.id || 'WINDLIDAR-AB0871'}</span></div>
                  <div class="line">高度获取率:<span class="blueText">95%</span></div>
                  <div class="line">数据获取率:<span class="blueText">100%</span></div>
				  ${isAlert && alertInfo ? `<div class="line">告警信息:<span class="blueText" style="color: #FF0000">${alertInfo.description || ''}</span></div>` : ''}
                  <div class="line">坐标:<span class="blueText">E${Number(point.longitude).toFixed(
										4,
									)}°</span>
                    <span class="blueText">W${Number(point.latitude).toFixed(4)}°</span>
                    <span class="blueText">${Number(point.altitude).toFixed(2)}m</span>
                  </div>
                </div>
              </div>
			  <div class="deviceAlertContent">
					
				</div>
          </div>
        `;
	}

	// 清除风羽
	removeWindShaft() {
		if (this.windShaft) {
			// this.windShaft.remove();
			this.windShaft.clear();
			// this.windShaft = null;
		}
		if (this.windShaftMarkerlayer) {
			// this.windShaft.remove();
			this.windShaftMarkerlayer.clear();
			// this.windShaft = null;
		}
	}

	// 隐藏或显示图标
	toggleMarkers(key, isBool) {
		const method = isBool ? 'show' : 'hide';
		switch (key) {
			case 'city':
				this.proviceMarkers.forEach((marker) => {
					marker[method]();
				});
				break;
			case 'cityDevice':
				this.deviceMarkers.forEach((marker) => {
					marker[method]();
				});
				this.infoMarker?.hide();	
				break;
			default:
				break;
		}
	}

	// 根据key删除图标
	removeMarkers(key) {
		const method = 'remove';
		switch (key) {
			case 'city':
				this.proviceMarkers.forEach((marker) => {
					marker['hide']();
				});
				// this.proviceMarkers = [];
				break;
			case 'cityDevice':
				this.deviceMarkers.forEach((marker) => {
					marker[method]();
				});
				this.infoMarker?.remove();
				this.deviceMarkers = [];
				break;
			default:
				break;
		}
	}

	// 切换风雨显示隐藏
	toggleWindShaft(isBool) {
		this.windShaftVisible = isBool;
		if (this.windShaft) {
			this.windShaft[isBool ? 'show' : 'hide']();
		}
	}

	// 装备监控-点击高度更新
	async updateWindShaft(value, needsUpdate = true, needToSetDefaultView = true) {
		if (this.isLoading) return;
		if (this.windShaftBIParams.maxheight === value && needsUpdate) return;
		this.isLoading = true;
		this.windShaftBIParams.maxheight = value;
		// this.removeTween();
		this.pauseTimeLine();
		this.removeWindShaft();
		this.slidingPlayer.clear();
		this.addDeviceByProvinceNewMethod(this.districtList, needsUpdate, needToSetDefaultView);
		this.addStationWindBarb();
		this.isLoading = false;
	}

	

	removeTween() {
		if (this.tween) {
			this.tween.stop();
			const tweenIndex = mapService.modelService.tweenList.findIndex(
				(v) => v.cid === 'windShaftTween',
			);
			if (tweenIndex > -1) {
				mapService.modelService.tweenList.splice(tweenIndex, 1);
			}
			this.tween = null;
		}
	}
}

export default PointLayer;
