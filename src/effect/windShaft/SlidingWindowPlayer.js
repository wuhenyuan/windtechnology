/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-08-07 14:14:21
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-12-06 16:08:18
 * @FilePath: \windtechnology\src\effect\windShaft\SlidingWindowPlayer.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import { get } from '@src/utils/http';

class SlidingWindowPlayer {
	/**
	 * @param {function(string): Promise<any>} fetchDataFn - 接收时间字符串，返回Promise
	 * @param {number} windowSize - 滑动窗口的时间范围（单位：秒/分钟/小时/天等，你自己决定如何计算）
	 * @param {function(any, string): void} onRender - 渲染回调，参数是数据和当前时间字符串
	 */
	constructor(windShaftBIParams, windowSize, onRender) {
		this.windowSize = windowSize;
		this.onRender = onRender;
		this.windShaftBIParams = windShaftBIParams;
		this.cache = new Map(); // timeString → data
	}

	/**
	 * 由外部时间轴调用，传入当前时间字符串
	 * @param {string} currentTimeStr
	 */
	async updateTime(currentTimeStr, city) {
		this.currentTimeStr = currentTimeStr;

		const fn = (currentTime, cityList, data) => {
			if (!data) return;
			if (cityList) {
				cityList.forEach((v) => {
					if (!data[v.stationCode]) return;
					this.onRender({ [v.stationCode]: data[v.stationCode] }, currentTime);
				});
			} else {
				this.onRender(data, currentTime);
			}
		};
		await this.prefetchAround(currentTimeStr, city, fn);

		const cacheData = this.cache.get(currentTimeStr);
		if (cacheData && Object.keys(cacheData).length > 0) {
            fn(currentTimeStr, city, cacheData);
		} else {
			// 如果没有数据，就拿选择时间的前10分钟的数据
			let time = new Date(this.windShaftBIParams.selectedDate ? this.windShaftBIParams.selectedDate[1] : this.windShaftBIParams.showEventTime).getTime() - 20 * 60 * 1000;
			time = this.formatTime(new Date(time));
			await this.prefetchAround(time, city, fn);
			fn(time, city, this.cache.get(time));
			console.log(`[Info] 时间${currentTimeStr}的数据未到，使用上一帧或空数据。`);
		}

		// this.cleanupCache();
	}

	async prefetchAround(currentTimeStr, city, fn) {
		const centerTime = new Date(currentTimeStr);

		for (let offset = 0; offset < this.windowSize; offset++) {
			const time = new Date(centerTime);
			time.setMinutes(time.getMinutes() + offset); // 以天为单位滑动，你也可以改成 setHours/setMinutes
			const timeStr = this.formatTime(time);

			if (!this.cache.has(timeStr)) {
				let data;
				try {
					data = await this.getWindShaftList(timeStr, timeStr);
				} catch (error) {
					console.warn(error);
				}
				this.cache.set(timeStr, data);
				// if (!data) continue;
				// // 如果到达时正好是当前时间，立即渲染
				// if (timeStr === this.currentTimeStr) {
				// 	fn(this.currentTimeStr, city, data);
				// }
			}
		}
	}

	async getWindShaftList(startdate, enddate) {
		const params = {
			stationCodeList: '',
			startDate: startdate,
			endDate: enddate,
			minHeight: this.windShaftBIParams.minheight,
			maxHeight: this.windShaftBIParams.maxheight,
			thinningInterval: 30, //100
		};
		let result = [];
		const { data } = await get('/system/deviceData/thinningListUVWData', { params: params });
		result = data;

		const obj = {};
		for (let i = 0; i < result.length; i++) {
			let key = result[i].stationNum;
			if (!obj[key]) {
				obj[key] = [];
			}
			obj[key].push(result[i]);
		}
		this.windShaftData = obj;
		return obj;
	}

	cleanupCache() {
		const centerTime = new Date(this.currentTimeStr);
		const minTime = new Date(centerTime);
		const maxTime = new Date(centerTime);
		minTime.setMinutes(minTime.getMinutes() - this.windowSize);
		maxTime.setMinutes(maxTime.getMinutes() + this.windowSize);

		for (let key of this.cache.keys()) {
			const keyTime = new Date(key);
			if (keyTime < minTime || keyTime > maxTime) {
				this.cache.delete(key);
			}
		}
	}

	clear() {
		for (let key of this.cache.keys()) {
			this.cache.delete(key);
		}
	}

	formatTime(date) {
		const pad = (n) => n.toString().padStart(2, '0');

		const year = date.getFullYear();
		const month = pad(date.getMonth() + 1); // 月份是0-11
		const day = pad(date.getDate());

		const hours = pad(date.getHours());
		const minutes = pad(date.getMinutes());
		const seconds = pad(date.getSeconds());

		return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
	}
}

export default SlidingWindowPlayer;
