import { throttle } from 'lodash';
import { MiniSignal } from 'mini-signals';

const THREE = window.ftcity;

/**
 *
 * 筛选体积纹理中某层的风速大于阈值(threshold)的区域
 * @example
 * ```
 * import {HighWindMask} from './highWindMask.js';
 * const highWindMask = new HighWindMask();
 * highWindMask.windTexture = windTexture;
 * highWindMask.build();
 *
 * highWindMask.texture; // 输出的mask纹理
 * ```
 */
export class HighWindMask {
	on = {
		textureBuild: new MiniSignal(),
	};

	constructor() {
		/**@type {ftcity.Data3DTexture} */
		this._windTexture = null;
		this._texture = new THREE.DataTexture();
		this._texture.needsUpdate = true;
		this.clearTexture();
	}

	get flip() {
		return this._flip;
	}
	set flip(value) {
		this._flip = value;
		this.build();
	}
	_flip = false;

	get threshold() {
		return this._threshold;
	}
	set threshold(value) {
		this._threshold = 1 - value;
		this.build();
	}
	_threshold = 0.5;

	get windTexture() {
		return this._windTexture;
	}
	set windTexture(texture) {
		this._windTexture = texture;
		this.build();
	}

	get texture() {
		return this._texture;
	}

	build = throttle((force) => {
		this._build(force);
	}, 1);

	/**
	 * 构建大风遮罩纹理
	 * @param {boolean} force - 是否强制重新构建，即使存在缓存也重新计算
	 * @returns {void}
	 */
	_build(force = false) {
		if (!this.windTexture) return console.error('HightWindMask: windTexture 未设置');
		if (!force && this._hasCache()) {
			return console.log('有缓存, 不更新');
		}
		const { width, height, depth, data } = this.windTexture.image;

		console.time('大风遮罩计算');
		// 遍历所有深度层，找出每个像素位置的最大风速值
		const sizeXY = width * height;
		let temp = new Uint8Array(sizeXY);
		for (let j = 0; j < depth; j++) {
			const zOffset = j * sizeXY;
			for (let i = 0; i < temp.length; i++) {
				const index3d = zOffset + i;
				const windSpeed = data[index3d * 4 + 3];
				if (windSpeed > temp[i]) {
					temp[i] = windSpeed;
				}
			}
		}

		// 根据阈值和翻转标志处理像素值，生成二值化结果
		const thresholdU8 = this._threshold * 255;
		let a = this.filp ? 0 : 255;
		let b = this.filp ? 255 : 0;

		for (let i = 0; i < sizeXY; i++) {
			temp[i] = temp[i] > thresholdU8 ? a : b;
		}

		console.timeEnd('大风遮罩计算');

		// 如果纹理尺寸不匹配，则重新创建纹理对象
		if (this._texture.width !== width || this._texture.height !== height) {
			this._texture.dispose();
			this._texture = new THREE.DataTexture(null, 1, 1, THREE.RedFormat, THREE.UnsignedByteType);
			this.on.textureBuild.dispatch(this._texture);
		}

		// 更新纹理数据并标记需要更新
		this._texture.image.data = temp;
		this._texture.image.width = width;
		this._texture.image.height = height;
		this._texture.needsUpdate = true;
	}

	/**
	 * 清除并重置纹理为默认状态
	 * 释放当前纹理资源并创建一个新的1x1大小的默认纹理
	 */
	clearTexture() {
		this._texture.dispose();
		this._texture = new THREE.DataTexture(null, 1, 1, THREE.RedFormat, THREE.UnsignedByteType);
		this._cacheKey = null;
	}

	dispose() {
		this._texture?.dispose();
		this.windTexture = null;
	}

	_hasCache() {
		let cacheKey = JSON.stringify({
			width: this.windTexture?.image?.width,
			height: this.windTexture?.image?.height,
			depth: this.windTexture?.image?.depth,
			threshold: this._threshold,
		});

		if (cacheKey !== this._cacheKey) {
			this._cacheKey = cacheKey;
			return false;
		}
		return true;
	}
}
