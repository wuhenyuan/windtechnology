/*
 * @Author: chris.c Chris.C@frontop.cn
 * @Date: 2025-07-18 15:14:23
 * @LastEditors: chris.c Chris.C@frontop.cn
 * @LastEditTime: 2025-12-19 11:07:31
 * @FilePath: \windtechnology\src\service\modelServiceTech.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import NormalMesh from '../effect/NormalMesh';
// import WindFlow from "./wind3d";
import TWEEN from '@tweenjs/tween.js';
import { CityDefaultView, CityLineConfig, DistrictLineConfig, HebeiModelKeys, ModelConfig } from '../config/config';
import { GUI } from 'dat.gui';
import { setColorSpace } from '../utils';
import PointLayer from './pointLayer';
import WeatherPoint from './weatherPoint';
import WindFlow from '../effect/sdf/wind';
import { setThreeHdr } from '../tools/hdrUtils';
import { Reflector } from '../effect/Reflector';
import { MeshBasicMaterial } from 'three';
import WindProfile from './windProfile';
import { CityLayer } from '../config/config';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { ThreeGLTFExporter } from '@src/exportgltf';

const bloomNumber = 2;
const THREE = window.ftcity;

var gltfExporter = new ThreeGLTFExporter();
window.gltfExporter = gltfExporter;

class ModelService {
	constructor(viewer) {
		window.modelService = this;
		this.viewer = viewer;
		this.map = viewer.map;
		this.threeLayer = viewer.threeLayer;
		this.emitter = window.emitter;
		this.scene = this.threeLayer.getScene();
		this.clock = new THREE.Clock();

		// this.gui = new GUI();
		// this.addGui();
		// 加载的模型
		this.models = [];
		// 初始关闭城市灯光
		this.viewer.funcity.lightHandler.lights.visible = false;
		// 添加大场景灯光
		this.addLights();
		// this.loadModel();
		this.addModels();
		// bloom Gui
		// this.addBloomGui();
		// this.addSdfModel();

		this.tweenList = [];
		// 事件
		// this.handlerEvent();
		this.pointLayer = new PointLayer(this.viewer);
		this.weatherPointLayer = new WeatherPoint(this.viewer);
		this.windProfile = new WindProfile(this.viewer);

		// 初始化射线投取
		this.raycaster = new THREE.Raycaster();
		this.pickUpMask = null;
		this.currentPoint = null;
		this.initPickEvent();
	}

	async loadDistrictLine() {
		const cityJson = await fetch('./mcity/geojson/市边界1.geojson').then((res) => res.json());
		const districtJson = await fetch('./mcity/geojson/镇2.geojson').then((res) => res.json());

		const cityJsonCopy = JSON.parse(JSON.stringify(cityJson));

		cityJson.features = cityJson.features.filter((v) => window._allowCityList.find((a) => a.code == v.properties.adcode));
		districtJson.features = districtJson.features.filter(v => window._allowCityList.find(a => String(a.code).slice(0, 4) == String(v.properties.adcode).slice(0, 4)));

		if (cityJson.features.length > 0) {
			const city = ftcity.GeoJSON.toGeometry(cityJson);
			this.cityLine = new ftcity.NormalLine(this.threeLayer, {
				config: CityLineConfig,
				lineStrings: city,
			});
			this.cityLine.meshes[0].options.interactive = false;
			this.viewer.threeLayer.addMesh(this.cityLine);
			if (window._allowCityList.length < 13) {
				this.cityLine.meshes.forEach((mesh) => {
					mesh.getObject3d().children[0].visible = false
				})
			}
		}
		if (districtJson.features.length > 0) {
			const districtLine = ftcity.GeoJSON.toGeometry(districtJson);
			this.districtLine = new ftcity.NormalLine(this.threeLayer, {
				config: DistrictLineConfig,
				lineStrings: districtLine,
			});
			this.districtLine.meshes[0].options.interactive = false;
			this.viewer.threeLayer.addMesh(this.districtLine);
		}

		viewer.funcity.layerHandler.labor.geoLineLabor.resource[CityLayer['市线']].destroy()
		viewer.funcity.layerHandler.labor.geoLineLabor.resource[CityLayer['区线']].destroy()
		delete viewer.funcity.layerHandler.labor.geoLineLabor.resource[CityLayer['市线']]
		delete viewer.funcity.layerHandler.labor.geoLineLabor.resource[CityLayer['区线']]

		viewer.funcity.layerHandler.labor.geoLineLabor.resource[CityLayer['市线']] = this.cityLine
		viewer.funcity.layerHandler.labor.geoLineLabor.resource[CityLayer['区线']] = this.districtLine

		await this.loadPlaneGeojson();


		this.setDefaultView(cityJsonCopy);

		this.setHebeiVisibleByCity(this.models.find((model) => model.options.name === '河北').getObject3d());
	}

	setDefaultView(cityJson) {
		cityJson.features = cityJson.features.filter((v) => window._allowCityList.find((a) => a.code == v.properties.adcode));
		this.getExtent(cityJson);
		if (window._allowCityList.length === 1) {
			CityDefaultView[window._allowCityList[0].code] && this.viewer.map.setView(CityDefaultView[window._allowCityList[0].code]);
			this.cityDefaultView = CityDefaultView[window._allowCityList[0].code];
			return;
		}
		const isBeiJing = window._allowCityList.find((a) => a.name == '北京市');
		const isTianJin = window._allowCityList.find((a) => a.name == '天津市');
		if (cityJson.features.length == 0 && !isBeiJing && !isTianJin) {
			this.viewer.map.fitExtent(this.extent, 0.2)
			return;
		}
		
		const size = this.extent.getSize();
		let zoom = 0.2;
		if (size.width < 1.1 || size.height < 1.1) {
			zoom = -0.5;
		}
		this.viewer.map.fitExtent(this.extent, zoom, {
			paddingRight: 50
		})
	}

	getExtent(cityJson) {
		const isBeiJing = window._allowCityList.find((a) => a.name == '北京市');
		const isTianJin = window._allowCityList.find((a) => a.name == '天津市');
		if (cityJson.features.length == 0 && !isBeiJing && !isTianJin) {
			this.extent = new ftcity.Extent(111.13382377661551, 36.491709007453196, 122.15454052844913, 41.54402285007516);
			return;
		}
		const city = ftcity.GeoJSON.toGeometry(cityJson);
		var extent = new ftcity.Extent();
		if (isBeiJing) {
			extent = extent.combine(new ftcity.Extent(115.423411, 39.442758, 117.514583, 41.0608));
		}
		if (isTianJin) {
			extent = extent.combine(new ftcity.Extent(116.708028, 38.555578, 118.065611, 40.252996));
		}
		city.forEach((c) => {
			extent = extent.combine(c.getExtent());
		});
		this.extent = extent;
	}

	addGui() {
		const params = {
			planeColor: '#ffffff',
			textColor: '#ffffff',
		};

		const folder = this.gui.addFolder('plane');
		folder.addColor(params, 'planeColor').onChange((v) => {
			var m = this.models.find((model) => model.options.name === '河北平面');
			m.getObject3d().getObjectByName('JJJ_mp').material.color.set(v);
		});
		folder.addColor(params, 'textColor').onChange((v) => {
			const d = this.pointLayer.districtTextlayer.getStyle();
			d[0].symbol.textFill = v;
			this.pointLayer.districtTextlayer.setStyle(d);
		});
	}

	toggleLayer(isBool) {
		this.models.forEach((model) => {
			// this.threeLayer[isBool ? 'show' : 'hide'](model);
			if (model.options.name === 'pickUpMask') {
				model.object3d.children[0].position.z = -157.997;
			} else {
				model[isBool ? 'show' : 'hide']();
			}
		});
	}

	handlerEvent() {
		const focusEl = document.getElementById('focusHebei');
		focusEl.addEventListener('click', () => {
			this.handlerFocusHebei();
		});
		const windEl = document.getElementById('addWind');
		windEl.addEventListener('click', () => {
			this.addWind();
			const p = {
				threshold: 0.3463725659141823,
				strength: 1.2579700155092195,
				radius: 0,
				exposure: 1,
			};
			// const p = {
			//   threshold: 0.1037394451145959,
			//   strength: 0.3,
			//   radius: 0.04,
			//   exposure: 1,
			// };
			mainRnderer.bloomPass.threshold = p.threshold;
			mainRnderer.bloomPass.strength = p.strength;
			mainRnderer.bloomPass.radius = p.radius;
		});
	}

	fitExtent() {
		if (this.cityDefaultView) {
			this.map.setView(this.cityDefaultView);
			return;
		}
		this.map.setView({
			pitch: 0,
			bearing: -6.599
		})
		const size = this.extent.getSize();
		let zoom = 0.2;
		if (size.width < 1.1 || size.height < 1.1) {
			zoom = -0.5;
		}
		this.map.fitExtent(this.extent, zoom, {
			paddingRight: 50
		});
	}

	async loadPlaneGeojson() {
		if (this.polygonList) {
			this.polygonList.forEach((p) => {
				p.remove();
			})
		}
		const data = await fetch('./mcity/geojson/河北省1111.geojson').then((res) => res.json());
		data.features = data.features.filter((v) => window._allowCityList.find((a) => a.code == v.properties.adcode));
		this.polygonGeoList = ftcity.GeoJSON.toGeometry(data);
		let polygonList = [];
		data.features.forEach((f) => {
			if (['polygon', 'MultiPolygon'].includes(f.geometry.type)) {
				const p = this.viewer.threeLayer.toExtrudePolygon(f, { altitude: 19000 }, new ftcity.MeshBasicMaterial({ color: '#fff' }));
				this.viewer.threeLayer.addMesh(p);
				p.hide();
				polygonList.push(p);
			}
		})
		this.polygonList = polygonList;
	}

	afterLogout() {
		this.hasLogin = false;
		this.pointLayer.deviceEquiments = null;
		this.windProfile.deviceEquiments = null;
		this.cityDefaultView = null;
		window._allowCityList = null;
		window._allowQuList = null;
		window._districtList = null;
		this.pointLayer.stopLiveupdateDevice();
		this.openDefaultBI();

	}

	async afterLogin() {
		if (this.hasLogin) return;
		this.hasLogin = true;
		await this.loadDistrictLine();
		this.pointLayer.toggleRealMap(true);
		this.fitExtent();
		// 看size大小决定是否显示圈
		const size = this.extent.getSize()
		if (size.width > 6 || size.height > 6) {
			const hebeiModel = this.models.find((v) => v.getObject3d()?.name === '河北').getObject3d()
			.children[0];
			const group2 = hebeiModel.getObjectByName('group2');
			group2.visible = true;
		}
		this.pointLayer.allowCityList = window._allowCityList;
		this.pointLayer.addDistricTextLayer();
		this.pointLayer.addProvincePoint();
		setTimeout(() => {
			this.pointLayer.liveupdateDevice();
		}, 1000);
	}

	openDefaultBI() {
		window.emitter.emit(`post-outside-message`, {
				type: "frontopAssembly",
				data: [{
						id: 1499396,
						info: {
								data: [{
										"label": "告警点位",
										"value": true
								}]
						}
				}]
		});
	}

	// 聚焦河北
	async _handlerFocusHebei() {
		this.map.setView({
			center: [116.91422776, 39.24243312],
			zoom: 7.315309853898825,
			pitch: 0,
			bearing: -6.599999999999227,
		});
		const hebeiModel = this.models.find((v) => v.getObject3d()?.name === '河北').getObject3d()
			.children[0];
		const plane = hebeiModel.getObjectByName('pPlane1');
		// 添加图标
		if (localStorage.getItem('feng_feng_feng_token') && window._allowCityList) {
			await this.afterLogin();
		}

		hebeiModel.position.z = 310;
		plane.material.opacity = 0.7;

		this.reflectMirror.show();

		

		window.loadingManager?.setProgress(1);
	}

	addSdfModel() {
		const glbLoader = new GLTFLoader();
		const sdfGroup = new THREE.Group();

		// sdfGroup.visible = false;

		// 深入单独模型设置
		const modelMesh = new NormalMesh(this.viewer, sdfGroup, {
			name: 'sdfGroup',
		});

		this.threeLayer.addMesh(modelMesh);
		this.sdfGroup = sdfGroup;
		// this.sdfGroup.position.set(166805.3359074418, 59947.86133551944, 0.1);

		window.sdfGroup = sdfGroup;

		let sdf;
		fetch('./assets/wind/onepic.json')
			// fetch("/assets/wind/wind_meta.json")
			.then((response) => response.json())
			.then((data) => {
				const windData = WindFlow.handleWindData(data);
				const maxpoint = this.threeLayer.coordinateToVector3([windData.xmax, windData.ymax]);
				const minpoint = this.threeLayer.coordinateToVector3([windData.xmin, windData.ymin]);
				// 创建风场对象
				const windFlow = new WindFlow({
					windData: windData,
					numParticles: 20000,
					quality: 'high',
					fadeOpacity: 0.996,
					speedFactor: 0.134,
					dropRate: 0.03,
					dropRateBump: 0,
					size: 2,
					maxpoint,
					minpoint,
					// maxpoint: { x: 166805.3359074418+15, y: 59947.86133551944+15 },
					// minpoint: { x: 166805.3359074418-15, y: 59947.86133551944-15 },
					defaultRampColors: {
						0.0: '#3288bd',
						0.1: '#66c2a5',
						0.2: '#abdda4',
						0.3: '#e6f598',
						0.4: '#fee08b',
						0.5: '#fdae61',
						0.6: '#f46d43',
						1.0: '#d53e4f',
					},
					scene: this.scene,
				});

				window.windFlow = windFlow;
				// const gui = new GUI();
				// gui.add(windFlow, 'numParticles', 1024, 589824);
				// gui.add(windFlow, 'fadeOpacity', 0.96, 0.999).step(0.001).updateDisplay();
				// gui.add(windFlow, 'speedFactor', 0.05, 5.0);
				// gui.add(windFlow, 'dropRate', 0, 0.1);
				// gui.add(windFlow, 'size', 1, 10);
				// gui.add(windFlow, 'dropRateBump', 0, 0.2);
				sdfGroup.add(windFlow);

				glbLoader.load(`./model/city_nyc_times_square.glb`, (gltf) => {
					sdfGroup.add(gltf.scene);
					gltf.scene.scale.setScalar(0.3);
					gltf.scene.rotateX(Math.PI / 2);
					gltf.scene.position.set(166805.3359074418, 59947.86133551944, 0.1);

					gltf.scene.traverse((el) => {
						el.castShadow = true;
						el.receiveShadow = true;
					});
					gltf.scene.updateMatrixWorld(true);
					// 设置模型色彩空间
					setColorSpace(gltf.scene, THREE.LinearSRGBColorSpace);
					setThreeHdr(this.threeLayer, { HDR: './mcity/image/hdr/inside.hdr' }, (envMap) => {
						gltf.scene.traverse((el) => {
							if (el.isMesh) {
								el.material.envMap = envMap;
								el.material.envMapIntensity = 0.6;
							}
						});
					});

					// sdf = new SdfManager({
					// 	scene: this.scene,
					// 	camera: this.threeLayer.getCamera(),
					// 	renderer: this.threeLayer.getThreeRenderer(),
					// 	object: gltf.scene,
					// 	windFlow
					// });

					sdfGroup.visible = false;

					// window.sdf = sdf;
				});

				console.log('风场数据加载完成');
			})
			.catch((error) => {
				console.error('获取风场数据失败:', error);
			});
	}

	setHebeiVisibleByCity(hebei) {
		// const hebei = this.models.find((model) => model.options.name === '河北');
		const citys = window._allowCityList;
		// 先隐藏所有
		Object.keys(HebeiModelKeys).forEach((key) => {
			if (Array.isArray(HebeiModelKeys[key])) {
				HebeiModelKeys[key].forEach((item) => {
					const mesh = hebei.getObjectByName(item);
					mesh.visible = false;
				})
			} else {
				const mesh = hebei.getObjectByName(HebeiModelKeys[key]);
				mesh.visible = false;	
			}
		})
		
		// 再显示有权限的
		citys.forEach((city) => {
			let name = city.name;
			const keys = HebeiModelKeys[name]
			if (!keys) return;
			if (Array.isArray(keys)) {
				keys.forEach((key) => {
					const mesh = hebei.getObjectByName(key);
					mesh.visible = true;
				})
			} else {
				const mesh = hebei.getObjectByName(keys);
				mesh.visible = true;
			}
		})
	}

	// 切换河北平面
	toggleHebeiPlane(isBool) {
		const hebei = this.models.find((model) => model.options.name === '河北');
		this.topMeshName.forEach(v => {
			hebei.getObject3d().getObjectByName(v).visible = !isBool;
		})
		// const modelplane = this.models.find((model) => model.options.name === '河北平面');
		// const terrain = hebei.getObject3d().getObjectByName('gg_Mesh');
		// const bj = hebei.getObject3d().getObjectByName('BJ001');
		// terrain.visible = !isBool;
		// bj.visible = !isBool;
		// modelplane[isBool ? 'show' : 'hide']();
		this.polygonList.forEach(v => {
			v[isBool ? 'show' : 'hide']();
		})
	}

	// 加载模型
	addModels() {
		const modelList = ModelConfig;
		const promises = [];
		const loader = new GLTFLoader();
		loader.setPath(import.meta.env.BASE_URL);
		const dracoLoader = new DRACOLoader();
		const dracopath = './draco/';
		dracoLoader.setDecoderPath(dracopath);
		dracoLoader.setDecoderConfig({ type: 'js' });
		loader.setDRACOLoader(dracoLoader);
		for (let i = 0; i < modelList.length; i++) {
			const p = new Promise((resolve, reject) => {
				loader.load(modelList[i].url, (gltf) => {
					resolve(gltf);
				});
			});
			promises.push(p);
		}
		Promise.all(promises).then((models) => {
			models.forEach((gltf, i) => {
				const model = gltf.scene;
				// 设置大小、位置、旋转
				model.name = ModelConfig[i].type;
				model.position.copy(ModelConfig[i].position);
				model.rotation.x = Math.PI / 2;
				model.scale.copy(ModelConfig[i].scale);
				if (ModelConfig[i].renderOrder) {
					model.traverse((v) => {
						if (v.isMesh) {
							v.renderOrder = ModelConfig[i].renderOrder;
						}
					});
				}
				if (ModelConfig[i].opacity !== undefined) {
					model.traverse((v) => {
						if (v.isMesh) {
							v.material.opacity = ModelConfig[i].opacity;
						}
					});
				}
				// 设置模型色彩空间
				setColorSpace(model, THREE.LinearSRGBColorSpace);
				// 深入单独模型设置
				const modelMesh = new NormalMesh(this.viewer, model, {
					name: ModelConfig[i].type,
				});
				if (gltf.animations.length > 0) {
					model.__animations = gltf.animations;
				}
				this.handlerModels(model, modelMesh);
				if (ModelConfig[i].visible) {
					this.threeLayer.addMesh(modelMesh);
				}
				this.models.push(modelMesh);
			});
			this.animation();
			// 加载hdr
			this.loadHdr();
			// 精模面片
			var specialModel =
				viewer.funcity.layerHandler.labor.modelLabor.resource[2218918]?.getObject3d();
			const sml = specialModel?.getObjectByName('网格_657');
			if (sml) {
				sml.visible = false;
			}
			// // // this.addTree();
			// // this.toggleHebeiPlane(true);
			// // this.pointLayer.toggleDistrict('city');
			// this.pointLayer.toggleRealMap(true);
			setTimeout(() => {
				this._handlerFocusHebei();
			}, 1000);
		});
	}

	async addTree() {
		if (!this.treeLayer) {
			this.treeLayer = new ftcity.GLTFLayer('tree');
			this.treeLayer.addTo(this.viewer.groupLayer);
			this.treeLayer.hide();
		}
		const treeGeojson = await fetch('./mcity/geojson/树点位.geojson').then((res) => res.json());
		const markerList = ftcity.GeoJSON.toGeometry(treeGeojson);
		const models = [
			{
				url: './data/glb/阔叶树.glb',
				scale: 0.01,
			},
			// {
			// 	url: './data/glb/梨树.glb',
			// 	scale: 0.01,
			// },
			// {
			// 	url: './data/glb/美洲冬青.glb',
			// 	scale: 0.01,
			// },
			// {
			// 	url: './data/glb/紫茎.glb',
			// 	scale: 0.01,
			// },
		];
		models.forEach((v) => {
			const multiGLTFMarker = new ftcity.MultiGLTFMarker([], {
				symbol: {
					url: v.url,
					// modelHeight: 480,
					rotationZ: 180,
					// uniforms: { baseColorIntensity: 4 },
				},
				interactive: false,
				scale: [v.scale, v.scale, v.scale],
			}).addTo(this.treeLayer);
			v.gltfMarker = multiGLTFMarker;
		});
		markerList.forEach((marker) => {
			// if (Math.random() < 0.5) return;
			if (!marker) return;
			const randomModel = models[0].gltfMarker;
			// const randomModel = models[Math.floor(Math.random() * models.length)].gltfMarker;
			const p = marker.getCoordinates();
			const randomScale = 2 * Math.random() + 0.05;
			randomModel.addData({
				coordinates: [p.x, p.y, 0],
				scale: [randomScale, randomScale, randomScale],
			});
		});

		// const lightgui = this.gui.addFolder('光');
		// const params = {
		// 	x: 0,
		// 	y: 0,
		// 	z: 0,
		// 	intensity: 1,
		// 	exposure: 1
		// }
		// lightgui.add(params, 'x', -1, 1).onChange(() => {
		// 	const l = this.viewer.map.getLights()
		// 	l.directional.direction[0] = params.x;
		// 	this.viewer.map.setLights(l);
		// })
		// lightgui.add(params, 'y', -1, 1).onChange(() => {
		// 	const l = this.viewer.map.getLights()
		// 	l.directional.direction[1] = params.y;
		// 	this.viewer.map.setLights(l);
		// })
		// lightgui.add(params, 'z', -1, 1).onChange(() => {
		// 	const l = this.viewer.map.getLights()
		// 	l.directional.direction[2] = params.z;
		// 	this.viewer.map.setLights(l);
		// })
		// lightgui.add(params, 'intensity', 1, 20).onChange(() => {
		// 	this.treeLayer.getGeometries().forEach((v) => {
		// 		v.updateSymbol({uniforms: {baseColorIntensity: params.intensity}})
		// 	})
		// })
		// lightgui.add(params, 'exposure', 1, 20).onChange(() => {
		// 	const l = this.viewer.map.getLights()
		// 	l.ambient.exposure = params.exposure;
		// 	this.viewer.map.setLights(l);
		// })
	}

	loadHdr() {
		setThreeHdr(this.threeLayer, { HDR: './mcity/image/city.hdr' }, (envMap) => {
			const model =
				this.viewer.funcity.layerHandler.labor.modelLabor.resource[2218918]?.getObject3d();
			// model.traverse((m) => {
			// 	if (m.isMesh) {
			// 		m.material.envMap = envMap;
			// 		m.material.envMapIntensity = 0.1;
			// 	}
			// })
			const ss = model?.getObjectByName('_Mesh');
			if (!ss) return;
			ss.traverse((m) => {
				if (m.isMesh) {
					m.material.envMap = envMap;
					m.material.envMapIntensity = 1;
				}
			});
		});
	}

	// 细化处理模型
	handlerModels(model, modelMesh) {
		if (model.name === '中国') {
			model.traverse((m) => {
				if (m.isMesh) {
					m.material.transparent = true;
				}
			});
		}

		if (model.name === '河北') {
			model.traverse((m) => {
				if (m.isMesh) {
					m.castShadow = true;
					m.receiveShadow = true;
				}
			});
			const plane = model.getObjectByName('pPlane1');
			plane.material.transparent = true;
			plane.material.opacity = 1; //0.69
			plane.material.roughness = 0.3353437876960193;
			plane.material.metalness = 0.09271066689643288;

			// 记录顶部Mesh的名字
			this.topMeshName = [];
			model.traverse(v => {
				if (v.isMesh && (v.material.name === "lambert96" || v.material.name === "lambert94")) {
					this.topMeshName.push(v.name)
				}
			})

			// this.setHebeiVisibleByCity(model);

			// const list = ["BJ_sjx", 'BJ_sg', 'TJ_sg', 'TJ_sjx']
			// list.forEach((v) => {
			// 	const mesh = model.getObjectByName(v);
			// 	if(mesh) mesh.visible = false;
			// })
			
			// 添加镜面
			this.addReflection();
		}

		if (model.name === '河北平面') {
			model.getObjectByName('JJJ_mp').material = new THREE.MeshBasicMaterial({
				color: '#ffffff',
			}); // 4F9680
			viewer.funcity.layerHandler.labor.geoLineLabor.resource[CityLayer['区线']]?.material?.color.set(
				'#cf9d9d',
			); // FEE62E
		}

		if (model.name === 'radar') {
			var g = new THREE.CircleGeometry(48);
			var m = new THREE.Mesh(g, new MeshBasicMaterial());
			m.name = 'saomiao';
			m.position.y = 10;
			m.rotation.x = -Math.PI / 2;
			m.rotation.z = 1.1;
			model.add(m);
		}

		if (['中国', '河北'].includes(model.name)) {
			if (model.__animations) {
				const animation = model.__animations[0];
				const mixer = new THREE.AnimationMixer(model);
				const action = mixer.clipAction(animation);
				action.play();
				modelMesh.mixer = mixer;
				modelMesh.animationPlayer = action;
				modelMesh.clock = this.clock;
				modelMesh._animation = function () {
					this.animationPlayer.getMixer().setTime(this.clock.getElapsedTime());
					// this.animationPlayer.getMixer().update(this.clock.getDelta());
				};
			}
		}
		if (model.name === 'pickUpMask') {
			this.pickUpMask = model;
		}
	}

	loadModel() {
		const loader = new GLTFLoader();
		loader.load('./data/glb/河北科技.glb', (gltf) => {
			// loader.load("/data/222.glb", (gltf) => {
			console.log(gltf.scene);
			const model = gltf.scene;
			model.position.z = 1;
			// const child = model.getObjectByName("HB001");
			// child.layers.toggle(2);
			model.position.copy({
				x: 152274.17732685956,
				y: 59770.65392946152,
				z: -500,
			});
			model.rotation.x = Math.PI / 2;
			model.scale.set(0.013102278682615725, 0.013102278682615725, 0.013102278682615725);
			const wall = model.getObjectByName('cm');
			wall.material.aoMap = new THREE.TextureLoader().load('./ao.jpg');
			wall.material.map = new THREE.TextureLoader().load('./nitu.jpg');
			wall.material.map.wrapS = wall.material.map.wrapT = THREE.RepeatWrapping;
			wall.material.needsUpdate = true;
			model.traverse((child) => {
				if (child.isMesh) {
					child.castShadow = true;
					child.receiveShadow = true;
				}
			});
			this.model = model;
			this.scene.add(gltf.scene);
			// this.addModelGui();
			this.liftAnimation();
			this.animation();
		});
	}

	addModelGui() {
		const gui = new dat.GUI();
		const params = {
			x: 1,
			y: 1,
		};
		gui.add(params, 'x', 0, 100).onChange(() => {
			const wall = this.model.getObjectByName('cm').material;
			wall.map.repeat.x = params.x;
			wall.map.needsUpdate = true;
			wall.needsUpdate = true;
		});
		gui.add(params, 'y', 0, 100).onChange(() => {
			const wall = this.model.getObjectByName('cm').material;
			wall.map.repeat.y = params.y;
			wall.map.needsUpdate = true;
			wall.needsUpdate = true;
		});
	}

	liftAnimation() {
		this.tween = new TWEEN.Tween({ z: this.model.position.z }, false)
			.to({ z: 0 }, 2000)
			// .easing(Easing.Quadratic.Out)
			.onUpdate((obj, t) => {
				this.model.position.z = obj.z;
			})
			.onComplete(() => {
				console.log('complete');
				const line1 = this.model.getObjectByName('sg1');
				const line2 = this.model.getObjectByName('sg1Clone');
				line1.layers.toggle(bloomNumber);
				line2.layers.toggle(bloomNumber);
				// this.addWind();
			});
		this.tween.start();
	}

	animation() {
		const clock = new THREE.Clock();
		const fn = (t) => {
			if (this.tween) {
				this.tween.update(t);
			}
			this.tweenList.forEach((tween) => {
				tween.update(t);
			});
			this.animationFrame = requestAnimationFrame(fn);
		};
		fn();
	}

	addReflection() {
		const plane = this.scene.getObjectByName('pPlane1');
		var geometry = new THREE.PlaneGeometry(115000, 65000);
		const groundMirror = new Reflector(geometry, {
			clipBias: 0.003,
			textureWidth: window.innerWidth * window.devicePixelRatio,
			textureHeight: window.innerHeight * window.devicePixelRatio,
			color: 0xffffff,
		});
		groundMirror.testScene = new THREE.Scene();
		groundMirror.testScene.background = new THREE.Color(0x000000);
		// const hebei = this.scene.getObjectByName('河北').clone(true);
		// const light = this.lightGroup.clone(true);
		const ambientLight = new THREE.AmbientLight('#ffffff', 2.8);
		groundMirror.testScene.add(ambientLight);
		const light = new THREE.DirectionalLight(0xffffff, 0.8);
		light.position.copy({
			x: 170005.03731632355,
			y: 67422.15573944856,
			z: 10000,
		});
		light.target.position.copy({
			x: 168792.9578527858,
			y: 62687.03505247686,
			z: 0,
		});
		groundMirror.testScene.add(light);
		groundMirror.position.copy({
			x: 169904.41773973958,
			y: 62658.518805503,
			z: 10,
		});
		this.reflectMirror = new NormalMesh(this.viewer, groundMirror, {
			name: '反射面',
		});
		this.reflectMirror.hide();
		groundMirror.renderOrder = 1000;
		this.threeLayer.addMesh(this.reflectMirror);
		this.models.push(this.reflectMirror);
		// // plane.visible = true;
		// const folder = this.gui.addFolder('反射面');
		// const params = {
		// 	opacity: 0.8,
		// 	color: '#b5b5b5',
		// 	background: '#000000',
		// 	roughness: 0,
		// 	metalness: 0
		// };
		// folder.add(params, 'opacity', 0, 1).onChange(() => (plane.material.opacity = params.opacity));
		// folder.addColor(params, 'color').onChange(() => plane.material.color.set(params.color));
		// folder
		// 	.add(params, 'roughness', 0, 1)
		// 	.onChange(() => (plane.material.roughness = params.roughness));
		// folder
		// 	.add(params, 'metalness', 0, 1)
		// 	.onChange(() => (plane.material.metalness = params.metalness));
		// folder
		// 	.addColor(params, 'background')
		// 	.onChange(() => groundMirror.testScene.background.set(params.background));

		// const radarParams = {
		// 	color: '#b5b5b5',
		// 	scale: 1,
		// 	rotation: 0
		// };
		// const folder2 = this.gui.addFolder('radar');
		// folder2.addColor(radarParams, 'color').onChange(() => {
		// 	this.threeLayer.getScene().getObjectByName('pSphere3').material.color.set(radarParams.color);
		// });
		// folder2.add(radarParams, 'scale', 0.1, 10).onChange(() => {
		// 	mapService.modelService.pointLayer.radarList.forEach((v) => {
		// 		v.getObject3d().children[0].scale.set(
		// 			radarParams.scale,
		// 			radarParams.scale,
		// 			radarParams.scale
		// 		);
		// 	});
		// });
		// folder2.add(radarParams, 'rotation', 0, 2 * Math.PI).onChange(() => {
		// 	mapService.modelService.pointLayer.radarList.forEach(
		// 		(v) => (v.getObject3d().children[0].children[2].rotation.z = radarParams.rotation)
		// 	);
		// });
	}

	addLights() {
		this.lightGroup = new ftcity.Group();
		this.scene.add(this.lightGroup);
		this.lightGroup.name = '大场景灯光';
		const ambientLight = new THREE.AmbientLight('#ffffff', 2.8);
		this.lightGroup.add(ambientLight);

		const light = new THREE.DirectionalLight(0xffffff, 0.8);
		light.position.copy({
			x: 170005.03731632355,
			y: 67422.15573944856,
			z: 10000,
		});
		// light.position.copy({
		// 	x: 174005.03731632355,
		// 	y: 58422.15573944855,
		// 	z: 8000
		// });
		light.target.position.copy({
			x: 168792.9578527858,
			y: 62687.03505247686,
			z: 0,
		});
		light.castShadow = true;
		// 设置阴影的分辨率（越高越清晰，性能消耗也高）
		light.shadow.mapSize.width = 2048;
		light.shadow.mapSize.height = 2048;
		// 设置阴影摄像机范围（决定阴影区域大小）
		const size = 6000;
		light.shadow.bias = -0.001;
		light.shadow.camera.left = -size;
		light.shadow.camera.right = size;
		light.shadow.camera.top = size;
		light.shadow.camera.bottom = -size;
		light.shadow.camera.near = 1;
		light.shadow.camera.far = 50000;
		light.target.updateMatrixWorld();
		this.lightGroup.add(light);
		window.lightGroup = this.lightGroup;
	}

	addBloomGui() {
		const gui = new GUI();
		const params = {
			factor: 0.5,
			radius: 0.3,
			threshold: 0.5,
			lineColor: '#fff',
		};
		this.bloomParams = params;
		gui.add(params, 'factor', 0, 1).onChange(() => {
			const sceneConfig = this.viewer.groupLayer.getSceneConfig();
			sceneConfig.postProcess.bloom.factor = params.factor;
			this.viewer.groupLayer.setSceneConfig(sceneConfig);
		});
		gui.add(params, 'radius', 0, 1).onChange(() => {
			const sceneConfig = this.viewer.groupLayer.getSceneConfig();
			sceneConfig.postProcess.bloom.radius = params.radius;
			this.viewer.groupLayer.setSceneConfig(sceneConfig);
		});
		gui.add(params, 'threshold', 0, 1).onChange(() => {
			const sceneConfig = this.viewer.groupLayer.getSceneConfig();
			sceneConfig.postProcess.bloom.threshold = params.threshold;
			this.viewer.groupLayer.setSceneConfig(sceneConfig);
		});
		gui.addColor(params, 'lineColor').onChange((v) => {
			funcityMap.layerHandler.labor.geoLineLabor.resource[CityLayer['市线']].updateFtSymbol(
				'color',
				v,
			);
		});
	}

	// addWind() {
	//   const imgUrls = ["/data/wind/img/wind_field_tile_00.png"];

	//   //获取风场数据;
	//   fetch("/data/wind/wind3d.json")
	//     .then(response => response.json())
	//     .then(data => {
	//       // 处理风场数据
	//       const windData = data;
	//       const promises = imgUrls.map(url => {
	//         return new Promise((resolve, reject) => {
	//           const img = new Image();
	//           img.crossOrigin = "anonymous"; // 如果有跨域需求
	//           img.onload = () => resolve(img);
	//           img.onerror = reject;
	//           img.src = url;
	//         });
	//       });

	//       Promise.all(promises).then(result => {
	//         // const buffer = new Uint8Array(arraybuffer);
	//         // const datatexture = createWindTextureFromData(
	//         //   buffer,
	//         //   data.NumLatitude * data.NumLongitude,
	//         //   data.NumAltitude
	//         // );
	//         windData.image = result;
	//         const maxpoint = this.threeLayer.coordinateToVector3([
	//           windData.EndLongitude,
	//           windData.EndLatitude
	//         ]);
	//         const minpoint = this.threeLayer.coordinateToVector3([
	//           windData.StartLongitude,
	//           windData.StartLatitude
	//         ]);
	//         // 创建风场对象
	//         const windFlow = new WindFlow({
	//           windData: windData,
	//           numParticles: 20000,
	//           quality: "high",
	//           fadeOpacity: 0.996,
	//           speedFactor: 0.134,
	//           dropRate: 0.03,
	//           dropRateBump: 0.0001,
	//           maxpoint,
	//           minpoint,
	//           size: 1.5,
	//           defaultRampColors: {
	//             0.0: "#3288bd",
	//             0.1: "#66c2a5",
	//             0.2: "#abdda4",
	//             0.3: "#e6f598",
	//             0.4: "#fee08b",
	//             0.5: "#fdae61",
	//             0.6: "#f46d43",
	//             1.0: "#d53e4f"
	//           }
	//         });

	//         window.windFlow = windFlow;
	//         // const gui = new dat.GUI();
	//         // gui.add(windFlow, "numParticles", 1024, 589824);
	//         // gui
	//         //   .add(windFlow, "fadeOpacity", 0.96, 0.999)
	//         //   .step(0.001)
	//         //   .updateDisplay();
	//         // gui.add(windFlow, "speedFactor", 0.05, 1.0);
	//         // gui.add(windFlow, "dropRate", 0, 0.1);
	//         // gui.add(windFlow, "size", 1, 10);
	//         // gui.add(windFlow, "dropRateBump", 0, 0.2);
	//         // // gui.add(windFlow, "quality", ["pro", "high", "medium", "low"]);
	//         this.scene.add(windFlow);

	//         console.log("风场数据加载完成");
	//       });
	//     })
	//     .catch(error => {
	//       console.error("获取风场数据失败:", error);
	//     });
	// }

	getActualCoordinate(point) {
		const geoDistance = 100;
		const position = this.viewer.threeLayer.vector3ToCoordinate(point);
		const vector = this.viewer.threeLayer.altitudeToVector3(geoDistance, geoDistance, [
			position.x,
			position.y,
			0,
		]);
		const xSize = Math.max(vector.x, vector.y, vector.z);
		this.currentPoint = [position.x, position.y, (point.z * geoDistance) / xSize];
		return this.currentPoint;
	}

	initPickEvent() {
		this.canvas =
			document.querySelector('.maptalks-canvas-layer canvas') ||
			document.querySelector('.ftcity-canvas-layer canvas');
		if (!this.canvas) return;
		this.map.on('click', (e) => {
			if (!this.pickUpMask) return;
			// 获取鼠标在屏幕上的坐标
			const mouse = new THREE.Vector2();
			mouse.x = (e.containerPoint.x / 1920) * 2 - 1;
			mouse.y = -(e.containerPoint.y / 1080) * 2 + 1;
			// 更新射线
			this.raycaster.setFromCamera(mouse, this.threeLayer.getCamera());
			// 进行射线投取
			const intersects = this.raycaster.intersectObjects([this.pickUpMask], true);
			if (intersects.length > 0) {
				this.getActualCoordinate(intersects[0].point);
			}
		});
	}
}

export default ModelService;
