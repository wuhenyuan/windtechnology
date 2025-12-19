import * as fzstd from 'fzstd';
import WindFlow3D from '../effect/wind3d';
import { WindVolume } from '../effect/windVolume/volume';
import WindBarb from '../effect/windbarbs/index.js';
import { getPathByCoor } from '../effect/wind3d/util/index.js';
import { GeometryWindBarb } from '@src/effect/windbarbs/geoWindBarb';
import { get } from '../utils/http';
import {
	getMinMaxXY,
	scaleRectangleFromCenter,
	getFormattedTime,
	normalizeCoordinates,
	mixPolygon,
	getcolorRamp,
} from '../utils/index.js';

// import { get } from "../utils/http";
// import {  } from '../utils/index';
import { Tags } from '@src/tools/tags/tags.js';

export default class Wind3DService {
	constructor(option) {
		this.option = option;
		this.threeLayer = option.layer;
		this.heightscale = option.heightscale;
		this.provinceList = option.provincelist;
		this.colorconfig = option.colors;
		this.state = {
			iswind: true,
			iswindcolor: true,
			iswindVolume: false,
			curheight: 100,
			curProvince: window._allowQuList || '京津冀',
			clipState: null,
		};
	}

	onzoom(targetzoom) {
		function getParticleSizeByZoom(zoom) {
			const points = [
				{ zoom: 6.5, size: 1.3 },
				{ zoom: 7.8, size: 2.4 },
				{ zoom: 9, size: 4.5 },
				{ zoom: 10, size: 8.3 },
			];

			if (zoom <= 6.5) return 1;
			if (zoom >= 10) return 7;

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
			this.windFlow.size = getParticleSizeByZoom(targetzoom) * 0.7;
		}
		// if (this.windBarb) {
		// 	if (this.windBarb.multimode) {
		// 		this.windBarb.update(2);
		// 	} else {
		// 		this.windBarb.update(Wind2DService.getValueByZoom(targetzoom));
		// 	}
		// }
	}

	addWind() {
		const curdate = new Date();
		curdate.setMinutes(curdate.getMinutes() - 20);
		// get(`/system/combinationData/queryAllWindPythonFiles?time=2025-07-14 07:52:00`).then(
		get(`/system/combinationData/queryAllWindPythonFiles?time=${getFormattedTime(curdate)}`).then(
			(res) => {
				// console.log(res);
				// const res = { data: {} };
				const resjsonurl = res.data.json ? res.data.json : './data/wind/zst/new/meta.json';
				const reszsturl = res.data.bin ? res.data.bin : './data/wind/zst/new/wind_data.bin';
				// const resjsonurl = res.data.json ? res.data.json : './data/wind/zst/fz/20250725104600.json';
				// const reszsturl = res.data.bin ? res.data.bin : './data/wind/zst/fz/20250725104600.bin';
				// const resjsonurl = res.data.json
				// 	? res.data.json
				// 	: './data/GS/20250702050200/wind_data_20250702050200_meta.json';
				// const reszsturl = res.data.bin
				// 	? res.data.bin
				// 	: './data/GS/20250702050200/wind_data_20250702050200.zst';
				fetch(resjsonurl)
					// fetch('./data/wind/zst/full/wind_meta.json')
					.then((response) => {
						return response.json();
					})
					.then((data) => {
						// 处理风场数据
						const windData = data;
						// fetch('./data/wind/zst/full/wind_vector.zst')
						fetch(reszsturl)
							.then((zstresponse) => zstresponse.arrayBuffer())
							.then((zstdata) => {
								const input = new Uint8Array(zstdata);
								// const output = fzstd.decompress(input);
								const output = input;
								windData.bufferdata = output;
								const baseheight = 400;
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
								this.windData = windData;

								// 创建风场对象
								const windFlow = new WindFlow3D(
									{
										windData: windData,
										numParticles: 8000,
										fadeOpacity: 0.972,
										speedFactor: 0.42,
										dropRate: 0.002,
										showAltitude: this.state.curheight,
										isShowPlane: true,
										isColorful: true,
										maxpoint,
										minpoint,
										height: baseheight,
										dropRateBump: 0,
										size: 2.3,
										defaultRampColors: this.colorconfig
											? getcolorRamp(this.colorconfig, windData.SpeedMax)
											: {
													// 0.0: '#675CFF',
													// 0.1: '#0195FF',
													// 0.2: '#00F6FF',
													// 0.3: '#00FF4D',
													// 0.4: '#FFCC00',
													// 0.5: '#FFB43B',
													// 0.6: '#FF8832',
													// 1.0: '#FF4B4B',
													0.0: '#EDF4D1', // 浅青 (原序列最后)
													0.02: '#CAE4BD', // 薄荷绿
													0.05: '#AFD05C', // 浅绿
													0.1: '#D1DE43', // 黄绿
													0.13: '#F1E423', // 柠檬黄
													0.17: '#F5C01E', // 亮黄
													0.19: '#E48613', // 橙黄
													0.3: '#E76318', // 橙
													0.4: '#EB4119', // 橙红
													0.6: '#DB1236', // 深红
													1.0: '#B80C76', // 深紫红 (原序列最前)
												},
									},
									this.heightscale,
									(mask) => {
										if (this.pathmesh) {
											this.pathmesh.material.uniforms.uMask.value = mask;
											this.pathmesh.material.needsUpdate = true;
										}
									},
								);
								// window.windFlow = windFlow;
								this.windFlow = windFlow;
								this.threeLayer.getScene().add(windFlow);

								// 添加风羽
								// const windBarb = new WindBarb({ layer: this.threeLayer, windData }, this.heightscale);
								// windBarb.target.visible = false;
								// this.windBarb = windBarb;
								// this.windBarb.zLevel = 100;
								// window.windBarb = windBarb;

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
								volumeBox.setFromWindData(windData, this.heightscale);
								volumeBox.setClipDirectionByAxis('y');
								this.volumeBox = volumeBox;
								this.volumeBox.showAltitude = this.state.curheight;
								volumeBox.getObject3d().children[0].visible = false;

								this.option.edge.creatEdge(windData, this.heightscale);
								this.option.edge.setEdgeVisible(false);
								// const path = [];
								// Object.keys(this.provinceList).forEach((key) => {
								// 	this.provinceList[key].forEach((item) => {
								// 		path.push(item);
								// 	});
								// });
								// windFlow.maskpath = path;
								this.setProvice(window._allowQuList || '京津冀');
								// windFlow.maskpath = [
								//   [
								//     {
								//       x: 115.5026958019377,
								//       y: 38.03544877807089
								//     }
								//   ]
								// ];
								console.log('风场数据加载完成');
							});
					})
					.catch((error) => {
						console.error('获取风场数据失败:', error);
					});
			},
		);
	}

	removeself() {
		console.log('remove');
		this.state.clipState = null;
		this.resetWindAndVolume();
		this.option.edge.setEdgeVisible(false);
		this.volumeBox.getObject3d().children[0].visible = false;
		this.windFlow.removeself();
		this.threeLayer.getScene().remove(this.windFlow);
	}

	changeHeight(height) {
		this.state.curheight = height;
		if (this.windFlow && this.volumeBox) {
			this.windFlow.showAltitude = height;
			this.volumeBox.showAltitude = height;
		}
		if (this.pathmesh && this.state.clipState === 'polygon') {
			this.pathmesh.setBottomHeight(height);
			this.option.edge.setHeight(height);
		}
	}

	getpathforvector(coor, type = 'polygon', windData) {
		const path = [];
		if (type === 'polygon') {
			coor.forEach((element) => {
				path.push(this.threeLayer.vector3ToCoordinate(element));
			});
			path.push(this.threeLayer.vector3ToCoordinate(coor[0]));
		} else if (type === 'x') {
			path.push(
				{ x: coor[0].x, y: windData.minpoint.y },
				{ x: coor[0].x, y: windData.maxpoint.y },
				// { x: windData.StartLongitude, y: windData.EndLatitude },
				// { x: windData.StartLongitude, y: windData.StartLatitude },
				// { x: longitude, y: windData.StartLatitude },
			);
		} else if (type === 'y') {
			path.push(
				{ x: windData.minpoint.x, y: coor[0].y },
				{ x: windData.maxpoint.x, y: coor[0].y },
				// { x: windData.EndLongitude, y: windData.EndLatitude },
				// { x: windData.StartLongitude, y: windData.EndLatitude },
				// { x: windData.StartLongitude, y: latitude },
			);
		}
		return path;
	}

	clip(opt) {
		this.state.clipState = opt.drawtype;
		if (opt.drawtype === 'polygon') {
			const flowpath = this.getpathforvector(opt.drawresult.coordinates);
			const resultpath = mixPolygon(flowpath, this.getpathByProvince(this.state.curProvince));

			const normalizationPath = getPathByCoor(resultpath, this.windFlow.windData, this.threeLayer);
			this.windFlow.maskpath = normalizationPath;
			this.volumeBox.maskPath = normalizationPath;
			// 需要加上剖切面
			const path = [...opt.drawresult.coordinates];
			path.reverse();
			const last = path.pop(); // 移除最后一个元素
			path.unshift(last); // 插入到开头
			this.pathPlan(path, opt.drawtype);
			if (this.state.iswindVolume) {
				this.windFlow.planmesh.visible = false;
				if (this.windFlow.windmesh) {
					this.windFlow.windmesh.material.uniforms.u_show_opacity.value = 0;
				}
				// this.volumeBox.getObject3d().children[0].visible = false;
				const maxminpoint = getMinMaxXY(opt.drawresult.coordinates);
				console.log(maxminpoint);
				this.option.edge.creatEdge(
					{ ...maxminpoint, height: this.windData.height },
					this.heightscale,
				);
				this.option.edge.setEdgeVisible(true);
				this.volumeBox.showAltitude = 3000;
				this.pathmesh.setBottomHeight(0);
			} else {
				this.windFlow.planmesh.visible = true;
				if (this.windFlow.windmesh) {
					this.windFlow.windmesh.material.uniforms.u_show_opacity.value = 0;
				}
				// this.volumeBox.getObject3d().children[0].visible = false;
				const maxminpoint = getMinMaxXY(opt.drawresult.coordinates);
				console.log(maxminpoint);
				this.option.edge.creatEdge(
					{ ...maxminpoint, height: this.windData.height },
					this.heightscale,
				);
				this.option.edge.setEdgeVisible(true);
			}
		} else if (opt.drawtype === 'polyline') {
			// 处理折线裁剪
			// const flowpath = this.getpathforvector(opt.drawresult.coordinates);
			// this.windFlow.maskpath = flowpath;
			// const volmaskpath = getPathByCoor(flowpath, this.windFlow.windData, this.threeLayer);
			// this.volumeBox.maskPath = volmaskpath;
			// this.orthogonalClip(opt.drawresult.coordinates);
		} else {
			if (this.state.iswindVolume) {
				const startpoint = this.threeLayer.vector3ToCoordinate(opt.drawresult.coordinates[0]);
				const value = opt.drawtype === 'x' ? startpoint.x : startpoint.y;
				// this.windFlow.enableCutLine(opt.drawtype, value, this.windFlow.windData);
				this.volumeBox.enableCutLine(opt.drawtype, value);
				// this.orthogonalClip(opt.drawresult.coordinates);
				// this.option.edge.creatEdge(this.windData, this.heightscale);
			} else {
				this.windFlow.planmesh.visible = true;
			}
			this.option.edge.creatEdge(this.windData, this.heightscale);
			const path = this.getpathforvector(
				opt.drawresult.coordinates,
				opt.drawtype,
				this.windFlow.windData,
			);
			this.pathPlan(path, opt.drawtype);
		}
		// // 显示风羽图
		// if (this.windBarb) {
		// 	this.windBarb.visible = true;
		// }
	}

	getpathByProvince(value) {
		let area = 0;
		if (typeof value === 'object' && value.length > 0) {
			const path = [];
			value.forEach((v) => {
				if (this.provinceList[v.id]) {
					this.provinceList[v.id].path.forEach((item) => {
						path.push(item);
					});
					area += this.provinceList[v.id].area;
				}
				// if (this.provinceList[`${v}1`]) {
				// 	this.provinceList[`${v}1`].path.forEach((item) => {
				// 		path.push(item);
				// 	});
				// 	area += this.provinceList[`${v}1`].area;
				// }
			});
			console.log(area);

			this.windFlow.numParticles = area / 30;
			return path;
		} else {
			const path = [];
			if (window._allowQuList) {
				window._allowQuList.forEach((v) => {
					if (this.provinceList[v.id]) {
						this.provinceList[v.id].path.forEach((item) => {
							path.push(item);
						});
						area += this.provinceList[v.id].area;
					}
				});
			} else {
				Object.keys(this.provinceList).forEach((key) => {
					this.provinceList[key].path.forEach((item) => {
						path.push(item);
					});
					area += this.provinceList[key].area;
				});
			}

			if (this.windFlow) {
				this.windFlow.numParticles = area / 30;
			}
			return path;
		}
	}

	pathPlan(path = null, type = 'polyline') {
		const bounds = {
			minLon: this.windData.minpoint.x,
			maxLon: this.windData.maxpoint.x,
			minLat: this.windData.minpoint.y,
			maxLat: this.windData.maxpoint.y,
		};
		let smallerpath = path;
		if (type === 'polygon') {
			smallerpath = scaleRectangleFromCenter(path, 0.98); // 要缩小矩形，不然卡在mask边界可能出现一条边不显示的问题
		}

		const respath = normalizeCoordinates(smallerpath, bounds);
		let geoWindBarb = new GeometryWindBarb();
		geoWindBarb.setWindData(this.windData);
		geoWindBarb.setWindVolumeTexture(this.windData.image);
		geoWindBarb.setPolylineGeometry(respath);
		geoWindBarb.material.uniforms.uColorRamp.value = this.windFlow.textures.colorRamp;
		Tags.add(geoWindBarb.mesh, 'noVolume');
		this.pathmesh = geoWindBarb;
		this.pathmesh.mesh.renderOrder = 200;
		const showheight = type === 'x' || type === 'y' ? 0 : this.state.curheight;
		this.pathmesh.setBottomHeight(showheight);
		this.threeLayer.getScene().add(geoWindBarb.mesh);
		const numpoint = this.threeLayer.coordinateToVector3([path[0].x, path[0].y]);
		this.option.edge.showNumPoint(numpoint, this.state.curheight);
	}

	clearPathPlan() {
		if (this.pathmesh) {
			this.threeLayer.getScene().remove(this.pathmesh.mesh);
		}
	}

	setProvice(value) {
		this.state.curProvince = value;
		console.log(value);
		const path = this.getpathByProvince(value);
		const volmaskpath = getPathByCoor(path, this.windFlow.windData, this.threeLayer);

		this.windFlow.maskpath = volmaskpath;
		this.volumeBox.maskPath = volmaskpath;
	}

	// resetWind() {
	// 	this.windBarb.exitSliceMode();
	// 	this.windBarb.target.visible = false;
	// }

	// 重置风场和热力体
	resetWindAndVolume() {
		// this.windFlow.maskpath = null;
		this.state.clipState = null;
		this.windFlow.endCutLine();
		this.clearPathPlan();
		// this.volumeBox.maskPath = [];
		this.volumeBox.clipFlip = false;
		this.volumeBox.clipValue = 0;
		this.windFlow.planmesh.visible = false;
		this.windFlow.windmesh.material.uniforms.u_show_opacity.value = this.state.iswind ? 1 : 0;
		this.setProvice(this.state.curProvince);
		this.volumeBox.getObject3d().children[0].visible = this.state.iswindVolume;
		this.volumeBox.showAltitude = this.state.curheight;
	}

	// // 正交裁剪
	// orthogonalClip(points) {
	// 	this.windBarb.enterSliceMode(points);
	// 	this.windBarb.target.visible = true;
	// }

	updateWind(time) {
		// console.log(time);
		get(`/system/combinationData/queryAllWindPythonFiles?time=${time}`).then((res) => {
			// const res = { data: {} };
			const resjsonurl = res.data.json ? res.data.json : './data/wind/zst/test/wind_meta.json';
			const reszsturl = res.data.bin ? res.data.bin : './data/wind/zst/test/wind_vector.bin';
			fetch(resjsonurl)
				.then((response) => response.json())
				.then((data) => {
					// 处理风场数据
					const windData = data;
					fetch(reszsturl)
						.then((zstresponse) => zstresponse.arrayBuffer())
						.then((zstdata) => {
							const input = new Uint8Array(zstdata);
							// const output = fzstd.decompress(input);
							const output = input;
							windData.image = output;
							const maxpoint = this.threeLayer.coordinateToVector3([
								windData.EndLongitude,
								windData.EndLatitude,
							]);
							const minpoint = this.threeLayer.coordinateToVector3([
								windData.StartLongitude,
								windData.StartLatitude,
							]);
							const baseheight = 400;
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
							this.windData = windData;
							this.windFlow.setWind(windData);
							if (this.colorconfig) {
								this.windFlow.setColor(getcolorRamp(this.colorconfig, windData.SpeedMax));
							}
							// this.windBarb.windData = windData;
							this.volumeBox.setVolumeTexture(windtexture);
							this.volumeBox.setVolumeColorRamp(this.windFlow.textures.colorRamp);
							// this.volumeBox.setFromWindData(windData, this.heightscale);
						});
				});
		});
	}
}
