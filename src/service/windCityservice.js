import * as fzstd from 'fzstd';
import WindFlow3D from '../effect/wind3d';
import WindFlow from '../effect/wind2dreal';

import { getPathByCoor } from '../effect/wind3d/util/index.js';
import { GridWindBarbParticle } from '../effect/windbarbs/gridWindBarbParticle';
import { WindVolume } from '../effect/windVolume/volume';
import { ZstTexture3DLoader } from '@src/tools/zstTexture3DLoader.js';
import { throttle } from 'lodash';
import ProjectorPlan from '../effect/projectorPlan';
// import { get } from "../utils/http";
import { getcolorRamp } from '../utils/index';

const windPositionPlus = [5.33, 2.03];
export default class WindCityService {
	constructor(option) {
		this.option = option;
		this.viewer = option.viewer;
		this.threeLayer = option.layer;
		this.heightscale = 0.01;
		this.colorconfig = option.colors;
		this.defaultpath = [
			{
				x: 166646.44957347796,
				y: 59889.38084073825,
				z: 0.017886645816332702,
			},
			{
				x: 166982.1099350668,
				y: 59889.38084073825,
				z: 0.017886645816332702,
			},
			{
				x: 166982.1099350668,
				y: 60099.38152495159,
				z: 0.017886645816332702,
			},
			{
				x: 166646.44957347796,
				y: 60099.38152495159,
				z: 0.017886645816332702,
			},
		];
		this.windtype = {
			city: {
				heightscale: this.heightscale,
				json: './data/wind/zst/tenm/wind_meta.json',
				zst: './data/wind/zst/tenm/wind_vector.zst',
				// json: './data/csfz/20251002000000_68ec1197b432f04b82090905.nc.json',
				// zst: './data/csfz/20251002000000_68ec1197b432f04b82090905.nc.zst',
				height: 0,
				volumeHidescale: 0.3,
			},
			fly: {
				// heightscale: this.threeLayer.altitudeToVector3(281.5, 281.5).x / 18,
				heightscale: 1.2,
				json: './data/wind/zst/fz/meta.json',
				zst: './data/wind/zst/fz/wind_data.zst',
				height: 0,
				volumeHidescale: 0.7,
			},
		};
		this.curtopic = 'city';

		this.state = {
			iswind: true,
			iswindVolume: false,
			iswindcolor: true,
			isflag: false,
		};
		this.buildingType = 'building';
		window.windcity = this;
		// this.addWind();
		// this.addplanwind();
	}

	setToTopic(topic = 'city') {
		this.curtopic = topic;
		this.switchProjector(false);
		if (!this.windFlow) {
			this.addWind(topic);
		} else {
			this.updateWind(topic);
		}
	}

	onzoom(targetzoom) {
		function getParticleSizeByZoom(zoom) {
			const points = [
				{ zoom: 16, size: 2.5 },
				{ zoom: 17.8, size: 4 },
				{ zoom: 19, size: 5 },
				{ zoom: 20.5, size: 8 },
			];

			if (zoom <= 16) return 2.5;
			if (zoom >= 20.5) return 8;

			for (let i = 0; i < points.length - 1; i++) {
				const a = points[i];
				const b = points[i + 1];
				if (zoom >= a.zoom && zoom < b.zoom) {
					const t = (zoom - a.zoom) / (b.zoom - a.zoom);
					return a.size + t * (b.size - a.size); // 线性插值
				}
			}

			return 1; // 兜底
		}

		if (this.windFlow) {
			const targetsize = getParticleSizeByZoom(targetzoom);
			this.windFlow.size = targetsize;
			const speedScale = this.curtopic === 'city' ? 1 : 2;
			this.windFlow.speedFactor = (0.02 + (0.06 * (8 - targetsize)) / 5.5) * speedScale;
		}
		// if (this.windBarb) {
		// 	if (this.windBarb.multimode) {
		// 		this.windBarb.update(2);
		// 	} else {
		// 		this.windBarb.update(Wind2DService.getValueByZoom(targetzoom));
		// 	}
		// }
	}

	addplanwind() {
		fetch('./data/wind/zst/planewind/wind_meta.json')
			// fetch('./data/csfz/meta.json')
			.then((response) => response.json())
			.then((data) => {
				// 处理风场数据
				const windData = data;
				fetch('./data/wind/zst/planewind/wind_vector.zst')
					// fetch('./data/csfz/wind_data.zst')
					.then((zstresponse) => zstresponse.arrayBuffer())
					.then((zstdata) => {
						const input = new Uint8Array(zstdata);
						const output = fzstd.decompress(input);
						windData.bufferdata = output;
						const baseheight = 0;
						const maxpoint = this.threeLayer.coordinateToVector3([
							windData.EndLongitude,
							windData.EndLatitude,
						]);
						const minpoint = this.threeLayer.coordinateToVector3([
							windData.StartLongitude,
							windData.StartLatitude,
						]);
						windData.maxpoint = maxpoint;
						windData.minpoint = minpoint;
						windData.height = baseheight;

						const windtexture = new THREE.Data3DTexture(
							output,
							windData.NumLongitude,
							windData.NumLatitude,
							windData.AltitudeLevels,
						);

						windtexture.format = THREE.RGBAFormat;
						// windtexture.minFilter = THREE.LinearMipmapNearestFilter;
						// windtexture.magFilter = THREE.LinearMipmapNearestFilter;
						windtexture.minFilter = THREE.NearestFilter;
						windtexture.magFilter = THREE.NearestFilter;
						windtexture.type = THREE.UnsignedByteType;
						windtexture.unpackAlignment = 1;
						// windtexture.flipY = true;
						windtexture.needsUpdate = true;

						windData.image = windtexture;
						// this.windData = windData;

						// 创建风场对象
						const windFlow = new WindFlow(
							{
								windData: windData,
								numParticles: 5000,
								quality: 'pro',
								fadeOpacity: 0.972,
								speedFactor: 3,
								dropRate: 0.006,
								showAltitude: 25,
								isShowPlane: true,
								isColorful: false,
								maxpoint,
								minpoint,
								height: 0,
								dropRateBump: 0,
								size: 2.5,
								defaultRampColors: this.colorconfig
									? getcolorRamp(this.colorconfig, windData.SpeedMax)
									: {
											0.0: '#EDF4D1', // 浅青 (原序列最后)
											0.1: '#CAE4BD', // 薄荷绿
											0.2: '#AFD05C', // 浅绿
											0.3: '#D1DE43', // 黄绿
											0.4: '#F1E423', // 柠檬黄
											0.5: '#F5C01E', // 亮黄
											0.6: '#E48613', // 橙黄
											0.7: '#E76318', // 橙
											0.8: '#EB4119', // 橙红
											0.9: '#DB1236', // 深红
											1.0: '#B80C76', // 深紫红 (原序列最前)
										},
							},
							0.01,
						);
						windFlow.isShowOline = false;
						// window.windFlow = windFlow;
						windFlow.planmesh.renderOrder = 10;
						windFlow.planmesh.material.depthTest = true;
						windFlow.windmesh.material.depthTest = true;
						windFlow.windmesh.material.depthWrite = false;
						windFlow.windmesh.material.uniforms.u_wind_defcolor.value = new THREE.Vector3(
							0.3,
							0.3,
							0.3,
						);
						windFlow.windmesh.renderOrder = 10000;
						windFlow.planmesh.material.uniforms.u_opacity.value = 1;
						windFlow.isClampGround = true;
						windFlow.options.height = 0.1;
						this.planFlow = windFlow;
						this.threeLayer.getScene().add(windFlow);
						windFlow.windmesh.material.uniforms.u_show_opacity.value = 0;
						windFlow.planmesh.visible = false;
						console.log('风场数据加载完成');
					});
			})
			.catch((error) => {
				console.error('获取风场数据失败:', error);
			});
	}

	setBuilding(type = 'plane', isReset = false) {
		if (this.buildingType === type) return;
		this.buildingType = type;
		var s = [2212395, 2212408, 2212423, 2212435, 2217934, 2217947, 2217961];
		var labor = window.viewer.funcity.layerHandler.getLaborByType({
			dataType: 'polygon',
			type: 'geojson',
			id: s[0],
		});
		const showMethod = type === 'plane' ? 'hide' : 'show';
		if (!isReset) {
			const modelBuildingId = 2219867;
			const modelId = 2218918;
			window.funcityMap.layerHandler.toggleLayer({ id: modelBuildingId }, type === 'plane');
			var labor = window.viewer.funcity.layerHandler.getLaborByType({
				dataType: 'polygon',
				type: 'geojson',
				id: modelBuildingId,
			});
			labor.entities.get(modelBuildingId).layer.meshs[0].object3d.position.z = 0.11;
			labor.entities.get(modelBuildingId).layer.meshs[0].object3d.children[0].renderOrder = 10;
			window.funcityMap.layerHandler.toggleLayer({ id: modelId }, type !== 'plane');
		}
		s.forEach((a) => {
			labor.entities.get(a).layer.meshs.forEach((v) => {
				if (v.object3d.userData.meshType !== 'top') {
					if (!isReset) {
						v[showMethod]();
					}
				} else {
					var a = v.object3d.geometry.attributes.position.array;
					var len = a.length;
					if (len <= 0) return;
					if (type === 'plane') {
						if (!v.object3d.originPositionArray) {
							v.object3d.originPositionArray = a.slice();
						}
						for (let i = 0; i < len; i += 3) {
							a[2 + i] = 0.11;
						}
					} else {
						if (!v.object3d.originPositionArray) return;
						for (let i = 0; i < len; i += 3) {
							a[2 + i] = v.object3d.originPositionArray[2 + i];
						}
					}
					v.object3d.geometry.attributes.position.needsUpdate = true;
				}
			});
		});
	}

	resetBuilding() {
		if (this.buildingType === 'building') return;
		this.setBuilding('building', true);
	}

	addWind(type = 'city', isshowwind = true) {
		// get("/system/combinationData/queryAllWindPythonFiles?time=2025-04-24 00:00:00").then(res => {
		// console.log(res);
		// const resjsonurl = res.data.json ? res.data.json : './data/wind/zst/fz/20250725104600.json';
		// const reszsturl = res.data.bin ? res.data.bin : './data/wind/zst/fz/20250725104600.bin';
		// fetch('./data/wind/zst/fz/meta.json');
		fetch(this.windtype[type].json)
			.then((response) => response.json())
			.then((data) => {
				// 处理风场数据
				const windData = data;
				// fetch('./data/wind/zst/fz/wind_data.zst')
				fetch(this.windtype[type].zst)
					.then((zstresponse) => zstresponse.arrayBuffer())
					.then((zstdata) => {
						const input = new Uint8Array(zstdata);
						const output = fzstd.decompress(input);
						const baseheight = this.windtype[type].height;
						const maxpoint = this.threeLayer.coordinateToVector3([
							windData.EndLongitude,
							windData.EndLatitude,
						]);
						const minpoint = this.threeLayer.coordinateToVector3([
							windData.StartLongitude,
							windData.StartLatitude,
						]);
						windData.maxpoint = maxpoint;
						windData.minpoint = minpoint;
						windData.height = baseheight;
						const windtexture = new THREE.Data3DTexture(
							output,
							windData.NumLongitude,
							windData.NumLatitude,
							windData.AltitudeLevels,
						);

						windtexture.format = THREE.RGBAFormat;
						// windtexture.minFilter = THREE.LinearMipmapNearestFilter;
						// windtexture.magFilter = THREE.LinearMipmapNearestFilter;
						windtexture.minFilter = THREE.NearestFilter;
						windtexture.magFilter = THREE.NearestFilter;
						windtexture.type = THREE.UnsignedByteType;
						windtexture.unpackAlignment = 1;
						windtexture.needsUpdate = true;

						windData.image = windtexture;
						windData.bufferdata = output;

						this._volumeTextureA = windtexture;

						// 创建风场对象
						const windFlow = new WindFlow3D(
							{
								windData: windData,
								numParticles: 4000,
								fadeOpacity: 0.972,
								speedFactor: 0.08,
								dropRate: 0.001,
								showAltitude: 300,
								isShowPlane: false,
								isColorful: false,
								trailLength: 400,
								maxpoint,
								minpoint,
								height: baseheight,
								dropRateBump: 0,
								size: 4,
								defaultRampColors: this.colorconfig
									? getcolorRamp(this.colorconfig, windData.SpeedMax)
									: {
											0.0: '#7C50FF',
											0.02: '#AD50FF',
											0.04: '#00BBFF',
											0.1: '#00FFFF',
											0.15: '#00FFFF',
											0.25: '#D6FF29',
											0.3: '#FEFD05',
											0.4: '#FED604',
											0.5: '#FFC001',
											0.7: '#FF7F00',
											0.85: '#FC1C00',
											1.0: '#A80000',
										},
							},
							this.windtype[type].heightscale,
							(mask) => {
								if (this.projectorplan) this.projectorplan.updateMask(mask);
							},
						);
						this.windFlow = windFlow;
						windFlow.visible = isshowwind;
						this.windFlow.windmesh.material.depthTest = true;
						this.threeLayer.getScene().add(windFlow);

						// 添加热力体数据
						const volumeBox = new WindVolume({
							layer: this.threeLayer,
							position: {
								x: 0,
								y: 0,
								z: baseheight,
							},
							scale: [1, 1, 1],
							colortexture: windFlow.textures.colorRamp,
						});
						this.threeLayer.addMesh(volumeBox);
						volumeBox.setFromWindData(windData, this.windtype[type].heightscale);
						volumeBox.setClipDirectionByAxis('y');
						volumeBox.enableHightWindMask(this.windtype[type].volumeHidescale);
						this.volumeBox = volumeBox;
						volumeBox.getObject3d().children[0].visible = this.state.iswindVolume;

						// 添加面风场测试

						// 添加贴地面
						const projectorplan = new ProjectorPlan({
							layer: this.threeLayer,
							colortexture: windFlow.textures.colorRamp,
							windData: windData,
							numParticles: 2000,
							fadeOpacity: 0.9999,
							speedFactor: 0.5,
							dropRate: 0.001,
							showAltitude: 300,
							isShowPlane: false,
							isColorful: true,
							trailLength: 400,
							maxpoint,
							minpoint,
							height: baseheight,
							dropRateBump: 0,
							size: 3,
							quality: 'pro',
							defaultRampColors: this.colorconfig
								? getcolorRamp(this.colorconfig, windData.SpeedMax)
								: {
										0.0: '#7C50FF',
										0.02: '#AD50FF',
										0.04: '#00BBFF',
										0.1: '#00FFFF',
										0.15: '#00FFFF',
										0.25: '#D6FF29',
										0.3: '#FEFD05',
										0.4: '#FED604',
										0.5: '#FFC001',
										0.7: '#FF7F00',
										0.85: '#FC1C00',
										1.0: '#A80000',
									},
						});
						projectorplan.creatProjector(windData);
						this.projectorplan = projectorplan;
						this.threeLayer.getScene().add(projectorplan);

						// 添加立体风羽
						let windBarbParticle = new GridWindBarbParticle({
							colorRamp: windFlow.textures.colorRamp,
							heightScale: this.heightscale,
						});
						windBarbParticle.windMap = windtexture;
						windBarbParticle.setTransformFromWindData(windData);
						this.windBarbParticle = windBarbParticle;
						this.threeLayer.getScene().add(windBarbParticle);
						this.windBarbParticle.visible = this.state.isflag;
						// volumeBox.getObject3d().children[0].position.z = -30;
						// this.addmask();
						console.log('风场数据加载完成');
					});
			})
			.catch((error) => {
				console.error('获取风场数据失败:', error);
			});
		// })
	}

	removeself() {
		console.log('remove');
		if (this.windFlow) {
			this.handleCorridor(false);
			this.windFlow.removeself();
			this.threeLayer.getScene().remove(this.windFlow);
			this.windFlow = null;
		}
		if (this.planFlow) {
			this.planFlow.removeself();
			this.planFlow = null;
		}
		if (this.projectorplan) {
			this.threeLayer.getScene().remove(this.projectorplan);
			this.projectorplan = null;
		}
		if (this.volumeBox) {
			this.volumeBox.getObject3d().children[0].visible = false;
			this.volumeBox = null;
		}
		if (this.windBarbParticle) {
			this.threeLayer.getScene().remove(this.windBarbParticle);
			this.windBarbParticle = null;
		}
	}

	swithPlanemesh(isshow) {
		if (isshow) {
			this.windFlow.windmesh.visible = false;
			this.planFlow.windmesh.material.uniforms.u_show_opacity.value = 1;
			this.planFlow.planmesh.visible = true;
			this.planFlow.windmesh.visible = true;
			this.viewer.map.setView({
				center: [114.53094131, 38.02643079],
				zoom: 18.14067168092981,
				pitch: 0,
				bearing: -1.4559468130264577,
			});
		} else {
			this.planFlow.windmesh.material.uniforms.u_show_opacity.value = 0;
			this.planFlow.windmesh.visible = false;
			this.windFlow.windmesh.visible = true;
			this.planFlow.planmesh.visible = false;
		}
	}

	switchCity(isshow) {
		// this.swithPlanemesh(isshow);
		if (this.windFlow) {
			this.windFlow.windmesh.material.uniforms.u_show_opacity.value = isshow
				? this.state.iswind
					? 1
					: 0
				: 0;
			this.volumeBox.getObject3d().children[0].visible = isshow ? this.state.iswindVolume : false;
			this.windBarbParticle.visible = isshow ? this.state.isflag : false;
		}
	}

	switchProjector(isshow) {
		if (this.projectorplan) {
			this.projectorplan.visible = isshow;
		}
	}

	addmask() {
		this.clip({
			drawtype: 'polygon',
			drawresult: {
				coordinates: this.defaultpath,
			},
		});
	}

	changeHeight(height) {
		this.windFlow.showAltitude = height;
		this.volumeBox.showAltitude = height;
	}

	getpathforvector(coor) {
		const path = [];
		coor.forEach((element) => {
			path.push(this.threeLayer.vector3ToCoordinate(element));
		});
		path.push(this.threeLayer.vector3ToCoordinate(coor[0]));
		return path;
	}

	clip(opt) {
		if (opt.drawtype === 'polygon') {
			const flowpath = this.getpathforvector(opt.drawresult.coordinates);
			const volmaskpath = getPathByCoor(flowpath, this.windFlow.windData, this.threeLayer);
			this.windFlow.maskpath = volmaskpath;
			this.volumeBox.maskPath = volmaskpath;
		} else {
			const startpoint = this.threeLayer.vector3ToCoordinate(opt.drawresult.coordinates[0]);
			const value = opt.drawtype === 'x' ? startpoint.x : startpoint.y;
			this.windFlow.enableCutLine(opt.drawtype, value, this.windFlow.windData);
			this.volumeBox.enableCutLine(opt.drawtype, value);
			const coordinates = opt.drawresult.coordinates;
			this.orthogonalClip(coordinates);
		}
	}

	// resetWind() {
	// 	this.windBarb.exitSliceMode();
	// 	this.windBarb.target.visible = false;
	// }

	// 正交裁剪
	// orthogonalClip(points) {
	// 	this.windBarb.enterSliceMode(points);
	// 	this.windBarb.target.visible = true;
	// }

	updateWind(type = 'city', time = '') {
		console.log(time);
		fetch(this.windtype[type].json)
			.then((response) => response.json())
			.then((data) => {
				// 处理风场数据
				const windData = data;
				fetch(this.windtype[type].zst)
					.then((zstresponse) => zstresponse.arrayBuffer())
					.then((zstdata) => {
						const input = new Uint8Array(zstdata);
						const output = fzstd.decompress(input);
						const windtexture = new THREE.Data3DTexture(
							output,
							windData.NumLongitude,
							windData.NumLatitude,
							windData.AltitudeLevels,
						);

						windtexture.format = THREE.RGBAFormat;
						// windtexture.minFilter = THREE.LinearMipmapNearestFilter;
						// windtexture.magFilter = THREE.LinearMipmapNearestFilter;
						windtexture.minFilter = THREE.NearestFilter;
						windtexture.magFilter = THREE.NearestFilter;
						windtexture.type = THREE.UnsignedByteType;
						windtexture.unpackAlignment = 1;
						windtexture.needsUpdate = true;

						windData.image = windtexture;
						const maxpoint = this.threeLayer.coordinateToVector3([
							windData.EndLongitude,
							windData.EndLatitude,
						]);
						const minpoint = this.threeLayer.coordinateToVector3([
							windData.StartLongitude,
							windData.StartLatitude,
						]);
						const baseheight = this.windtype[type].height;
						windData.maxpoint = maxpoint;
						windData.minpoint = minpoint;
						windData.height = baseheight;
						this.windFlow.setWind(windData);
						this.windFlow.setoption({
							minpoint: minpoint,
							maxpoint: maxpoint,
							height: baseheight,
							heightScale: this.windtype[type].heightscale,
						});
						this.volumeBox.setFromWindData(windData, this.windtype[type].heightscale);
						this.volumeBox.enableHightWindMask(this.windtype[type].volumeHidescale);
						if (this.projectorplan) {
							this.projectorplan.creatProjector(windData);
						}
						// this.windBarb.windData = windData;
					});
			});
	}

	_isA = true;
	async updateWindVolume(time) {
		// 用来过渡的第二张图
		// this._volumeTextureB ??= (
		// 	await new ZstTexture3DLoader().loadAsync(
		// 		'./data/wind/zst/full/wind_meta.json',
		// 		'./data/wind/zst/full/wind_vector.zst',
		// 		true,
		// 	)
		// ).texture;
		this._volumeTextureB ??= await loadVolumeTexture();

		this._isA = !this._isA;
		if (this._isA) {
			this.volumeBox.setVolumeTextureBlend(this._volumeTextureA);
		} else {
			this.volumeBox.setVolumeTextureBlend(this._volumeTextureB);
		}
	}
	updateWindVolumeThrottle = throttle(this.updateWindVolume, 5000).bind(this);

	handleTimelineChange(time) {
		this.updateWindVolumeThrottle(time);
	}

	moveToSeaLine(isfly) {
		if (this.windFlow) {
			const windData = this.windFlow.windData;
			if (isfly) {
				const newmaxpoint = this.threeLayer.coordinateToVector3([
					windData.EndLongitude + windPositionPlus[0],
					windData.EndLatitude + windPositionPlus[1],
				]);
				const newminpoint = this.threeLayer.coordinateToVector3([
					windData.StartLongitude + windPositionPlus[0],
					windData.StartLatitude + windPositionPlus[1],
				]);
				this.windFlow._updateTransformFromWindData({
					maxpoint: newmaxpoint,
					minpoint: newminpoint,
				});
				this.projectorplan._updateTransformFromWindData({
					maxpoint: newmaxpoint,
					minpoint: newminpoint,
				});
			} else {
				this.windFlow._updateTransformFromWindData(windData);
				this.projectorplan._updateTransformFromWindData(windData);
			}
		}
	}

	handleCorridor(isChecked) {
		if (this.windFlow) {
			this.windFlow.position.y = isChecked ? 15 : 0;
			this.windFlow.position.z = isChecked ? -1 : 0;
		}
	}
}

async function loadVolumeTexture() {
	let jsonUrl = './data/wind/zst/full/wind_meta.json';
	let binUrl = './data/wind/zst/full/wind_vector.bin';

	let windData = await fetch(jsonUrl).then((res) => res.json());
	let bin = await fetch(binUrl).then((res) => res.arrayBuffer());

	const windtexture = new THREE.Data3DTexture(
		new Uint8Array(bin),
		windData.NumLongitude,
		windData.NumLatitude,
		windData.AltitudeLevels,
	);

	windtexture.format = THREE.RGBAFormat;
	windtexture.minFilter = THREE.NearestFilter;
	windtexture.magFilter = THREE.NearestFilter;
	windtexture.type = THREE.UnsignedByteType;
	windtexture.unpackAlignment = 1;
	windtexture.needsUpdate = true;

	return windtexture;
}
