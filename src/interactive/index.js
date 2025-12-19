import _, { throttle } from 'lodash';

export default class Interactive {
	constructor() {
		this.currentMenu = '装备监控';
		this.secondMenu = '激光风速雷达';
		this.emitter = window.emitter;
		this.viewer = window.viewer;
		this.slideHeight = 300;
		this.timeline = window.initTimeLine || {
			currentTime: '2025-07-10 14:47:00',
			currentTimeMinutes: 0,
			selectedDate: '2025-07-10 14:47',
			selectedScale: 10,
			isPlaying: false,
		};
		this.init();
	}

	init() {
		this.emitter.on('menu-changed', (menu) => {
			this.closeLayer();
			mapService.modelService.windProfile.removeAll();
			mapService.modelService.pointLayer.stopLiveupdateDevice();
			mapService.edgeclass.setEdgeVisible(false);
			this.currentMenu = menu.name;
			if (menu.name === '全省风况') {
				mapService.switchScene('全国场景');
				mapService.windRegimeService.enter(this.timeline, this.slideHeight);
				mapService.wind2D.addWind();
				// setTimeout(() => {
				// 	mapService.windRegimeService.addAlertPoint('京津冀', false);
				// }, 1000);
				mapService.changeBloom(false);
			} else if (menu.name === '装备监控') {
				this.secondMenu = '激光风速雷达';
				mapService.switchScene('全国场景');
				setTimeout(() => {
					mapService.modelService.pointLayer.enter(this.timeline, 300);
					// mapService.modelService.pointLayer.setDateTimeByBI();
					mapService.modelService.pointLayer.setProviceNewMethod(null);
					setTimeout(() => {
						mapService.modelService.pointLayer.liveupdateDevice();
					}, 1000);
				});
				mapService.changeBloom(true);
			} else if (menu.name === '风场孪生') {
				mapService.switchScene('全国场景');
				mapService.windTweenService.enter();
				// window.mapService.windTweenService.addPoint();
				mapService.wind3D.addWind();
				mapService.changeBloom(false);
				window.viewer.map.setView({
					pitch: 59.700000000001,
					bearing: -23.699999999998454,
				});
				// viewer.map.setView({
				// 	center: [116.45159902, 39.07436541],
				// 	zoom: 7.634282686755092,
				// 	pitch: 59.700000000001,
				// 	bearing: -23.699999999998454,
				// });
				mapService.wind3D.onzoom(7.634282686755092);
			} else if (menu.name === '低空经济') {
				const topic = '城市';
				window.mapService.switchScene(topic);
				mapService.windCity.setToTopic('fly');
				mapService.windTweenService.toggleTerrain(true);
				mapService.uavService.enter();
			}
		});
		// 省区选项卡
		this.emitter.on(
			'area-option',
			_.debounce((data) => {
				console.log('aere-options-------', data);
				if (this.currentMenu === '全省风况') {
					mapService.windRegimeService.clearSlidngCache();
					mapService.windRegimeService.addAlertPoint(data.value, false);
					mapService.wind2D.setProvice(data.value);
				} else if (this.currentMenu === '装备监控') {
					if (this.secondMenu !== '激光风速雷达') return;
					window.mapService.modelService.pointLayer.setProviceNewMethod(data.value);
				} else if (this.currentMenu === '风场孪生') {
					mapService.wind3D.setProvice(data.value);
				}
			}, 600),
		);
		// 装备监控二级菜单
		this.emitter.on(
			'secondMenu-changed',
			throttle((menu) => {
				console.log('secondMenu-changed-------', menu);
				this.secondMenuCloseLayer();
				mapService.modelService.pointLayer.stopLiveupdateDevice();
				mapService.modelService.windProfile.removeAll();
				this.secondMenu = menu.name;
				if (menu.name === '激光风速雷达') {
					setTimeout(() => {
						mapService.modelService.pointLayer.enter(this.timeline, this.slideHeight);
						mapService.modelService.pointLayer.setProviceNewMethod(null);
						mapService.modelService.pointLayer.addStationWindBarb();
						setTimeout(() => {
							mapService.modelService.pointLayer.liveupdateDevice();
						}, 1000);
					});
				} else if (menu.name === '风廓线') {
					mapService.modelService.windProfile.add();
				} else if (menu.name === '气象站') {
					mapService.modelService.weatherPointLayer.add();
				}
			}),
			1000,
		);
		this.emitter.on('windFlow-changed', (option) => {
			switch (option.name) {
				case '风况粒子':
					mapService.wind2D.windFlow.windmesh.material.uniforms.u_show_opacity.value =
						option.isChecked ? 1 : 0;
					mapService.wind2D.state.iswind = option.isChecked;
					break;
				case '粒子颜色':
					mapService.wind2D.windFlow.isColorful = option.isChecked;
					mapService.wind2D.state.iswindcolor = option.isChecked;
					break;
				case '风况色斑':
					mapService.wind2D.windFlow.isShowPlane = option.isChecked;
					mapService.wind2D.state.iswindplane = option.isChecked;
					break;
				case '3000':
					// mapService.wind2D.changeHeight(parseInt(option.value / 10))
					break;
				default:
					break;
			}
		});
		this.emitter.on('windFlow3d-changed', (option) => {
			switch (option.name) {
				case '风况粒子':
					Interactive.setwindvolume(mapService.wind3D, 'iswind', !!option.value);
					// mapService.wind3D.windFlow.windmesh.material.uniforms.u_show_opacity.value =
					// 	option.isChecked ? 1 : 0;
					// mapService.wind3D.state.iswind = option.isChecked;
					break;
				case '风况热立体':
					Interactive.setwindvolume(mapService.wind3D, 'iswindVolume', !!option.value);
					break;
				default:
					break;
			}
		});
		this.emitter.on('windCity-changed', (option) => {
			switch (option.name) {
				case '风况粒子':
					Interactive.setwindvolume(mapService.windCity, 'iswind', !!option.value);
					// mapService.windCity.windFlow.windmesh.visible = option.isChecked;
					break;
				case '粒子颜色':
					mapService.windCity.windFlow.isColorful = option.value;
					break;
				case '风况热立体':
					Interactive.setwindvolume(mapService.windCity, 'iswindVolume', !!option.value);
					// mapService.windCity.volumeBox.getObject3d().children[0].visible = option.isChecked;
					break;
				default:
					break;
			}
		});
		this.emitter.on('draw-end', (option) => {
			let edgevisible = true;

			if (this.currentMenu === '全省风况') {
				mapService.wind2D.clip(option);
			} else if (this.currentMenu === '风场孪生') {
				if (mapService.sceneKey === '城市') {
					mapService.windCity.clip(option);
					edgevisible = false;
				} else {
					mapService.wind3D.clip(option);
				}
			}
			if (option.drawtype !== 'polyline') {
				mapService.edgeclass.setEdgeVisible(edgevisible);
			}
		});

		this.emitter.on('barbs-changed', (option) => {
			console.log(option);
			if (option.label === '网格') {
				mapService.wind2D.setbard('iswindnum', !!option.value);
			} else if (option.label === '凤羽图') {
				mapService.wind2D.setbard('iswindbarb', !!option.value);
			}
		});

		this.emitter.on('timeline-changed', (timeline) => {
			console.log(timeline);
		});
		this.emitter.on('2dtime-changed', (timeline) => {
			console.log(timeline);
			mapService.wind2D.updateWind(timeline);
		});
		// this.emitter.on('2dtime-changed', (timeline) => {
		// 	console.log(timeline);
		// 	mapService.wind3D.updateWind(timeline);
		// });
		this.emitter.on('drawTools-changed', (value) => {
			if (value.name === 5) return;
			this.viewer.map.setPitch(0);
			this.viewer.map.setBearing(0);
			mapService.drawTools.clearVectorLayer();
			// mapService.wind3D.resetWind();
			switch (value.name) {
				case 1:
					mapService.wind3D.windFlow.endCutLine();
					mapService.drawTools.startDrawing();
					break;
				case 2:
					if (value.label === 'Tab B') {
						mapService.wind3D.resetWindAndVolume();
						mapService.drawTools.clearVectorLayer();
					} else {
						mapService.drawTools.startHorizontalCutting();
					}
					break;
				case 3:
					mapService.drawTools.startVerticalCutting();
					break;
				case 4:
					mapService.wind3D.resetWindAndVolume();
					mapService.drawTools.clearVectorLayer();
					break;
				// case 5: // 新增折线绘制选项
				// 	mapService.drawTools.startPolylineCutting();
				// 	break;
				default:
					break;
			}
		});
		this.emitter.on('citydrawTools-changed', (value) => {
			if (value.name === 3) return;
			this.viewer.map.setPitch(0);
			this.viewer.map.setBearing(0);
			mapService.drawTools.clearVectorLayer();
			mapService.windCity.addmask();
			switch (value.name) {
				case 1:
					mapService.drawTools.startDrawing();
					break;
				case 2:
					mapService.drawTools.clearVectorLayer();
					break;
				default:
					break;
			}
		});
		this.emitter.on('2ddrawTools-changed', (value) => {
			if (value.name === 6) return;
			this.viewer.map.setPitch(0);
			this.viewer.map.setBearing(0);
			mapService.drawTools.clearVectorLayer();
			mapService.wind2D.resetWind();
			// mapService.wind2D.windFlow.endPathPlan();
			// mapService.wind2D.windFlow.endCutLine();
			switch (value.name) {
				case 1:
					mapService.drawTools.startDrawing();
					break;
				case 2:
					mapService.drawTools.startHorizontalCutting();
					break;
				case 3:
					mapService.drawTools.startVerticalCutting();
					break;
				case 4: // 新增折线绘制选项
					mapService.drawTools.startPolylineCutting();
					break;
				case 5:
					// mapService.wind2D.windFlow.maskpath = null;
					// mapService.wind2D.windFlow.endCutLine();
					mapService.wind2D.setProvice(window._allowQuList || '京津冀');
					break;
				default:
					break;
			}
		});
		emitter.on('2dheight-changed', (data) => {
			if (data.value && mapService.wind2D) {
				mapService.wind2D.changeHeight(parseInt(data.value / 10));
			}
		});
		emitter.on('3dheight-changed', (data) => {
			if (data.value) {
				mapService.wind3D.changeHeight(parseInt(data.value / 10));
			}
		});

		this.emitter.on(
			'height-slider',
			_.debounce((value) => {
				console.log(value);
				this.slideHeight = value.height;
				switch (this.currentMenu) {
					case '装备监控':
						if (this.secondMenu !== '激光风速雷达') return;
						mapService.modelService.pointLayer.updateWindShaft(value.height, true, false);
						break;
					case '全省风况':
						if (mapService.windRegimeService) {
							mapService.windRegimeService.timeLineEvent(
								'高度更新',
								this.timeline,
								this.slideHeight,
							);
						}
						if (value.height || value.height === 0) {
							mapService.wind2D.changeHeight(parseInt(value.height / 10));
						}
						break;
					case '风场孪生':
						if (value.height || value.height === 0) {
							if (mapService.windTweenService.topic === '全国场景') {
								mapService.wind3D.changeHeight(parseInt(value.height / 10));
								mapService.windTweenService.changeHeight(value.height);
							} else {
								mapService.windTweenService.changeHeight(value.height);
								mapService.windCity.changeHeight(parseInt(value.height / 10));
							}
						}
						break;
					default:
						break;
				}
			}, 1000),
		);

		this.emitter.on('changeColor', (e) => {
			console.log(e);
			const { action, value } = e;
			if (action === '切换颜色') {
				mapService.wind2D.barbColor = value.color;
				// mapService.wind2D.windBarb.materialWindBard.color.set(value.color);
			}
		});

		// 时间轴通信
		this.emitter.on('timeline-player', (e) => {
			console.log('------时间轴-------', e);
			const { action, value } = e;
			Object.assign(this.timeline, value);
			// action: "时间更新", ""
			switch (this.currentMenu) {
				case '装备监控':
					if (this.secondMenu !== '激光风速雷达') return;
					mapService.modelService.pointLayer.timeLineEvent(action, this.timeline, this.slideHeight);
					break;
				case '全省风况':
					mapService.windRegimeService.timeLineEvent(action, this.timeline, this.slideHeight);
					mapService.wind2D.updateWind(this.timeline.currentTime);
					break;
				case '风场孪生':
					if (mapService.windTweenService.topic === '全国场景') {
						mapService.wind3D.updateWind(this.timeline.currentTime);
					} else {
						mapService.windCity.handleTimelineChange(this.timeline);
						mapService.windTweenService.handeTimeLine(this.timeline.currentTime, this.slideHeight);
					}

				default:
					break;
			}
		});
	}

	static setwindvolume(serve, name, value) {
		serve.state[name] = value;
		if (value) {
			if (name === 'iswind') {
				serve.state.iswindVolume = false;
			} else if (name === 'iswindVolume') {
				serve.state.iswind = false;
			}
		}
		if (!serve.state.iswindVolume && !serve.state.iswind) {
			serve.volumeBox.getObject3d().children[0].visible = false;
			serve.windFlow.windmesh.material.uniforms.u_show_opacity.value = 0;
			// 都隐藏
		} else {
			if (serve.state.iswind) {
				serve.windFlow.windmesh.material.uniforms.u_show_opacity.value = 1;
				serve.volumeBox.getObject3d().children[0].visible = false;
			}
			if (serve.state.iswindVolume) {
				serve.windFlow.windmesh.material.uniforms.u_show_opacity.value = 0;
				serve.volumeBox.getObject3d().children[0].visible = true;
			}
		}
	}

	secondMenuCloseLayer() {
		if (this.secondMenu === '激光风速雷达') {
			mapService.modelService.pointLayer.removeAll();
			// mapService.modelService.pointLayer.toggleDistrict('京津冀');
		} else if (this.secondMenu === '风廓线') {
			mapService.modelService.windProfile.removeAll();
		} else if (this.secondMenu === '气象站') {
			mapService.modelService.weatherPointLayer.removeAll();
		}
	}

	closeLayer() {
		console.log('currentMenu', this.currentMenu);
		mapService.drawTools.clearVectorLayer();
		if (this.currentMenu === '装备监控') {
			mapService.modelService.pointLayer.removeAll();
			mapService.modelService.pointLayer.toggleDistrict('京津冀');
			this.secondMenuCloseLayer();
		} else if (this.currentMenu === '全省风况') {
			mapService.wind2D.setbard('text', false);
			mapService.wind2D.setbard('icon', false);
			mapService.wind2D.removeself();
			mapService.edgeclass.setEdgeVisible(false);
			mapService.modelService.pointLayer.removeMarkers('city');
			mapService.windRegimeService.removeAllMarkers();
			mapService.edgeclass.hide();
			// mapService.removeVolume();
		} else if (this.currentMenu === '风场孪生') {
			mapService.wind3D.removeself();
			mapService.windCity.removeself();
			mapService.edgeclass.setEdgeVisible(false);
			mapService.edgeclass.hide();
			mapService.modelService.pointLayer.removeMarkers('city');
			// mapService.windTweenService.removeAllMarkers();
			mapService.windTweenService.streetAlarmService.removeAll();
			mapService.windTweenService.topic = '全国场景';
			mapService.windCity.resetBuilding();
			// mapService.removeVolume();
		} else if (this.currentMenu === '低空经济') {
			mapService.uavService.exit();
			mapService.windTweenService.toggleTerrain(false);
		}
	}
}
