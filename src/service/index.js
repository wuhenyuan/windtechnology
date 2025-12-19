import { WindVolume } from '../effect/windVolume/volume';
import { CuttingEditor } from '../effect/windVolume/cuttingEditor/cuttingEditor';
import { GUI } from 'dat.gui';
import NormalMesh from '../effect/NormalMesh';
import ModelService from './modelServiceTech';
import Wind2DService from './wind2DService';
import Wind3DService from './wind3DService';
import WindCityService from './windCityservice.js';
import WindTweenService from './windTweenService.js';
import WindRegimeService from './windRegimeService.js';
import ProvincePaintTools from '../tools/ProvincePaintTools.js';
import EdgeClass from '../effect/edgeClass';

import { UavService } from './uavService.js';
import { setThreeHdr } from '@src/tools/hdrUtils.js';
import { CityLayer } from '@src/config/config.js';
import { get } from '@src/utils/http.js';

// import Windobject from "../effect/windObject";
// import * as fzstd from "fzstd";
class MapService {
	constructor(viewer) {
		this.viewer = viewer;
		this.map = this.viewer.map;
		this.threeLayer = this.viewer.threeLayer;

		// this.worker = new Worker(new URL('../worker/zst-worker.js', import.meta.url), {
		// 	type: 'module',
		// });
		this.init();
		window.ms = this;
	}

	changeBloom(bool) {
		const sceneConfig = this.viewer.groupLayer.getSceneConfig();
		sceneConfig.postProcess.bloom.enable = bool;
		this.viewer.groupLayer.setSceneConfig(sceneConfig);
	}

	async getSystemColor() {
		const { rows } = await get('/system/forceColor/list');

		this.systemColors = rows;
		this.windcolorconfig = MapService.getwindcolorconfig(rows);
		// if (response.ok) {
		// 	const { rows = [] } = await response.json();
		// }
	}

	static getwindcolorconfig(rows) {
		const windcolors = {};
		const maxwind = rows[rows.length - 1].windSpeedMax;
		windcolors[0.0] = rows[0].colorHex;
		for (let i = 0; i < rows.length; i++) {
			windcolors[rows[i].windSpeedMax / maxwind] = rows[i].colorHex;
		}
		return { windcolors, maxwind };
	}

	async getprovincelist() {
		try {
			const response = await fetch('./data/wind/purexian.json');
			const hebei = await response.json();

			const provincelist = {};

			for (const item of hebei.features) {
				const path = [];
				const coor = item.geometry.coordinates;

				for (const co of coor) {
					const subpath = co[0].map((p) => ({
						x: p[0],
						y: p[1],
					}));
					path.push(subpath);
				}

				provincelist[item.properties.adcode] = { path, area: item.properties.area };
			}

			// 你可以在这里返回或处理 provincelist，例如：
			console.log(provincelist);
			return provincelist;
		} catch (error) {
			console.error('Failed to load or parse province data:', error);
		}
	}

	// 切换不同类型的地图
	switchBaseLayer(layer) {
		if (!this.eletronicLayer) {
			this.eletronicLayer = new ftcity.TileLayer('eletronic', {
				urlTemplate:
					import.meta.env.VITE_ELETRONIC_MAP ||
					'http://10.48.41.49:4399/map/%E6%B2%B3%E5%8C%97%E7%9C%81%E7%94%B5%E5%AD%90%E5%9C%B0%E5%9B%BE/{z}/{x}/{y}.png',
				subdomains: ['a', 'b', 'c'],
				zIndex: 9,
				maxAvailableZoom: 12,
			});
		}
		const baseLayer = this.viewer.groupLayer.getLayer(CityLayer['底图']); // 2212420
		const eletronicLayer = this.viewer.groupLayer.getLayer('eletronic');
		if (layer == 2) {
			if (eletronicLayer) {
				eletronicLayer.remove();
			}
			if (!baseLayer) {
			}
			baseLayer.show();
		} else {
			baseLayer.hide();
			if (!eletronicLayer) {
				this.eletronicLayer.addTo(this.viewer.groupLayer);
			}
			this.eletronicLayer.show();
		}
	}

	async init() {
		// 设置后处理，关掉不必要的后处理
		const postProcess = {
			ssr: {
				enable: false,
			},
			ssao: {
				bias: 0.5,
				enable: false,
				radius: 0.5,
				intensity: 1.5,
			},
			bloom: {
				enable: true,
				// factor: 0.5507197290431838,
				// radius: 0.5832345469940728,
				// threshold: 0.01964436917866215,
				factor: 0.16054191363251483,
				radius: 0.11718882303132938,
				threshold: 0.615749364944961,
			},
			enable: true,
			outline: {
				enable: false,
			},
			sharpen: {
				enable: false,
				factor: 0.2,
			},
			antialias: {
				taa: false,
				enable: true,
			},
		};
		const sceneConfig = this.viewer.groupLayer.getSceneConfig();
		sceneConfig.postProcess = postProcess;
		this.viewer.groupLayer.setSceneConfig(sceneConfig);
		// maptalks灯光
		const l = this.viewer.map.getLights();
		l.directional = {
			color: [1, 1, 1],
			direction: [0.2, -1, -1],
		};
		l.ambient.hsv = [1, 1, 1];
		l.ambient.exposure = 8;
		this.viewer.map.setLights(l);
		// ----------------添加底图-------------
		const arcgisLayer = this.viewer.groupLayer.getLayer(CityLayer['arcgis']);
		if (arcgisLayer) {
			arcgisLayer.remove();
		}
		this._addBaseLayer();
		// 设置底图最大请求层级
		// this.viewer.groupLayer.getLayer(CityLayer['底图']).setOptions({ maxAvailableZoom: 16 }); // 2212420
		// 设置模型单面
		viewer.threeLayer.getScene().children.forEach((v) => {
			v.traverse((a) => {
				if (a.isMesh) {
					a.material.side = ftcity.FrontSide;
				}
			});
		});
		// viewer.map.getLayer('skyBox').getScene().background = new THREE.TextureLoader().load('./6.png');
		// 关闭道路
		Object.values(viewer.funcity.layerHandler.labor.geoLineLabor.resource).forEach((v) => {
			v.meshes[0].options.interactive = false;
			v.toggle(false);
		});
		// 关闭绿地
		Array.from(this.viewer.funcity.layerHandler.labor.geoPolygonLabor.entities).forEach((v) => {
			if (v[1].layer.name == '绿地') {
				v[1].toggle(false);
			}
		});
		viewer.threeLayer.getMeshes().forEach((v) => {
			v.options.interactive = false;
		});
		this.map.setOptions({
			seamlessZoom: true,
		});

		this.modelService = new ModelService(this.viewer);
		// await this.modelService.loadDistrictLine();

		this.drawTools = new ProvincePaintTools(this.viewer);
		this.sceneKey = '全国场景';
		this.heightscale = 15;
		this.edgeclass = new EdgeClass(this.heightscale);
		this.threeLayer.addMesh(this.edgeclass);
		try {
			this.provincelist = await this.getprovincelist();
			await this.getSystemColor();
		} catch (error) {
			console.error(error);
		}
		this.wind2D = new Wind2DService({
			layer: this.threeLayer,
			heightscale: this.heightscale,
			edge: this.edgeclass,
			provincelist: this.provincelist,
			worker: this.worker,
			colors: this.windcolorconfig,
			map: this.map,
		});
		this.wind3D = new Wind3DService({
			layer: this.threeLayer,
			heightscale: this.heightscale,
			edge: this.edgeclass,
			provincelist: this.provincelist,
			worker: this.worker,
			colors: this.windcolorconfig,
		});
		this.windCity = new WindCityService({
			viewer: this.viewer,
			layer: this.threeLayer,
			heightscale: this.heightscale,
			edge: this.edgeclass,
			colors: this.windcolorconfig,
		});
		// 风场孪生bi业务
		this.windTweenService = new WindTweenService(this.viewer);
		// 风况分析业务
		this.windRegimeService = new WindRegimeService(this.viewer);
		this.map.setOptions({
			seamlessZoom: true,
		});
		this.map.on('zooming', (res) => {
			this.wind2D.onzoom(res.to);
			this.wind3D.onzoom(res.to);
			this.windCity.onzoom(res.to);
		});
		// 无人机
		this.uavService = new UavService({ layer: this.threeLayer });
		// this.addVolume();
		// this.addWind();
		// this.fixBIBug();
	}

	fixBIBug(isBool) {
		const el = document.getElementById('2120947');
		if (el) {
			// el.querySelector('.ft-draggable__item').style.pointerEvents = 'all';
			el.querySelector('.dragBox').style.pointerEvents = isBool ? 'all' : 'none';
		}
	}

	_addBaseLayer() {
		const tileLayer = new ftcity.TileLayer(CityLayer['底图'], {
			repeatWorld: false,
			urlTemplate:
				import.meta.env.VITE_BASE_MAP ||
				'http://10.48.41.49:4399/map/%E6%B2%B3%E5%8C%97%E5%BD%B1%E5%83%8F%E5%9B%BE/{z}/{x}/{y}.png',
			zIndex: 1,
			maxAvailableZoom: 16,
		});
		this.baseLyr = tileLayer;
		this.viewer.groupLayer.addLayer(tileLayer);
	}

	loadHdr() {
		setThreeHdr(this.threeLayer, { HDR: './mcity/image/sky.png' }, (envMap) => {
			this.threeLayer.getScene().traverse((el) => {
				if (el.isMesh && el.name === '水系') {
					el.material.envMap = envMap;
					// el.material.envMapIntensity = 0.6;
				}
			});
		});
	}

	// 切换全省场景/全市场景
	switchScene(key, needsUpdate = true) {
		// const chinaLayers = [];
		const cityLayers = [
			// 2212395, 2212398, 2212402, 2212403, 2212405, 2212408, 2212411, 2212415, 2212416, 2212418,
			// 2212423, 2212426, 2212430, 2212432, 2212435, 2212438, 2212442, 2212444,
			2212395, 2212398, 2212408, 2212411, 2212423, 2212426, 2212435, 2212438, 2217934, 2217937,
			2217947, 2217950, 2217961, 2217964,
			// 模型
			// 2217277, 2217276, 2217275,
			2218918, 2219606,
			// 地图
			2217919,
		];
		let bloom = null;
		if (needsUpdate && this.sceneKey === key) {
			this.flyScene(key);
			return;
		}
		this.sceneKey = key;
		const baseLayer = this.viewer.groupLayer.getLayer(CityLayer['底图']); // 2212420
		const eletronicLayer = this.viewer.groupLayer.getLayer('eletronic');
		if (eletronicLayer) {
			eletronicLayer.remove();
		}
		baseLayer.show();
		switch (key) {
			case '全国场景':
				this.viewer.map.setMinZoom(7);
				// 隐藏行政区边界线
				// window.funcityMap.layerHandler.toggleLayer({ id: CityLayer['市线'] }, false);
				this.modelService.toggleLayer(true);
				// this.modelService.treeLayer.hide();
				cityLayers.forEach((v) => {
					this.viewer.funcity.layerHandler.toggleLayer({ id: v }, false);
				});
				bloom = {
					enable: true,
					factor: 0.16054191363251483,
					radius: 0.11718882303132938,
					threshold: 0.615749364944961,
				};
				// this.modelService.toggleHebeiPlane(false);
				// 灯光
				this.viewer.funcity.lightHandler.lights.visible = false;
				this.modelService.lightGroup.visible = true;
				this.wind2D.onzoom(7.1288);
				break;
			case '城市':
				this.viewer.map.setMinZoom(11);
				this.modelService.toggleLayer(false);
				// this.modelService.treeLayer.show();
				// 隐藏行政区边界线
				this.modelService.pointLayer.toggleDistrict('');
				cityLayers.forEach((v) => {
					this.viewer.funcity.layerHandler.toggleLayer({ id: v }, true);
				});
				bloom = {
					enable: false,
					factor: 0.2,
					radius: 0.3,
					threshold: 0.5,
				};
				// 灯光
				this.viewer.funcity.lightHandler.lights.visible = true;
				this.modelService.lightGroup.visible = false;
				// this.modelService.sdfGroup.visible = true;
				break;
			default:
				break;
		}
		this.flyScene(key);
		const sceneConfig = this.viewer.groupLayer.getSceneConfig();
		sceneConfig.postProcess.bloom = bloom;
		this.viewer.groupLayer.setSceneConfig(sceneConfig);
	}

	flyScene(key) {
		if (key === '全国场景') {
			// this.viewer.map.setView({
			// 	center: [116.63741574, 38.81394396],
			// 	zoom: 7.483157720795115,
			// 	pitch: 40.20000000000093,
			// 	bearing: -3.449999999998795,
			// });
			this.modelService.fitExtent();
		} else {
			this.viewer.map.setView({
				center: [114.52784821, 38.03621496],
				zoom: 15.640052461766333,
				pitch: 80.25000000000205,
				bearing: -2.3559468130265486,
			});
		}
	}

	uppos(posarr) {
		const maxpoint = this.threeLayer.coordinateToVector3([posarr[0], posarr[1]]);
		const minpoint = this.threeLayer.coordinateToVector3([posarr[2], posarr[3]]);
		window.windFlow.uppos(maxpoint, minpoint);
	}

	addVolume() {
		const volumeBox = new WindVolume({
			layer: this.viewer.threeLayer,
			//   position: {
			//     x: 114.80235479,
			//     y: 38.04378002,
			//     z: 1
			//   },
			position: {
				x: 114.55812226362876,
				y: 38.04556789199165,
				z: 1,
			},
			//   scale: [1, 1, 1],
			scale: [50, 50, 7],
		});
		// volumeBox.loadVolumeDataFromUrl("./data/winddata/power.bin", 261, 270, 300);
		volumeBox.loadZstDtaFromUrl('./data/winddata/wind_vector.zst', 261, 270, 301);
		volumeBox.options.bloom = true;
		this.viewer.threeLayer.addMesh(volumeBox);

		this.cuttingEditor = new CuttingEditor(
			this.viewer.threeLayer.getCamera(),
			this.viewer.threeLayer.getThreeRenderer(),
			this.viewer.map,
		);
		volumeBox.volumeMaterial.uniforms.maskMap.value = this.cuttingEditor.maskTexture;
		const cuttingMesh = new NormalMesh(this.viewer, this.cuttingEditor, {
			name: 'cuttingMesh',
			position: volumeBox.getObject3d().position.toArray(),
			scale: volumeBox.getObject3d().scale.toArray(),
		});
		cuttingMesh.getObject3d().rotation.copy(volumeBox.getObject3d().rotation);
		this.viewer.threeLayer.addMesh(cuttingMesh);
		// volumeBox.getObject3d().add(this.cuttingEditor);
		const cuttingGui = new GUI();
		const clearMask = () => {
			this.cuttingEditor.clearMask();
		};
		const clearDebug = () => {
			this.cuttingEditor.clearDebug();
		};
		const params = {
			isEditing: false,
			clearMask: clearMask,
			clearDebug: clearDebug,
		};
		cuttingGui.add(params, 'isEditing').onChange((value) => {
			if (value) {
				this.cuttingEditor.startEdit();
			} else {
				this.cuttingEditor.endEdit();
			}
		});
		cuttingGui.add(params, 'clearMask');
		cuttingGui.add(params, 'clearDebug');
	}
}

export default MapService;
