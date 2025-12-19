/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-08-07 11:04:07
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-08-13 11:10:34
 * @FilePath: \windtechnology\src\test.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import './style.css';
import { CityConfig, StyleList } from './config/_CityConfig';
import MapService from './service';
import BIhandle from './service/BIhandle';
import Interactive from './interactive';
import WeatherPoint from './service/weatherPoint';
import WindProfile from './service/windProfile';
import StreetAlarmService from './service/StreetAlarmService';


document.addEventListener('DOMContentLoaded', () => {
	// const container = document.getElementById('container');
	// console.log(container.style.background);
	// if (container.style.background.includes('expired')) {
	// 	return;
	// }
	// const biElment = container.querySelector('.dragBox.canvas-area');
	// const el = document.createElement('div');
	// el.id = 'map';
	// biElment.insertBefore(el, biElment.firstChild);
	// // biElment.appendChild(el);

	// // const el = document.getElementById('map');

	// initMap(el);

	// _initMap();
	init();
});

function init() {
	// const el = document.createElement('div');
	// el.id = 'map';
	// document.body.appendChild(el);
	const map = new ftcity.Map('map', {
		center: [123, 23],
		// center: [0, 0],
		pitch: 60,
		doubleClickZoom: false,
		// devicePixelRatio: 0.1,
		zoom: 11,
		lights: {
			directional: {
				direction: [0.1, 0.5, -0.8],
				color: [1, 1, 1],
			},
			ambient: {
				// resource,
				// exposure: 0.787,
				// hsv: [0, 0, 0],
				// orientation: 0,
			},
		},
	});
	var tileLayer = new ftcity.TileLayer('tile', {
		repeatWorld: false,
		urlTemplate:
			'http://t0.tianditu.gov.cn/img_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=img&STYLE=default&TILEMATRIXSET=w&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=0e018e8c8af00c9073d72c6e4def7729', //gaode
		// "http://wprd0{s}.is.autonavi.com/appmaptile?x={x}&y={y}&z={z}&lang=zh_cn&size=1&scl=2&style=7", //gaode
		subdomains: [1, 2, 3, 4],
	});
	map.addLayer(tileLayer);
	var threeLayer = new ftcity.ThreeLayer('t', {
		animation: true,
	});
	threeLayer.prepareToDraw = function (gl, scene, camera) {};
	map.addLayer(threeLayer);
	const viewer = {
		map,
		threeLayer
	};
	window.viewer = viewer;
	setTimeout(() => {
		map.setView({
			center: [112.1223356, 44.27623811],
			zoom: 5.964182103897692,
			pitch: 63.450000000000074,
			bearing: -1.4999999999997726,
		});
	}, 1000);
	// window.pp = new WeatherPoint(viewer);
	// window.wp = new WindProfile(viewer)
	window.sm = new StreetAlarmService(viewer);
	// loadExtrude(threeLayer);
}

async function loadExtrude(threeLayer) {
	const data = await fetch('./mcity/geojson/河北省.json').then((res) => res.json());
	var material = new THREE.MeshBasicMaterial({ color: '#eee', transparent: true, opacity: 0.5 });
	const meshs = [];
	data.features.forEach((f, i) => {
		const m = material.clone();
		m.color.set(Math.random(), Math.random(), Math.random());
		// if(i==9) {
		// 	m.color.set(1, 0, 0);
		// }
		const mesh = threeLayer.toExtrudePolygon(
			f,
			{
				height: 10,
				topColor: '#fff',
				bottomColor: '#fff',
				asynchronous: true,
			},
			m,
		);
		meshs.push(mesh);
	});
	threeLayer.addMesh(meshs);
	console.log(data);
}
