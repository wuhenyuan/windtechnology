import { Emitter } from 'mitt';

declare global {
	interface GlobalEmitterEvents {
		'menu-changed': { name: string };
		'windFlow-changed': { name: string; isChecked: boolean };
		'timeline-changed': any;
		'2dtime-changed': any;
		'height-changed': { value: number };
		'post-inside-message': any;
		'uav.missionStart': {};
		'uav.missionEnd': {};
		'uav.takeOff': {};
		'uav.land': {};
		'uav.enterWarningArea': {};
		'uav.leaveWarningArea': {};
		'uav.avoid': { position: THREE.Vector3 };
		airLine: {
			value: {
				id: string;
				routeData: string;
			};
		};
	}

	interface Window {
		emitter: Emitter<GlobalEmitterEvents>;
	}

	type Viewer = {
		map: ftcity.Map;
		threeLayer: ftcity.ThreeLayer;
		groupLayer: ftcity.Layer;
		document: HTMLDivElement;
		baseUrl: string;
	};
}
