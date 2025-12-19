/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-07-16 12:08:43
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-12-17 09:23:46
 * @FilePath: \windtechnology\src\main.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import './style.css';
import MapService from './service';
import BIhandle from './service/BIhandle';
import Interactive from './interactive';
import { defineDebugScene } from './tools/defineDebugScene';
import { biMock } from './tools/BI';
import { Pane } from 'tweakpane';

document.addEventListener('DOMContentLoaded', () => {
	// toggleBIChart(false);
	_initMap();
});

function _initMap() {
	let timer = null;
	const clearTimeEvent = () => {
		timer = setInterval(() => {
			if (window.viewer) {
				clearInterval(timer);
				timer = null;

				window.viewer.map.addEventListener('resourceRendered', (e) => {
					// MARK: 气象台 
					// qixiangtai();
					console.log('资源加载完成', e);
					window.loadingManager.setProgress(0.7);
					addCompass(viewer.map);
					window.funcityMap = viewer.funcity;
					const mapService = new MapService(viewer);
					const interactive = new Interactive();
					const bihandle = new BIhandle(viewer.map, mapService);
					window.mapService = mapService;
					window.bihandle = bihandle;
					window.biInteractive = interactive;

					optimize();
				});
				return;
			}
		}, 200);
	};
	clearTimeEvent();
}

function qixiangtai() {
	var l=document.getElementById(1408868)
	l.querySelectorAll('li')[3].style.display = 'none'
	// l.querySelectorAll('li')[2].style.display = 'none'
	// l.querySelectorAll('li')[1].style.display = 'none'
}

function optimize() {
	_clearBuildingMemory();
	viewer.map.config('hitDetect', false);
	viewer.groupLayer.config('hitDetect', false);
}

function _clearBuildingMemory() {
	const building = viewer.threeLayer.getScene().children.filter((v) => v.name === '建筑');
	const targetAttribute = ['color', 'normal', 'position', 'uv'];
	let totalCount = 0;
	building.forEach((e) => {
		if (!e.isMesh) return;

		let source = e.onAfterRender;
		e.onAfterRender = (...args) => {
			totalCount += e.geometry.attributes.position.count / 3;
			targetAttribute.forEach((v) => {
				if (e.geometry.attributes[v]) {
					e.geometry.attributes[v].array = [];
					e.geometry.attributes[v].count = 0;
				}
			});
			e.onAfterRender = source;
		};
	});
	console.log('清理总顶点数', totalCount);
}

function toggleBIChart(isShow) {
	const str = isShow ? 'block' : 'none';
	const leftChartEl = document.getElementById(1419944);
	const rightChartEl = document.getElementById(1419945);

	leftChartEl.style.display = str;
	rightChartEl.style.display = str;
	Array.from(leftChartEl.querySelectorAll('canvas')).forEach((v) => (v.style.display = str));
	Array.from(rightChartEl.querySelectorAll('canvas')).forEach((v) => (v.style.display = str));
}

function addCompass(map) {
	const bottomRightCompass = new ftcity.control.Compass({
		position: {
			right: 567,
			top: 150,
		},
	});
	map.addControl(bottomRightCompass);
}

export default defineDebugScene((viewer) => {
	addCompass(viewer.map);
	window.funcityMap = viewer.funcity;
	const mapService = new MapService(viewer);
	const interactive = new Interactive();
	const bihandle = new BIhandle(viewer.map, mapService);
	window.mapService = mapService;
	window.bihandle = bihandle;

	const pane = new Pane();
	biMock.attachBiEvent();
	biMock.attachPane(pane);
	viewer.map.config('hitDetect', false);
});
