// @ts-check
import { UAVApiHelper } from '@src/effect/uav/tools/uavApiHelper';
import { biMock } from '@src/tools/BI';
import { Pane, TextBladeApi } from 'tweakpane';
import { UavService } from '../src/service/uavService';
import { CityConfig, StyleList } from './data/_CityConfig';
import './style.css';

document.addEventListener('DOMContentLoaded', () => {
	const el = document.createElement('div');
	el.id = 'map';
	document.body.appendChild(el);

	const baseUrl = 'http://10.0.3.243:60034/';
	console.log(baseUrl);
	// Funcity(dom容器, 配置, 资源路径前缀, 模板配置, {})
	// @ts-ignore
	const funcityMap = new ftcity.Funcity(el, CityConfig, baseUrl, StyleList, {
		onloadprocess: () => {},
	});
	// @ts-ignore
	window.funcityMap = funcityMap;
	funcityMap.map.addEventListener('resourceRendered', (e) => {
		console.log('资源加载完成', e);
		setTimeout(ready, 0);
	});
});

async function ready() {
	const scene = viewer.threeLayer.getScene();
	const threeLayer = viewer.threeLayer;
	const map = viewer.map;

	const pane = new Pane();
	window['pane'] = pane;
	// @ts-ignore
	viewer.groupLayer.setTerrain({
		type: 'mapbox',
		urlTemplate: import.meta.env.VITE_TERRAIN_MAP,
	});
	// @ts-ignore
	viewer.map.setCenter([114.55812226362876, 38.04556789199165]);
	viewer.map.setPitch(40);
	viewer.map.setZoom(16, { animation: false });

	// uav
	const uavService = new UavService();
	window['uavService'] = uavService;
	uavService.enter();

	// =======================
	// 任务
	// ===============
	const missionFolder = pane.addFolder({ title: '任务' });
	missionFolder.addButton({ title: '默认航线' }).on('click', () => {
		uavService.runDefaultMission();
	});
	missionFolder.addButton({ title: '炸裂航线' }).on('click', () => {
		uavService.runCrashMission();
	});
	missionFolder.addButton({ title: 'stop' }).on('click', () => {
		uavService.stopMission();
	});
	missionFolder.addBinding(uavService, 'cameraFollowEnable');

	// ==========================================================
	// 编辑
	// ===============
	const editFolder = pane.addFolder({ title: '编辑' });
	editFolder.addButton({ title: '创建航线' }).on('click', () => {
		uavService.missionEditor.edit();
	});
	editFolder.addButton({ title: '结束编辑' }).on('click', () => {
		uavService.missionEditor._completeEdit();
	});

	/// ==========================================================
	// 在线航线
	// ===============
	const onlineFolder = pane.addFolder({ title: '在线航线' });
	let textInput = /**@type {TextBladeApi} */ (
		onlineFolder.addBlade({
			view: 'text',
			label: '航线id或name',
			parse: (v) => String(v),
			value: '',
		})
	);
	onlineFolder.addButton({ title: '启动' }).on('click', async () => {
		let routerList = await UAVApiHelper.getRoutreList();
		let route = routerList.rows.find(
			(e) => e.routeName == textInput.value || e.id == textInput.value,
		);
		if (route) {
			uavService._handleRouteData(route);
		}
	});

	/// ==========================================================
	//  mock Debug
	// ===============
	biMock.attachPane(pane);
	biMock.attachBiEvent();
}
