// @ts-check
import { CityConfig, StyleList } from './data/_CityConfig';
import MapService from "@src/service";

import './style.css';

console.time('⌛ 完成! 总耗时');

const THREE = window.ftcity;

let modulePath = new URLSearchParams(window.location.search).get('script');
modulePath = modulePath.replace(/\\/g, '/');
modulePath = '/' + modulePath;

// @ts-ignore
const modules = import.meta.glob(['/src/**/*.js', '/dev/**/*.js'], { eager: false });

let importFn = modules[modulePath];
importFn();

if (!importFn || typeof importFn != 'function') {
	alert(`咱没找到js模块呀🤔  \n\n ${modulePath}`);
}

console.time('⌛ 初始化耗时');
document.addEventListener('DOMContentLoaded', () => {
	console.timeEnd('⌛ 初始化耗时');

	const el = document.createElement('div');
	el.id = 'map';
	document.body.appendChild(el);
	const baseUrl = 'http://10.0.3.243:60034/';
	console.log(baseUrl);
	// @ts-ignore
	const funcityMap = new ftcity.Funcity(el, CityConfig, baseUrl, StyleList);
	// @ts-ignore
	window.funcityMap = funcityMap;
	ready();

	funcityMap.map.addEventListener('resourceRendered', (e) => {
		console.log('资源加载完成', e);
	});
});

async function ready() {
	// @ts-ignore
	// viewer.map.setView({
	// 	center: [117.42040492, 40.53542437],
	// 	zoom: 6.718234785349857,
	// 	pitch: 43.20000000000116,
	// 	bearing: 1.0500000000013188,
	// });
	console.time('⌛ 调试模块加载');

	let targetModule;
	await importFn().then((module) => {
		console.timeEnd('⌛ 调试模块加载');

		// @ts-ignore
		if (module.default instanceof Function) {
			targetModule = module;

			console.log('启动调试模块 ==>', modulePath, targetModule);

			console.time('⌛ 调试模块初始化耗时');
			// @ts-ignore
			targetModule?.default?.(viewer);
			console.timeEnd('⌛ 调试模块初始化耗时');

			console.timeEnd('⌛ 完成! 总耗时');
		} else {
			alert(`你是不是没写 export default defineDebugScene(()=>{}) \n\n ${modulePath}modulePath`);
		}
	});
}

if (import.meta.hot) {
	// 只接受目标模块的更新
	import.meta.hot.accept(modulePath, () => {
		import.meta.hot.invalidate();
	});
}
