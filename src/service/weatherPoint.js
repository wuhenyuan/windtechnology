import { get } from '@src/utils/http';

/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-07-22 16:04:27
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-12-12 15:31:28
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
class WeatherPoint {
	constructor(viewer) {
		this.viewer = viewer;
		this.map = viewer.map;
		this.weatherMarkers = [];
		this.weatherParams = JSON.parse(JSON.stringify(WeatherParams));
		this.createInfoWindow();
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

	getInfoWindowContent(point, isAlert) {
		return `
          <div class="weatherInfo" ${isAlert ? 'style="height: 263.2px; top: -377px;"' : ''}>
              <div class="title">
                <div>
                  ${point['站点名称']}
                </div>
                <image data-id="${point['站点编号']}" class="closeIcon" style="cursor: pointer; width: 20px; height: 20px;" src="./mcity/image/city/close.svg" />
              </div>
              <div class="content">
                <div style="display: grid;grid-template-columns: 1fr 1fr; ">
                  <div class="line">站点编号:&nbsp;&nbsp;<span>${point['站点编号']}</span></div>
                  <div class="line">测站级别:&nbsp;&nbsp;<span>${point['测站级别']}</span></div>
                  <div class="line">纬度:&nbsp;&nbsp;<span>${point['纬度']}</span></div>
                  <div class="line">经度:&nbsp;&nbsp;<span>${point['经度']}</span></div>
                  <div class="line">气压:&nbsp;&nbsp;<span>${point['气压']}</span></div>
                  <div class="line">温度/气温:&nbsp;&nbsp;<span>${point['温度/气温']}</span></div>
                  <div class="line">1分钟平均风向:&nbsp;&nbsp;<span>${point['1分钟平均风向']}</span></div>
                  <div class="line">1分钟平均风速:&nbsp;&nbsp;<span>${point['1分钟平均风速']}</span></div>
                  <div class="line">2分钟平均风向:&nbsp;&nbsp;<span>${point['2分钟平均风向']}</span></div>
                  <div class="line">2分钟平均风速:&nbsp;&nbsp;<span>${point['2分钟平均风速']}</span></div>
                  <div class="line">10分钟平均风向:&nbsp;&nbsp;<span>${point['10分钟平均风向']}</span></div>
                  <div class="line">10分钟平均风速:&nbsp;&nbsp;<span>${point['10分钟平均风速']}</span></div>
                  <div class="line">地面温度:&nbsp;&nbsp;<span>${point['地面温度']}</span></div>
                  <div class="line">1分钟平均水平能见度:&nbsp;&nbsp;<span>${point['1分钟平均水平能见度']}</span></div>
                  <div class="line">过去1小时降水量:&nbsp;&nbsp;<span>${point['过去1小时降水量']}</span></div>
                  <div class="line">小时降水量质控码:&nbsp;&nbsp;<span>${point['小时降水量质控码']}</span></div>
                </div>
              </div>
          </div>
        `;
	}

	async add() {
		if (!this.dataSource || !this.weatherInfos) {
			const { rows } = await get('/system/multiSourceDevice/list');
			this.dataSource = rows;
			let str = '';
			this.dataSource.forEach((item) => {
				str += `${item.id},`;
			});
			str = str.slice(0, -1);
			const { data } = await get('/system/deviceDataProxy/getMultiSourceData', {
				params: { stationIdList: str, times: this.weatherParams.showEventTime },
			});
			this.weatherInfos = data.weatherDataMap;
		}
		this.dataSource.forEach((item) => {
			const weatherInfo = this.weatherInfos.find((info) => info['站点编号'] === item.stationCode);
			if (weatherInfo && item.latitude && item.longitude) {
				this.addWeatherPoint(item, weatherInfo, false);
			}
		});
		// this.viewer.map.flyTo({
		// 	center: [116.91422776, 39.24243312],
		// 	zoom: 7.315309853898825,
		// 	pitch: 0,
		// 	bearing: -6.599999999999227,
		// });
		window.modelService.fitExtent();
		console.log(this.dataSource, this.weatherInfos);
	}

	addWeatherPoint(p, point, isAlert) {
		const uiMarker = new ftcity.ui.UIMarker(
			[parseFloat(p.longitude), parseFloat(p.latitude), markerAltitude],
			{
				content: `
                    <div
                        class="deviceCtn weatherPoint"
                        >
                        <div class="cityText" style="padding-top: 3px;font-size: 14px;">${point['站点名称']}</div>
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
		uiMarker.on('click', (e) => {
			this.infoMarker.show(this.map.getCenter());
			setTimeout(() => {
				const iw = this.infoMarker.__uiDOM.querySelector('.closeIcon');
				iw.removeEventListener('click', this.infoWindowclickEvent);
				iw.addEventListener('click', this.infoWindowclickEvent);
			});
		});
		this.weatherMarkers.push(uiMarker);
		this.infoMarker.setContent(this.getInfoWindowContent(point, false));
		uiMarker.addTo(this.map);
	}

	removeAll() {
		this.weatherMarkers.forEach((item) => {
			item.remove();
		});
		if (this.infoMarker) {
			this.infoMarker.hide();
		}
		this.weatherMarkers = [];
	}
}

export default WeatherPoint;
