// import * as fzstd from 'fzstd';
import { ZstdCodec } from 'zstd-codec';
import WindBarb from '../effect/windbarbs';
import WindFlow from '../effect/wind2dreal';
import { get } from '../utils/http';
import {
	getFormattedTime,
	normalizeCoordinates,
	mixPolygon,
	getcolorRamp,
	getMinMaxXY,
} from '../utils/index';
import { GeometryWindBarb } from '@src/effect/windbarbs/geoWindBarb';
// import { parseAndFormatDate } from "../utils/index";

export default class Wind2DService {
	constructor(option) {
		this.option = option;
		this.threeLayer = option.layer;
		this.heightscale = option.heightscale;
		// this.heightscale = 30;
		this.provinceList = option.provincelist;
		this.colorconfig = option.colors;
		window.wind2d = this;
		this.state = {
			iswind: true,
			iswindcolor: false,
			iswindplane: true,
			iswindnum: false,
			iswindbarb: false,
			isalert: false,
			curheight: 30,
			curProvince: window._allowQuList || '京津冀',
			clipState: null,
			isClampGround: false,
			barbColor: '#000000',
			barbLevel: 3,
			isIsolineVisible: false,
		};
		this.pathBarbLevelEume = {
			4: 10,
			3: 20,
			2: 40,
			1: 80,
			0: 160,
		};
	}

	/**
	 * @param {boolean} value
	 * @description 等值线显示
	 */
	set isIsolineVisible(value) {
		this.state.isIsolineVisible = value;
		if (this.windFlow) {
			this.windFlow.isolines.visible = value;
			this.changeHeight(this.state.curheight);
		}
	}

	/**
	 * @param {boolean} value
	 */
	set isClampGround(value) {
		this.state.isClampGround = value;
		if (this.windFlow) {
			this.windFlow.isClampGround = value;
		}
		if (this.windBarb) {
			this.windBarb.isClampGround = value;
			this.windBarb.zLevel = this.state.curheight - 1;
		}
	}
	/**
	 * @param {string} color
	 */
	set barbColor(color) {
		this.state.barbColor = color;
		if (this.windBarb) {
			this.windBarb.materialWindBard.color = new THREE.Color(color);
			this.windBarb.materialWindBard.needsUpdate = true;
		}
		if (this.pathmesh) {
			const curcolor = new THREE.Color(color);
			const colorvec = new THREE.Vector3(curcolor.r, curcolor.g, curcolor.b);
			this.pathmesh.barbColor = colorvec;
		}
	}

	/**
	 * @param {string} level
	 */
	set barbLevel(level) {
		this.state.barbLevel = level;
		const gridsize = this.pathBarbLevelEume[level];
		if (this.windBarb) {
			this.windBarb.update(level);
		}
		if (this.pathmesh) {
			this.pathmesh.gridSize = gridsize;
		}
	}
	getParticleSizeByZoom(zoom) {
		const points = [
			{ zoom: 6.5, size: 1 },
			{ zoom: 7.8, size: 2 },
			{ zoom: 9, size: 3 },
			{ zoom: 10, size: 6.3 },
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

	onzoom(targetzoom) {
		if (this.windFlow) {
			this.windFlow.size = this.getParticleSizeByZoom(targetzoom);
		}
		// if (this.windBarb) {
		// 	if (this.windBarb.multimode) {
		// 		this.windBarb.update(2);
		// 	} else {
		// 		this.windBarb.update(Wind2DService.getValueByZoom(targetzoom));
		// 	}
		// }
	}

	static getValueByZoom(zoom) {
		if (zoom < 7.2) return 4;
		if (zoom <= 8) return 3;
		if (zoom < 8.9) return 2;
		if (zoom < 9.2) return 1;
		if (zoom >= 9.7) return 0;
		return 1; // 默认：介于 10.3 到 11 之间
	}

	changeHeight(height) {
		this.state.curheight = height;
		if (this.windBarb && this.windFlow) {
			this.windBarb.zLevel = height - 1;
			this.windFlow.showAltitude = height;
		}
		if (this.pathmesh) {
			this.pathmesh.setBottomHeight(height);
			this.option.edge.setHeight(height);
		}
	}

	setbard(name, value) {
		this.state[name] = value;
		if (value) {
			if (name === 'iswindnum') {
				this.state.iswindbarb = false;
			} else if (name === 'iswindbarb') {
				this.state.iswindnum = false;
			}
		}
		if (!this.state.iswindnum && !this.state.iswindbarb) {
			this.windBarb.target.visible = false;
		} else {
			this.windBarb.target.visible = true;
			// this.isClampGround = true;
			this.windBarb.showType = this.state.iswindnum ? 'text' : 'icon';
		}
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
				// 	: './data/GS/20250702050200/wind_data_20250702050200.bin';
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
								this.option.edge.creatEdge(windData, this.heightscale);
								this.option.edge.setEdgeVisible(false);
								// 添加风羽
								const windBarb = new WindBarb(
									{ layer: this.threeLayer, windData },
									this.heightscale,
								);
								windBarb.target.visible = false;
								this.windBarb = windBarb;
								this.windBarb.zLevel = this.state.curheight;
								window.windBarb = windBarb;

								// 创建风场对象
								const windFlow = new WindFlow(
									{
										windData: windData,
										numParticles: 6000,
										quality: 'pro',
										fadeOpacity: 0.972,
										speedFactor: 1.3,
										dropRate: 0.002,
										showAltitude: this.state.curheight,
										isShowPlane: true,
										isColorful: false,
										maxpoint,
										minpoint,
										height: baseheight,
										dropRateBump: 0,
										size: 1.5,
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
													// 0.0: '#EDF4D1', // 浅青 (原序列最后)
													// 0.02: '#CAE4BD', // 薄荷绿
													// 0.05: '#AFD05C', // 浅绿
													// 0.1: '#D1DE43', // 黄绿
													// 0.13: '#F1E423', // 柠檬黄
													// 0.17: '#F5C01E', // 亮黄
													// 0.19: '#E48613', // 橙黄
													// 0.3: '#E76318', // 橙
													// 0.4: '#EB4119', // 橙红
													// 0.6: '#DB1236', // 深红
													// 1.0: '#B80C76', // 深紫红 (原序列最前)
												},
									},
									this.heightscale,
									(mask) => {
										if (this.pathmesh) {
											this.pathmesh.material.uniforms.uMask.value = mask;
										}
										if (this.windBarb) {
											this.windBarb.umask = mask;
										}
									},
								);

								// window.windFlow = windFlow;
								this.windFlow = windFlow;
								this.threeLayer.getScene().add(windFlow);
								this.isIsolineVisible = this.state.isIsolineVisible;
								this.setProvice(window._allowQuList || '京津冀');
								console.log('风场数据加载完成');
							});
					})
					.catch((error) => {
						console.error('获取风场数据失败:', error);
					});
			},
		);
	}

	setProvice(value) {
		console.log(value);
		this.state.curProvince = value;
		const path = this.getpathByProvince(value);
		this.windFlow.maskpath = path;
		this.windFlow.size = this.getParticleSizeByZoom(this.option.map.getZoom());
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
			if (this.windFlow) {
				this.windFlow.numParticles = area / 60;
			}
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

	removeself() {
		console.log('remove');
		this.state.clipState = null;
		this.option.edge.setEdgeVisible(false);
		this.resetWind();
		this.windFlow.removeself();
		this.threeLayer.getScene().remove(this.windFlow);
		this.threeLayer.getScene().remove(this.windBarb.target);
		this.windBarb.dispose();
		this.windBarb = null;
	}

	resetWind() {
		this.state.clipState = null;
		this.windFlow.endCut();
		this.clearPathPlan();
		// 重置色斑颜色
		this.windFlow.isShowPlane = this.windFlow.isShowPlane;
		this.windBarb.exitPolygonCropMode();
		this.windBarb.exitSliceMode();
		this.setProvice(this.state.curProvince);
	}

	clip(opt) {
		this.state.clipState = opt.drawtype;
		this.option.edge.creatEdge(this.windData, this.heightscale);
		if (opt.drawtype === 'polygon') {
			this.polygonClip(opt.drawresult);
		} else if (opt.drawtype === 'polyline') {
			// 处理折线裁剪
			const flowpath = this.getpathforvector(opt.drawresult.coordinates);
			const path = [...flowpath];
			path.pop();
			this.pathPlan(path, opt.drawtype);
		} else {
			// const coordinates = opt.drawresult.coordinates;
			// const flowpath = this.getpathforvector(opt.drawresult.coordinates);
			// console.log(flowpath);
			// const startpoint = this.threeLayer.vector3ToCoordinate(coordinates[0]);
			// constopt.drawtype === 'x' ? startpoint.x : startpoint.y;
			const path = this.getpathforvector(
				opt.drawresult.coordinates,
				opt.drawtype,
				this.windFlow.windData,
			);
			this.pathPlan(path, opt.drawtype);
			// this.windFlow.enableCutLine(opt.drawtype, value);
			// this.windFlow.maskpath = path;
			// this.orthogonalClip(coordinates);
		}
	}

	polygonClip(result) {
		const flowpath = this.getpathforvector(result.coordinates);
		const resultpath = mixPolygon(flowpath, this.getpathByProvince(this.state.curProvince));
		console.log(resultpath);
		this.windFlow.enableCut(resultpath);

		// 确保材质和 uniforms 存在
		if (this.windBarb.materialWindTxt && !this.windBarb.materialWindTxt.uniforms) {
			this.windBarb.materialWindTxt.uniforms = {
				u_polygon: { value: [] },
			};
		}

		this.windBarb.enterPolygonCropMode();
		this.windBarb.update(2);

		const maxminpoint = getMinMaxXY(result.coordinates);
		this.option.edge.creatEdge({ ...maxminpoint, height: this.windData.height }, this.heightscale);
		this.option.edge.setEdgeVisible(true);
	}

	pathPlan(path = null, type = null) {
		// if (this.windFlow.planmesh) {
		// 	this.windFlow.planmesh.visible = false;
		// }
		if (this.windFlow.windmesh) {
			this.windFlow.windmesh.material.uniforms.u_show_opacity.value = 0;
		}
		// const mockpath = [
		// 	{ x: 114.833025, y: 36.493084 },
		// 	{ x: 114.794505, y: 37.318392 },
		// 	{ x: 114.904889, y: 40.114091 },
		// 	{ x: 115.787959, y: 41.317937 },
		// 	{ x: 116.746344, y: 41.624311 },
		// 	{ x: 117.666208, y: 41.361485 },
		// 	{ x: 118.843635, y: 39.804607 },
		// ];
		const bounds = {
			minLon: this.windData.StartLongitude,
			maxLon: this.windData.EndLongitude,
			minLat: this.windData.StartLatitude,
			maxLat: this.windData.EndLatitude,
		};

		const respath = normalizeCoordinates(path, bounds);
		let geoWindBarb = new GeometryWindBarb();
		geoWindBarb.setWindData(this.windData);
		geoWindBarb.setWindVolumeTexture(this.windData.image);
		geoWindBarb.setPolylineGeometry(respath);
		geoWindBarb.material.uniforms.uColorRamp.value = this.windFlow.textures.colorRamp;
		const curbarbcolor = new THREE.Color(this.state.barbColor);
		geoWindBarb.barbColor = new THREE.Vector3(curbarbcolor.r, curbarbcolor.g, curbarbcolor.b);
		const gridsize = this.pathBarbLevelEume[this.state.barbLevel];
		geoWindBarb.gridSize = gridsize;
		this.pathmesh = geoWindBarb;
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
		if (this.windFlow.planmesh) {
			this.windFlow.planmesh.visible = true;
		}
		if (this.windFlow.windmesh) {
			this.windFlow.windmesh.material.uniforms.u_show_opacity.value = 1;
		}
	}

	// 正交裁剪
	orthogonalClip(points) {
		this.windBarb.enterSliceMode(points);
	}

	getbarbpathforvector(coor) {
		const path = [];
		coor.forEach((element) => {
			path.push([element.x, element.y]);
		});
		return path;
	}

	getpathforvector(coor, type = 'polygon', windData) {
		const path = [];
		if (type === 'polygon') {
			coor.forEach((element) => {
				path.push(this.threeLayer.vector3ToCoordinate(element));
			});
			path.push(this.threeLayer.vector3ToCoordinate(coor[0]));
		} else if (type === 'x') {
			const longitude = this.threeLayer.vector3ToCoordinate(coor[0]).x;
			path.push(
				{ x: longitude, y: windData.StartLatitude },
				{ x: longitude, y: windData.EndLatitude },
				// { x: windData.StartLongitude, y: windData.EndLatitude },
				// { x: windData.StartLongitude, y: windData.StartLatitude },
				// { x: longitude, y: windData.StartLatitude },
			);
		} else if (type === 'y') {
			const latitude = this.threeLayer.vector3ToCoordinate(coor[0]).y;
			path.push(
				{ x: windData.StartLongitude, y: latitude },
				{ x: windData.EndLongitude, y: latitude },
				// { x: windData.EndLongitude, y: windData.EndLatitude },
				// { x: windData.StartLongitude, y: windData.EndLatitude },
				// { x: windData.StartLongitude, y: latitude },
			);
		}
		return path;
	}

	showshowshow() {
		if (this.showshowshowinterval) {
			clearInterval(this.showshowshowinterval);
			this.showshowshowinterval = null;
		}
		this.showshowtime = 1;
		setInterval(() => {
			this.showshowtime++;
			const time = this.showshowtime < 10 ? `0${this.showshowtime}` : this.showshowtime;
			this.updateWindls(`2025070205${time}00`);
			if (this.showshowtime === 40) {
				this.showshowtime = 0;
				clearInterval(this.showshowshowinterval);
				this.showshowshowinterval = null;
			}
		}, 3000);
	}

	updateWindls(time) {
		console.log(time);

		// get(`/system/combinationData/queryAllWindPythonFiles?time=${time}`).then((res) => {
		const resjsonurl = `./data/GS/${time}/wind_data_${time}_meta.json`;
		const reszsturl = `./data/GS/${time}/wind_data_${time}.bin`;
		fetch(resjsonurl)
			.then((response) => response.json())
			.then((data) => {
				// 处理风场数据
				const windData = data;
				fetch(reszsturl)
					.then((zstresponse) => zstresponse.arrayBuffer())
					.then((zstdata) => {
						const output = new Uint8Array(zstdata);
						// const output = fzstd.decompress(input);

						const maxpoint = this.threeLayer.coordinateToVector3([
							windData.EndLongitude,
							windData.EndLatitude,
						]);
						const minpoint = this.threeLayer.coordinateToVector3([
							windData.StartLongitude,
							windData.StartLatitude,
						]);
						const baseheight = 200;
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
						windData.bufferdata = output;
						windData.image = windtexture;
						this.windData = windData;
						this.windFlow.setWind(windData);
						// this.windBarb.windData = windData;
					});
			});
		// });
	}

	updateWind(time) {
		// console.log(time);
		get(`/system/combinationData/queryAllWindPythonFiles?time=${time}`).then((res) => {
			// const res = { data: {} };
			const resjsonurl = res.data.json ? res.data.json : './data/wind/zst/new/meta.json';
			const reszsturl = res.data.bin ? res.data.bin : './data/wind/zst/new/wind_data.bin';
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
							const maxpoint = this.threeLayer.coordinateToVector3([
								windData.EndLongitude,
								windData.EndLatitude,
							]);
							const minpoint = this.threeLayer.coordinateToVector3([
								windData.StartLongitude,
								windData.StartLatitude,
							]);
							const baseheight = 200;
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
							windData.bufferdata = output;
							windData.image = windtexture;
							this.windData = windData;
							this.windFlow.setWind(windData);
							if (this.colorconfig) {
								this.windFlow.setColor(getcolorRamp(this.colorconfig, windData.SpeedMax));
							}
							this.windBarb.windData = windData;
						});
				});
		});
	}
}
