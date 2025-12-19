import { get } from '@src/utils/http';

/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-07-22 16:04:27
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-11-04 16:49:24
 * @FilePath: \windtechnology\src\service\weatherPoint.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const WeatherParams = {
	startdate: '2025-05-28 00:00:00', // 2025-04-24 00:00:00
	enddate: '2025-05-28 00:59:00', // 2025-04-24 00:59:00
	showEventTime: '2025-05-28 00:00:00', // 2025-04-24 00:00:00
	markerSpeed: 1, // 1分钟刷新一次marker
};
const markerAltitude = 20000;
class WindProfile {
	constructor(viewer) {
		this.viewer = viewer;
		this.map = viewer.map;
		this.deviceMarkers = [];
		this.infoMarker = null;
		this.weatherParams = JSON.parse(JSON.stringify(WeatherParams));
	}

	createInfoWindow() {
		// 添加信息框
		this.infoMarker = new ftcity.ui.InfoWindow({
			single: false,
			width: 183,
			height: 105,
			custom: true,
			autoOpenOn: null,
			autoCloseOn: null,
			content: '',
		});
		this.infoMarker.addTo(this.map);
		this.infoMarker.hide();
		this.infoWindowclickEvent = (e) => {
			this.infoMarker.hide();
		};
	}

	async add() {
		this.removeAll();
		let rows = [];
		if (!this.deviceEquiments) {
			const fetchData = await get('/system/deviceEquipment/list');
			rows = fetchData.rows;
			const m = {};
			rows.forEach((v) => {
				if (!m[v.city]) {
					m[v.city] = [];
				}
				if (m[v.city].length < 1) {
					m[v.city].push(v);
				}
			});
			let pp = [];
			Object.values(m).forEach((v) => {
				v.forEach((a) => pp.push(a));
			});
			pp = pp.filter((v) => window._allowCityList.find((a) => a.code == v.municipalCode));
			this.deviceEquiments = pp;
		}
		if (!this.infoMarkerclickEvent) {
			this.infoMarkerclickEvent = (e) => {
				this.infoMarker.hide();
			};
		}
		const points = this.deviceEquiments.filter(
			(v) =>
				Number(v.longitude) > 80 &&
				Number(v.latitude) > 10 &&
				Number(v.longitude) < 180 &&
				Number(v.latitude) < 90,
		);
		if (points.length === 0) {
			console.log('没有数据');
			return;
		}
		points.forEach((point) => {
			const uiMarker = new ftcity.ui.UIMarker(
				[parseFloat(point.longitude), parseFloat(point.latitude), markerAltitude],
				{
					content: `
          <div
             class="deviceCtn windProfile"
            >
              <div class="cityText" style="padding-top: 4px;font-size: 14px;">${point.stationShortName}</div>
          </div>
        `,
					verticalAlignment: 'top',
					// horizontalAlignment: 'right',
					collision: false,
					collisionFadeIn: false,
				},
			);
			uiMarker.userData = point;


			uiMarker.on('click', (e) => {
				// e.target.infoWindow.show(e.target._coordinate);
				this.createInfoMarker(e.target);
				setTimeout(() => {
					if (!this.infoMarker?.__uiDOM) return;
					const iw = this.infoMarker?.__uiDOM.querySelector('.closeIcon');
					iw.removeEventListener('click', this.infoMarkerclickEvent);
					iw.addEventListener('click', this.infoMarkerclickEvent);
				});
			});
			this.deviceMarkers.push(uiMarker);
			uiMarker.addTo(this.map);
		});
		// this.viewer.map.flyTo({
		// 		center: [116.91422776, 39.24243312],
		// 		zoom: 7.315309853898825,
		// 		pitch: 0,
		// 		bearing: -6.599999999999227,
		// 	});
		window.modelService.fitExtent();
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

	getInfoWindowContent(point, isAlert, alertInfo) {
		return `
          <div class="${isAlert ? 'deviceInfoNoAlert' : 'deviceInfoAlert'} deviceInfoCtn" ${isAlert ? 'style="height: 263.2px; top: -377px;"' : ''}>
              <div class="deviceTitle">
                <div style="padding: 7px;">
                  <span class="deviceStatus" style="background: ${
										isAlert ? '#FF0000' : '#00d372'
									}">${point.deviceAlertStatus || '运行'}</span>
                  <span>${point.stationName}</span>
                </div>
				<div style="display: flex; align-items: center;">
				    
                	<image data-id="${point.stationName}" class="closeIcon" style="cursor: pointer; width: 20px; height: 20px;" src="./mcity/image/city/close.svg" />
				</div>
              </div>
              <div class="deviceContent">
                <div style="margin-left: 20px;">
                  <div class="line">设备编号:<span>${point.stationCode}</span></div>
                  <div class="line">序列号:<span>${point.id || 'WINDLIDAR-AB0871'}</span></div>
                  <div class="line">高度获取率:<span class="blueText">95%</span></div>
                  <div class="line">数据获取率:<span class="blueText">100%</span></div>
				  ${isAlert && alertInfo ? `<div class="line">告警信息:<span class="blueText" style="color: #FF0000">${alertInfo.description || ''}</span></div>` : ''}
                  <div class="line">坐标:<span class="blueText">E${Number(point.longitude).toFixed(
										0,
									)}°</span>
                    <span class="blueText">W${Number(point.latitude).toFixed(0)}°</span>
                    <span class="blueText">${Number(point.altitude).toFixed(2)}m</span>
                  </div>
                </div>
              </div>
          </div>
        `;
	}

	removeAll() {
		this.deviceMarkers.forEach((item) => {
			item.remove();
		});
		if (this.infoMarker) {
			this.infoMarker.hide();
		}
		this.deviceMarkers = [];
	}
}

export default WindProfile;
