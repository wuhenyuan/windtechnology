import { isoLines, QuadTree } from 'marchingsquares';
import * as THREE from 'three';

export class IsolineSolver {
	constructor() {
		this._cache = {};
	}

	setVolumeData(volumeData, width, height, depth) {
		// 校验输入
		if (!volumeData || volumeData.length !== width * height * depth * 4) {
			console.error(
				`volumeData 长度与尺寸不匹配: 期望 ${width * height * depth * 4}，实际 ${volumeData?.length}`,
			);
			return;
		}

		this._cache = {}; // 数据更新时清空缓存
		this.volumeData = volumeData;
		this.width = width;
		this.height = height;
		this.depth = depth;
	}

	/**
	 * 根据0-1范围的切片位置和等值线数量生成等值线
	 * @param {number} sliceRatio 0-1范围的切片位置
	 * @param {number} count 等值线数量
	 * @returns {any[]} 等值线结果
	 */
	solveIsolines(sliceRatio, count) {
		if (!this.volumeData) {
			console.error('Volume data 未设置，请先调用 setVolumeData()');
			return [];
		}

		const step = 255 / (count + 1);
		const thresholds = [];
		for (let i = 0; i < count; i++) {
			thresholds.push(step * (i + 1));
		}

		const sliceIndex = Math.floor(sliceRatio * (this.depth - 1));
		return this._solveSlice(sliceIndex, thresholds);
	}

	_solveSlice(sliceIndex, thresholds) {
		// 浮点阈值规整，避免缓存 key 因浮点误差失效
		// const cacheKey = `${sliceIndex}_${thresholds.map((v) => v.toFixed(3)).join('_')}`;
		// if (this._cache[cacheKey]) {
		// 	return this._cache[cacheKey];
		// }

		const sliceData = this._extractSliceData(sliceIndex);
		const result = this._solveIsoline(sliceData, thresholds);

		// this._cache[cacheKey] = result;
		return result;
	}

	_extractSliceData(sliceIndex) {
		const { volumeData: image, height, width, depth } = this;
		const sliceIndexClamped = Math.max(0, Math.min(sliceIndex, depth - 1));

		// 常量定义
		const CHANNELS_PER_PIXEL = 4; // RGBA
		const TARGET_CHANNEL_INDEX = 3; // Alpha 通道

		const sliceData = new Array(height);
		let startIndex = sliceIndexClamped * width * height * CHANNELS_PER_PIXEL;

		for (let i = 0; i < height; i++) {
			const rowData = new Array(width);
			for (let j = 0; j < width; j++) {
				rowData[j] = image[startIndex + TARGET_CHANNEL_INDEX];
				startIndex += CHANNELS_PER_PIXEL;
			}
			sliceData[i] = rowData;
		}
		return sliceData;
	}

	_solveIsoline(sliceData, thresholds) {
		const tempData = new QuadTree(sliceData);
		const lines = isoLines(tempData, thresholds, { noFrame: true, linearRing: true }) || [];

		return lines.map((rings, index) => ({
			rings,
			geometryPoints: rings.map((ring) => this._ringToPoints(ring)),
			threshold: thresholds[index],
		}));
	}

	_ringToPoints(ring) {
		return ring.map(([px, py]) => {
			const x = px / this.width - 0.5;
			const y = py / this.height - 0.5;
			return new THREE.Vector3(x, y, 0);
		});
	}
}
