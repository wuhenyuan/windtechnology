/**
 * 风力等级与颜色预设工具
 * @module windLevelColorPreset
 */
import { sampleBilinear } from './sampleBilinear';
import { GradientTexture } from '../effect/windVolume/gradientTexture/gradientTexture';

/**
 * 风力等级对应的风速范围(m/s)
 * @constant {Array<number>} WIND_LEVELS_SPEED
 * @description 从0级到17级的风速阈值数组，单位m/s
 */
export const WIND_LEVELS_SPEED = [
	0.0, // 0级: 无风
	0.3, // 1级: 0.3-1.5
	1.6, // 2级: 1.6-3.3
	3.4, // 3级: 3.4-5.4
	5.5, // 4级: 5.5-7.9
	8.0, // 5级: 8.0-10.7
	10.8, // 6级: 10.8-13.8
	13.9, // 7级: 13.9-17.1
	17.2, // 8级: 17.2-20.7
	20.8, // 9级: 20.8-24.4
	24.5, // 10级: 24.5-28.4
	28.5, // 11级: 28.5-32.6
	32.6, // 12级: 32.6-36.9
	37.0, // 13级: 37.0-41.4
	41.5, // 14级: 41.5-46.1
	46.2, // 15级: 46.2-50.9
	51.0, // 16级: 51.0-56.0
	56.1 // 17级: 56.1及以上
];

/**
 * 风力等级对应的颜色定义
 * @constant {Array<string>} WIND_COLORS
 * @description 从0级到13级的颜色数组，十六进制格式
 */
export const WIND_COLORS = [
	'#ffffff00', // 0级
	'#ffffff00', // 1级
	'#ffffff00', // 2级
	'#ffffff00', // 3级
	'#ffffff00', // 4级
	'#ffffff22', // 5级
	'#01cfff55', // 6级
	'#017dfd', // 7级
	'#011afb', // 8级
	'#fed001', // 9级
	'#fc9002', // 10级
	'#f35d5d', // 11级
	'#fe0000', // 12级
	'#cc0001' // 13级
];

const WIND_SPEED_MIN = 0;
const WIND_SPEED_MAX = 200;
const remapSpeed = (speed) => (speed - WIND_SPEED_MIN) / (WIND_SPEED_MAX - WIND_SPEED_MIN);

/**
 * 风速-颜色渐变纹理
 * @constant {GradientTexture} WIND_COLOR_TEXTURE
 * @description 基于风速等级创建的渐变纹理，用于可视化风速
 */
export const WIND_COLOR_TEXTURE = new GradientTexture([
	[remapSpeed(WIND_LEVELS_SPEED[5]), WIND_COLORS[5]], // 6级以下
	[remapSpeed(WIND_LEVELS_SPEED[6]), WIND_COLORS[6]], // 6级
	[remapSpeed(WIND_LEVELS_SPEED[7]), WIND_COLORS[7]], // 7级
	[remapSpeed(WIND_LEVELS_SPEED[8]), WIND_COLORS[8]], // 8级
	[remapSpeed(WIND_LEVELS_SPEED[9]), WIND_COLORS[9]], // 9级
	[remapSpeed(WIND_LEVELS_SPEED[10]), WIND_COLORS[10]], // 10级
	[remapSpeed(WIND_LEVELS_SPEED[11]), WIND_COLORS[11]], // 11级
	[remapSpeed(WIND_LEVELS_SPEED[12]), WIND_COLORS[12]], // 12级
	[remapSpeed(WIND_LEVELS_SPEED[13]), WIND_COLORS[13]] // 13级
]);

/**
 * 根据风速获取风力等级
 * @param {number} speed - 风速值(m/s)
 * @returns {number} 风力等级(0-17)
 * @example
 * const level = getWindSpeedLevel(10.5); // 返回6
 */
export function getWindSpeedLevel(speed) {
	for (let i = 0; i < WIND_LEVELS_SPEED.length; i++) {
		if (speed <= WIND_LEVELS_SPEED[i]) {
			return i;
		}
	}
	return WIND_LEVELS_SPEED.length - 1;
}

/**
 * 根据风力等级获取颜色
 * @param {number} level - 风力等级(0-13)
 * @returns {THREE.Color} THREE.js颜色对象
 * @throws {Error} 如果等级超出范围
 */
export function getWindColorByLevel(level) {
	return new THREE.Color(WIND_COLORS[level]);
}

/**
 * 根据风速采样颜色
 * @param {number} windSpeed - 风速值(m/s)
 * @returns {THREE.Color} THREE.js颜色对象
 */
export function sampleWindColorBySpeed(windSpeed) {
	return sampleWindColor(remapSpeed(windSpeed));
}

/**
 * 根据归一化值采样颜色
 * @param {number} value - 归一化的风速值(0-1)
 * @returns {THREE.Color} THREE.js颜色对象
 */
export function sampleWindColor(value) {
	const result = sampleBilinear(WIND_COLOR_TEXTURE._context, value, 0);
	return new THREE.Color(result[0] / 255, result[1] / 255, result[2] / 255);
}

const WindColor = [
	'#7C50FF',
	'#AD50FF',
	'#00BBFF',
	'#00FFFF',
	'#D6FF29',
	'#FEFD05',
	'#FED604',
	'#FFC001',
	'#FF7F00',
	'#FC1C00',
	'#A8000C'
];
// const WindColor = ['#00BBFF', '#00D9FF', '#01FFE1', '#01FF91', '#00FF62', '#EEFF00', '#FFF600', '#FFCC00', '#FF8832', '#FF4B4B']
export function _sampleWindColorBySpeed(windSpeed) {
	let level = Math.floor(windSpeed);
	level = level < 0 ? 0 : level;
	level = level > WindColor.length - 1 ? WindColor.length - 1 : level;
	return new THREE.Color(WindColor[level]);
}
