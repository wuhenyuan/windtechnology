/// <reference types="vite/client" />

import { Pane } from 'tweakpane';
import { UavService } from './../service/uavService';
import MapService from '@src/service';

declare global {
	var viewer: Viewer;
	var mapService: MapService;

	namespace Type {
		interface WindMetaInfo {
			bufferdata?: Uint8Array;
			StartLatitude: number; // 起点纬度
			EndLatitude: number;
			NumLatitude: number;
			StartLongitude: number;
			EndLongitude: number;
			NumLongitude: number;
			AltitudeLevels: number;
			SpeedMin: number;
			SpeedMax: number;
			SpeedCap: number;
			PerLayerMaxSpeeds: number[];
			image?: object;
		}

		interface WaringAreaOption {
			latitude: number;
			longitude: number;
			radius: number;
			direction: number;
		}

		interface UavMission {
			name?: string;
			/**经纬度路径 */
			path: THREE.Vector3Like[] | THREE.Vector2Like[];
			avoidPath?: THREE.Vector3Like[] | THREE.Vector2Like[];
			alertAreas?: { coord: THREE.Vector3Like | THREE.Vector2Like; size: [number, number] }[];
			warningStart?: number;
			warningEnd?: number;
			crashTime?: number;
		}

		interface AlertCityRes {
			city: string;
			stationCodeList: string[];
			allCount: number;
			alertLevelCountList: AlertLevelCountList[];
		}

		interface AlertLevelCountList {
			level: number;
			count: number;
		}
	}
}
