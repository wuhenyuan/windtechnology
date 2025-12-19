/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-08-07 14:14:21
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-08-18 16:34:51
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
	constructor(windShaftBIParams, windowSize, onRender, fetchDataFn) {
		this.windowSize = windowSize;
		this.onRender = onRender;
		this.fetchDataFn = fetchDataFn;
		this.windShaftBIParams = windShaftBIParams;
		this.cache = new Map(); // timeString → data
	}

	/**
	 * 由外部时间轴调用，传入当前时间字符串
	 * @param {string} currentTimeStr
	 */
	updateTime(currentTimeStr) {
		this.currentTimeStr = currentTimeStr;

		this.prefetchAround(currentTimeStr);

		if (this.cache.has(currentTimeStr)) {
			const data = this.cache.get(currentTimeStr);
			this.onRender(data, currentTimeStr);
		} else {
			console.log(`[Info] 时间${currentTimeStr}的数据未到，使用上一帧或空数据。`);
		}

		// this.cleanupCache();
	}

	async prefetchAround(currentTimeStr) {
		const centerTime = new Date(currentTimeStr);

		for (let offset = 0; offset <= this.windowSize; offset++) {
			const time = new Date(centerTime);
			time.setMinutes(time.getMinutes() + offset); // 以天为单位滑动，你也可以改成 setHours/setMinutes
			const timeStr = this.formatTime(time);

			if (!this.cache.has(timeStr)) {
				let data;
				try {
					data = await this.fetchDataFn(timeStr);
				} catch (error) {
					console.warn(error);
				}
				this.cache.set(timeStr, data);
				if (!data) continue;
				// 如果到达时正好是当前时间，立即渲染
				if (timeStr === this.currentTimeStr) {
					this.onRender(data, this.currentTimeStr);
				}
			}
		}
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
