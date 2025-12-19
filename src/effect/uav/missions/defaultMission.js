/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-08-28 11:06:32
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-09-02 17:12:29
 * @FilePath: \windtechnology\src\effect\uav\missions\defaultMission.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import { UAV_AVOID_PATH2, UAV_CRASH_PATH, UAV_TEST_PATH2 } from './uavPathPreset.config';

const TARGET_ANCHOR = {
	x: 114.16645624,
	y: 37.85222696,
	z: 0,
};

function translatePathToAnchor(anchorPoint, originalPath) {
	const { x, y } = getOffset(anchorPoint, originalPath);

	return originalPath.map((point) => ({
		x: point.x + x,
		y: point.y + y,
		z: point.z + 900,
	}));
}

function getOffset(anchorPoint, originalPath) {
	const firstPoint = originalPath[0];
	const x = anchorPoint.x - firstPoint.x;
	const y = anchorPoint.y - firstPoint.y;
	return { x, y };
}

function movePath(path, offset = {}) {
	const target = {
		x: TARGET_ANCHOR.x + offset.x ?? 0,
		y: TARGET_ANCHOR.y + offset.y ?? 0,
	};

	return translatePathToAnchor(target, path);
}

const UAV_TEST_PATH2_AFTER = movePath(UAV_TEST_PATH2, { x: -0.01, y: 0.02 });
const UAV_AVOID_PATH2_AFTER = movePath(UAV_AVOID_PATH2, { x: -0.01, y: 0.02 });

const CRASH_PATH_OFFSET = getOffset(TARGET_ANCHOR, UAV_CRASH_PATH);

export const defaultMission = {
	DEFAULT_MISSION: {
		path: UAV_TEST_PATH2_AFTER,
		avoidPath: UAV_AVOID_PATH2_AFTER,
		// crashTime: 0.1,
		warningStart: 0.3,
		warningEnd: 0.5,
		alertAreas: [
			{
				coord: {
					// x: 114.56913785392054 -0.356,
					// y: 38.04804811625832  -0.209,
					x: UAV_TEST_PATH2_AFTER[2].x,
					y: UAV_TEST_PATH2_AFTER[2].y,
					z: 0,
				},
				size: [2, 2],
			},
		],
	},
	CRASH_MISSION: {
		path: movePath(UAV_CRASH_PATH, { x: 0.02, y: 0.01 }),
		crashTime: 0.2,
		// warningStart: 0.3,
		// warningEnd: 0.5,
		alertAreas: [
			{
				coord: {
					x: 114.53351098787748 + 0.022 + CRASH_PATH_OFFSET.x,
					y: 38.02217713895501 + 0.01 + CRASH_PATH_OFFSET.y,
					z: 0,
				},
				size: [2, 2],
			},
		],
	},
};
