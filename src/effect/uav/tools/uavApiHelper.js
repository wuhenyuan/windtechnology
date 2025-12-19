import { get, post } from '@src/utils/http';
import { generateUUID } from 'three/src/math/MathUtils.js';

export class UAVApiHelper {
	/**@param {Type.UavMission} mission  */
	static saveMission(mission) {
		let routeName = mission.name ?? '未命名';
		if (routeName == '未命名') {
			routeName += '-' + generateUUID().substring(0, 4);
		}
		return post('/system/route', {
			routeName,
			routeData: JSON.stringify(mission),
		});
	}

	static getRoutreList() {
		return get('/system/route/list');
	}
}
