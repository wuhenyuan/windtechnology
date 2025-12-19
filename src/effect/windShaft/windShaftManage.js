//@ts-check1
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { WindShaftVisual } from './windShaftVisual';
import axios from 'axios';
import { get } from '../../utils/http';
import { ShaftHoverBehavior } from './shaftHoverBehavior';
import { defineDebugScene } from '@src/tools/defineDebugScene';
import example from '../../../public/data/windShaft/example.json';

const THREE = window.ftcity;

// #region 临时变量
const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _rot = new THREE.Quaternion();
const _euler = new THREE.Euler();
// #endregion

/**
 * 风羽杆的管理类, 负责加载风羽杆模型, 和统一管理风羽杆实例. 方便添加, 移除和销毁
 */
export class WindShaftManage extends window.ftcity.BaseObject {
	/** @type {ftcity.ThreeLayer} */
	get layer() {
		return this.options.layer;
	}

	constructor(options) {
		super();
		/**@type {THREE.EventDispatcher<{"onLoad":{}}>} */
		this.events = new ftcity.EventDispatcher();

		this._templateMesh = new THREE.Mesh();
		this._templateLoaded = false;

		const opts = {
			...options,
			heightEnable: true,
		};
		this._initOptions(opts);
		this.options = options;
		this._createGroup();
		this.getObject3d().name = 'windShaft';

		let url = new URL('/data/windShaft/十字风杆.glb', import.meta.url).href;
		new GLTFLoader().load(url, (gltf) => {
			const mesh = /**@type {THREE.Mesh} */ (gltf.scene.children[0]);
			mesh.geometry.rotateX(Math.PI * 0.5);
			mesh.geometry.rotateZ(-Math.PI * 0.5);
			this._templateMesh = mesh;
			this._templateLoaded = true;
			this.events.dispatchEvent({ type: 'onLoad' });
		});

		new ShaftHoverBehavior().use(this);

		window['windShaftManage'] = this;
	}

	/**
	 * @type {WindShaftVisual[]}
	 */
	getWindShaftList() {
		return this.getObject3d().children.filter((v) => v instanceof WindShaftVisual);
	}

	/**
	 * 清理所有风羽
	 */
	clear() {
		this.getWindShaftList().forEach((e) => e.dispose());
		const list = this.getWindShaftList();
		for (let i = list.length - 1; i >= 0; i--) {
			list[i].removeFromParent();
		}
	}

	async addFromUrl(url) {
		const json = (await axios.get(url)).data;
		this.addFromJson(json);
	}

	/**
	 * @parnam {string} code
	 * @param {{
	 * startDate: string,
	 * endDate: string,
	 * minHeight: number,
	 * maxHeight: number} | undefined} options
	 */
	async addFromStationCode(code, options) {
		options = {
			startDate: import.meta.env.VITE_START_DATE,
			endDate: import.meta.env.VITE_END_DATE,
			minHeight: import.meta.env.VITE_MIN_HEIGHT,
			maxHeight: import.meta.env.VITE_MAX_HEIGHT,
			...options,
		};

		const params = {
			stationCodeList: code,
			startDate: options.startDate,
			endDate: options.endDate,
			minHeight: options.minHeight,
			maxHeight: options.maxHeight,
			thinningInterval: 1000,
		};
		const json = await get(
			'/system/deviceData/thinningListUVWData',
			// "/system/deviceData/listUVWData",
			{
				params: params,
			},
		);
		return this.addFromJson(json.data, {
			stationCode: code,
		});
	}

	/**
	 * @param {*} [context]
	 */
	async addFromJson(json, context) {
		/** @type {DataItem[]} */
		await this.waitModelLoad();
		let datas = json['data'];
		console.log(datas);
		if (datas.length === 0) return;
		let visual = new WindShaftVisual(
			datas,
			this._templateMesh,
			this.layer || window.viewer.threeLayer,
		);
		visual.userData = {
			...context,
			...visual.userData,
		};
		this.getObject3d().add(visual);
		return visual;
	}

	async addByGroup(code, options, layer) {
		options = {
			startDate: import.meta.env.VITE_START_DATE,
			endDate: import.meta.env.VITE_END_DATE,
			minHeight: import.meta.env.VITE_MIN_HEIGHT,
			maxHeight: import.meta.env.VITE_MAX_HEIGHT,
			...options,
		};

		const params = {
			stationCodeList: code,
			startDate: options.startDate,
			endDate: options.endDate,
			minHeight: options.minHeight,
			maxHeight: options.maxHeight,
			thinningInterval: 50, //100
		};
		const { data } = await get('/system/deviceData/thinningListUVWData', { params: params });
		// const { data } = await get("/system/deviceData/listUVWData", { params: params });
		if (!data && !data.length === 0) return;
		const groups = {};
		for (let i = 0; i < data.length; i++) {
			if (!groups[data[i].eventTime]) {
				groups[data[i].eventTime] = [];
			}
			groups[data[i].eventTime].push(data[i]);
		}
		console.log(groups, code);
		await this.waitModelLoad();
		const date = new Date(options.showEventTime).getTime();
		let nextDate = new Date(options.showEventTime);
		nextDate.setMinutes(nextDate.getMinutes() + 1);
		nextDate = nextDate.getTime();
		for (const key in groups) {
			const datas = groups[key];
			if (datas.length === 0) continue;
			let visual = new WindShaftVisual(datas, this._templateMesh, layer);
			visual.userData = {
				...visual.userData,
				eventTime: key,
				stationCode: code,
			};
			visual.scale.set(...(options.scale || [1, 1, 2]));
			const keyDate = new Date(key).getTime();
			visual.visible = keyDate >= date && keyDate < nextDate;
			this.getObject3d().add(visual);
		}
	}

	async addByData(data, options, layer) {
		if (!data || !data.length === 0) return;
		const groups = {};
		for (let i = 0; i < data.length; i++) {
			if (!groups[data[i].eventTimeBj]) {
				groups[data[i].eventTimeBj] = [];
			}
			groups[data[i].eventTimeBj].push(data[i]);
		}
		await this.waitModelLoad();
		const date = new Date(options.showEventTime).getTime();
		let nextDate = new Date(options.showEventTime);
		nextDate.setMinutes(nextDate.getMinutes() + 1);
		nextDate = nextDate.getTime();
		for (const key in groups) {
			const datas = groups[key];
			if (datas.length === 0) continue;
			let visual = new WindShaftVisual(datas, this._templateMesh, layer);
			visual.userData = {
				...visual.userData,
				eventTime: key,
				stationCode: options.stationCode,
			};
			visual.scale.set(...(options.scale || [1, 1, 2]));
			const keyDate = new Date(key).getTime();
			visual.visible = keyDate >= date && keyDate < nextDate;
			this.getObject3d().add(visual);
		}
	}

	updateVisibleByTime(t) {
		const date = new Date(t).getTime();
		let nextDate = new Date(t);
		nextDate.setMinutes(nextDate.getMinutes() + 1);
		nextDate = nextDate.getTime();
		const list = this.getWindShaftList();
		list.forEach((v) => {
			const keyDate = new Date(v.userData.eventTime).getTime();
			v.visible = keyDate >= date && keyDate < nextDate;
		});
	}

	async waitModelLoad() {
		if (this._templateLoaded) return;
		return new Promise((resolve) => {
			const handeler = () => {
				resolve(true);
				this.events.removeEventListener('onLoad', handeler);
			};
			this.events.addEventListener('onLoad', handeler);
		});
	}
}

export {};

/**
 * @typedef {{
 *   eventTime: string;
 *   stationNum: string;
 *   height: number;
 *   latitude: number;
 *   longitude: number;
 *   rangeResolution: number;
 *   minMeasureHeight: number;
 *   maxMeasureHeight: number;
 *   snr: number;
 *   windSpeed: number;
 *   windDirection: number;
 *   wcomponent: number;
 *   vcomponent: number;
 *   ucomponent: number;
 * }} DataItem
 */

export default defineDebugScene((viewer) => {
	viewer.map.setCenter({
		x: 114.57625595,
		y: 41.9727459,
	});

	viewer.map.setZoom(10);

	const windShaft = new WindShaftManage({
		layer: viewer.threeLayer,
	});

	viewer.threeLayer.addMesh(windShaft);

	windShaft.addFromJson(example);
});
